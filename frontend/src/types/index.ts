export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  category?: string;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  vendorName: string;
  vendorTaxId?: string;
  issueDate: string;
  dueDate: string;
  currency: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  status: 'processed' | 'processing' | 'failed';
  confidenceScore: number;
  lineItems: LineItem[];
  rawTextSnippet?: string;
  fileKey: string;
  documentTitle?: string;
  keyValuePairs?: Record<string, unknown>;
  extractedData?: Record<string, unknown>;
  tables?: Array<Record<string, unknown>>;
}

export interface SearchFilterState {
  query: string;
  vendor?: string;
  minAmount?: number;
  maxAmount?: number;
  startDate?: string;
  endDate?: string;
}
