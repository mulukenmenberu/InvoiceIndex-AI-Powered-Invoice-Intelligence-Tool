import { config } from '../lib/config';

const TOKEN_KEY = 'invoiceindex_access_token';
const TOKEN_SET_AT_KEY = 'invoiceindex_token_set_at';
const LOCAL_DEMO_TOKEN = 'local-demo-session';
// Mirrors JWT_EXPIRATION_MINUTES (1440) on the backend.
const SESSION_DURATION_MS = 24 * 60 * 60 * 1000;

function persistSession(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(TOKEN_SET_AT_KEY, String(Date.now()));
}

export function hasValidSession(): boolean {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return false;
  const setAt = Number(localStorage.getItem(TOKEN_SET_AT_KEY));
  if (!Number.isFinite(setAt) || Date.now() - setAt >= SESSION_DURATION_MS) {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_SET_AT_KEY);
    return false;
  }
  return true;
}

const isLocalDemoSession = () => localStorage.getItem(TOKEN_KEY) === LOCAL_DEMO_TOKEN;

let localDemoQuotaUsed = 0;

let localDemoInvoices: InvoiceResponse[] = [
  {
    invoice_id: 'demo-inv-aws',
    user_id: 'local-demo',
    invoice_number: 'INV-2026-8842',
    vendor_name: 'Amazon Web Services',
    issue_date: '2026-08-15',
    due_date: '2026-09-15',
    currency: 'USD',
    subtotal: 1474,
    tax_amount: 368.5,
    total_amount: 1842.5,
    status: 'PROCESSED',
    confidence_score: 99.6,
    line_items: [
      { description: 'Amazon EC2 compute instances', quantity: 4, unit_price: 235, amount: 940 },
      { description: 'Amazon S3 storage and transfer', quantity: 1, unit_price: 534, amount: 534 },
    ],
    s3_key: 'demo/aws-invoice.pdf',
    raw_summary: 'AWS invoice with EC2 and S3 charges.',
    created_at: '2026-08-15T10:00:00Z',
  },
  {
    invoice_id: 'demo-inv-dell',
    user_id: 'local-demo',
    invoice_number: 'INV-990231',
    vendor_name: 'Dell Technologies',
    issue_date: '2026-07-22',
    due_date: '2026-08-22',
    currency: 'USD',
    subtotal: 6844.5,
    tax_amount: 1605.5,
    total_amount: 8450,
    status: 'PROCESSED',
    confidence_score: 99.8,
    line_items: [
      { description: 'Dell Precision workstation', quantity: 2, unit_price: 3600, amount: 7200 },
      { description: 'ProSupport warranty', quantity: 2, unit_price: 625, amount: 1250 },
    ],
    s3_key: 'demo/dell-invoice.pdf',
    raw_summary: 'Dell workstation and support invoice.',
    created_at: '2026-07-22T10:00:00Z',
  },
];

export interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: { message: string; statusCode: number; details?: unknown };
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY);
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${config.apiBaseUrl}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) return undefined as T;

  let payload: ApiEnvelope<T>;
  try {
    payload = await response.json() as ApiEnvelope<T>;
  } catch {
    if (response.status === 404) {
      throw new Error(`API route not found (404): ${path}. Verify the backend deployed and produced amplify_outputs.json, or set VITE_API_BASE_URL explicitly, then redeploy Amplify.`);
    }
    throw new Error(`API returned a non-JSON response (${response.status})`);
  }

  if (!response.ok || !payload.success) {
    if (response.status === 404) {
      throw new Error(`API route not found (404): ${path}. Verify the backend deployed and produced amplify_outputs.json, or set VITE_API_BASE_URL explicitly, then redeploy Amplify.`);
    }
    throw new Error(payload.error?.message || `API request failed (${response.status})`);
  }
  return payload.data as T;
}

export interface InvoiceListOptions {
  query?: string;
  vendor?: string;
  status?: string;
  minAmount?: number;
  maxAmount?: number;
  limit?: number;
}
export const api = {
  startLocalDemo: (email: string, fullName?: string) => {
    // Only activate the local mock session on localhost/127.0.0.1.
    // On the deployed app demo/demo goes through the real API like any other user.
    const isLocal = typeof window !== 'undefined' &&
      ['localhost', '127.0.0.1'].includes(window.location.hostname);
    if (!isLocal) return false;

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedFullName = (fullName || '').trim().toLowerCase();
    const isDemoAccount =
      normalizedEmail === 'demo' ||
      normalizedEmail === 'demo@demo.com' ||
      normalizedFullName === 'demo';
    if (isDemoAccount) {
      persistSession(LOCAL_DEMO_TOKEN);
      sessionStorage.setItem('invoiceindex_demo_name', normalizedFullName === 'demo' ? 'Demo User' : (fullName || 'Demo User').trim());
      sessionStorage.setItem('invoiceindex_demo_email', 'demo@demo.com');
      return true;
    }
    return false;
  },

  register: (fullName: string, email: string, password: string) =>
    request<DemoSession>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ full_name: fullName, email, password }),
    }).then((session) => {
      persistSession(session.access_token);
      sessionStorage.setItem('invoiceindex_demo_email', session.email);
      return session;
    }),

  login: (email: string, password: string) =>
    request<DemoSession>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }).then((session) => {
      persistSession(session.access_token);
      sessionStorage.setItem('invoiceindex_demo_email', session.email);
      return session;
    }),

  changePassword: (currentPassword: string, newPassword: string) => {
    if (isLocalDemoSession()) {
      return Promise.resolve({ password_changed: true });
    }
    return request<{ password_changed: boolean }>('/auth/password', {
      method: 'PUT',
      body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
    });
  },

  logout: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_SET_AT_KEY);
  },

  listInvoices: (options: string | InvoiceListOptions = '') => {
    const normalizedQuery = typeof options === 'string'
      ? options.trim().toLowerCase()
      : (options.query || '').trim().toLowerCase();
    if (isLocalDemoSession()) {
      const items = normalizedQuery
        ? localDemoInvoices.filter((invoice) => JSON.stringify(invoice).toLowerCase().includes(normalizedQuery))
        : [...localDemoInvoices];
      return Promise.resolve({ query: normalizedQuery, total_matches: items.length, items });
    }
    let params = new URLSearchParams();
    if (typeof options === 'string') {
      if (normalizedQuery) params.set('q', normalizedQuery);
      params.set('limit', '100');
    } else {
      if (options.query) params.set('q', options.query);
      if (options.vendor) params.set('vendor', options.vendor);
      if (options.status) params.set('status', options.status);
      if (typeof options.minAmount === 'number') params.set('min_amount', String(options.minAmount));
      if (typeof options.maxAmount === 'number') params.set('max_amount', String(options.maxAmount));
      params.set('limit', String(options.limit ?? 100));
    }
    return request<SearchResponse>(`/invoices/search?${params.toString()}`);
  },

  getInvoice: (invoiceId: string) => {
    if (isLocalDemoSession()) {
      const invoice = localDemoInvoices.find((item) => item.invoice_id === invoiceId);
      if (invoice) return Promise.resolve(invoice);

      const uploaded: InvoiceResponse = {
        invoice_id: invoiceId,
        user_id: 'local-demo',
        invoice_number: 'DEMO-UPLOAD',
        vendor_name: 'Local Demo Document',
        issue_date: new Date().toISOString().slice(0, 10),
        currency: 'USD',
        subtotal: 100,
        tax_amount: 20,
        total_amount: 120,
        status: 'PROCESSED',
        confidence_score: 98.5,
        line_items: [{ description: 'Locally processed demo item', quantity: 1, unit_price: 100, amount: 100 }],
        s3_key: `demo/${invoiceId}.pdf`,
        raw_summary: 'This invoice was processed by the local UI demo.',
        created_at: new Date().toISOString(),
      };
      localDemoInvoices = [uploaded, ...localDemoInvoices];
      return Promise.resolve(uploaded);
    }
    return request<InvoiceResponse>(`/invoices/${encodeURIComponent(invoiceId)}`);
  },

  reviewInvoice: (invoiceId: string, payload: Record<string, unknown>) => {
    if (isLocalDemoSession()) {
      const invoice = localDemoInvoices.find((item) => item.invoice_id === invoiceId);
      if (invoice) {
        Object.assign(invoice, payload);
        invoice.review_status = payload.review_status as InvoiceResponse['review_status'] || 'reviewed';
        invoice.reviewed_at = new Date().toISOString();
      }
      return Promise.resolve(invoice || null);
    }
    return request<InvoiceResponse>(`/invoices/${encodeURIComponent(invoiceId)}/review`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteInvoice: (invoiceId: string) => {
    if (isLocalDemoSession()) {
      localDemoInvoices = localDemoInvoices.filter((invoice) => invoice.invoice_id !== invoiceId);
      return Promise.resolve({ deleted: true });
    }
    return request<{ deleted: boolean }>(`/invoices/${encodeURIComponent(invoiceId)}`, { method: 'DELETE' });
  },

  getUploadQuota: () => {
    if (isLocalDemoSession()) return Promise.resolve({ date: new Date().toISOString().slice(0, 10), used: localDemoQuotaUsed, limit: 3 });
    return request<UploadQuota>('/invoices/quota');
  },

  cancelUpload: (invoiceId: string) => {
    if (isLocalDemoSession()) {
      localDemoQuotaUsed = Math.max(localDemoQuotaUsed - 1, 0);
      localDemoInvoices = localDemoInvoices.filter((invoice) => invoice.invoice_id !== invoiceId);
      return Promise.resolve({ cancelled: true, quota: { date: new Date().toISOString().slice(0, 10), used: localDemoQuotaUsed, limit: 3 } });
    }
    return request<{ cancelled: boolean; quota: UploadQuota }>('/invoices/upload/cancel', {
      method: 'POST',
      body: JSON.stringify({ invoice_id: invoiceId }),
    });
  },

  initiateUpload: (file: File) => {
    if (isLocalDemoSession()) {
      const invoiceId = `demo-upload-${crypto.randomUUID()}`;
      localDemoQuotaUsed = Math.min(localDemoQuotaUsed + 1, 3);
      return Promise.resolve({
        invoice_id: invoiceId,
        upload_url: 'local-demo-upload',
        s3_key: `demo/${file.name}`,
        expires_in_seconds: 900,
        quota: { date: new Date().toISOString().slice(0, 10), used: localDemoQuotaUsed, limit: 3 },
      });
    }

    const extension = file.name.split('.').pop()?.toLowerCase();
    const contentType = file.type || (
      extension === 'pdf' ? 'application/pdf' :
      extension === 'png' ? 'image/png' :
      extension === 'jpg' || extension === 'jpeg' ? 'image/jpeg' :
      ''
    );
    return request<UploadResponse>('/invoices/upload', {
      method: 'POST',
      body: JSON.stringify({ file_name: file.name, content_type: contentType }),
    });
  },

  uploadToS3: async (url: string, file: File) => {
    if (isLocalDemoSession()) {
      await new Promise((resolve) => window.setTimeout(resolve, 400));
      return;
    }

    const extension = file.name.split('.').pop()?.toLowerCase();
    const contentType = file.type || (
      extension === 'pdf' ? 'application/pdf' :
      extension === 'png' ? 'image/png' : 'image/jpeg'
    );
    const response = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': contentType },
      body: file,
    });
    if (!response.ok) throw new Error(`S3 upload failed (${response.status})`);
  },

  isConfigured: () => {
    const localHost = typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname);
    if (localHost) return false;
    return Boolean(config.apiBaseUrl && !config.apiBaseUrl.includes('replace-with') && !config.apiBaseUrl.includes('localhost'));
  },
};

export interface DemoSession {
  access_token: string;
  token_type: string;
  user_id: string;
  email: string;
  plan_tier: string;
}

export interface UploadQuota {
  date: string;
  used: number;
  limit: number;
}

export interface UploadResponse {
  invoice_id: string;
  upload_url: string;
  s3_key: string;
  expires_in_seconds: number;
  quota: UploadQuota;
}

export interface TaxBreakdown {
  tax_type: string;
  rate_percentage: number;
  amount: number;
}
export interface InvoiceResponse {
  invoice_id: string;
  user_id: string;
  invoice_number: string;
  vendor_name: string;
  vendor_tax_id?: string | null;
  issue_date: string;
  due_date?: string;
  currency: string;
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  status: 'UPLOADED' | 'PROCESSING' | 'PROCESSED' | 'FAILED';
  confidence_score: number;
  line_items: Array<{ description: string; quantity: number; unit_price: number; amount: number; sku?: string }>;
  tax_breakdowns?: TaxBreakdown[];
  document_title?: string | null;
  key_value_pairs?: Record<string, unknown>;
  tables?: Array<Record<string, unknown>>;
  extracted_data?: Record<string, unknown>;
  s3_key: string;
  document_url?: string;
  raw_summary?: string;
  error_message?: string;
  created_at: string;
  updated_at?: string;
  review_status?: 'needs_review' | 'reviewed' | 'rejected';
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  corrections?: Record<string, unknown>;
}

export interface SearchResponse {
  query: string;
  total_matches: number;
  items: InvoiceResponse[];
}
