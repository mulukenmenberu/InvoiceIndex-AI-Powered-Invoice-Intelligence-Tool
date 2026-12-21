import { api } from './api';

export type UploadJobStatus = 'queued' | 'uploading' | 'processing' | 'processed' | 'failed';

export interface UploadJob {
  id: string;
  fileName: string;
  status: UploadJobStatus;
  invoiceId?: string;
  error?: string;
  createdAt: number;
}

export interface UploadNotification {
  id: string;
  title: string;
  message: string;
  kind: 'success' | 'error' | 'info';
  createdAt: number;
  read: boolean;
}

interface QueueSnapshot {
  jobs: UploadJob[];
  notifications: UploadNotification[];
}

const JOBS_KEY = 'invoiceindex_upload_jobs';
const NOTIFICATIONS_KEY = 'invoiceindex_upload_notifications';

const listeners = new Set<(snapshot: QueueSnapshot) => void>();
let jobs: UploadJob[] = [];
let notifications: UploadNotification[] = [];
let pollTimer: number | null = null;

function loadStoredState() {
  if (typeof window === 'undefined') return;
  try {
    jobs = JSON.parse(localStorage.getItem(JOBS_KEY) || '[]');
    notifications = JSON.parse(localStorage.getItem(NOTIFICATIONS_KEY) || '[]');
  } catch {
    jobs = [];
    notifications = [];
  }
}

function persist() {
  if (typeof window === 'undefined') return;
  localStorage.setItem(JOBS_KEY, JSON.stringify(jobs));
  localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notifications));
}

function snapshot(): QueueSnapshot {
  return { jobs: [...jobs], notifications: [...notifications] };
}

function emit() {
  persist();
  const state = snapshot();
  listeners.forEach((listener) => listener(state));
}

function updateJob(id: string, patch: Partial<UploadJob>) {
  jobs = jobs.map((job) => job.id === id ? { ...job, ...patch } : job);
  emit();
}

function addNotification(notification: Omit<UploadNotification, 'id' | 'createdAt' | 'read'>) {
  notifications = [{
    ...notification,
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    read: false,
  }, ...notifications].slice(0, 20);
  emit();

  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(notification.title, { body: notification.message });
  }
}

async function pollJob(job: UploadJob) {
  if (!job.invoiceId) return;
  try {
    const invoice = await api.getInvoice(job.invoiceId);
    if (invoice.status === 'PROCESSED') {
      updateJob(job.id, { status: 'processed' });
      addNotification({
        title: 'Invoice processed',
        message: `${job.fileName} was extracted and added to your workspace.`,
        kind: 'success',
      });
    } else if (invoice.status === 'FAILED') {
      updateJob(job.id, {
        status: 'failed',
        error: invoice.error_message || 'Invoice processing failed.',
      });
      addNotification({
        title: 'Invoice processing failed',
        message: `${job.fileName}: ${invoice.error_message || 'The document could not be processed.'}`,
        kind: 'error',
      });
    }
  } catch {
    // Transient API or network errors keep the job processing; the next poll retries.
  }
}

async function pollActiveJobs() {
  const active = jobs.filter((job) => job.status === 'processing' && job.invoiceId);
  await Promise.all(active.map(pollJob));

  const hasActive = jobs.some((job) => ['queued', 'uploading', 'processing'].includes(job.status));
  if (!hasActive && pollTimer !== null) {
    window.clearInterval(pollTimer);
    pollTimer = null;
  }
}

function ensurePolling() {
  if (pollTimer !== null) return;
  pollTimer = window.setInterval(() => {
    void pollActiveJobs();
  }, 2500);
}

export const uploadQueue = {
  initialize() {
    loadStoredState();
    jobs = jobs.map((job) => ['queued', 'uploading', 'processing'].includes(job.status)
      ? { ...job, status: 'processing' }
      : job);
    emit();
    ensurePolling();
  },

  subscribe(listener: (snapshot: QueueSnapshot) => void) {
    listeners.add(listener);
    listener(snapshot());
    return () => { listeners.delete(listener); };
  },

  getSnapshot: snapshot,

  markNotificationsRead() {
    notifications = notifications.map((notification) => ({ ...notification, read: true }));
    emit();
  },

  clearNotifications() {
    notifications = [];
    emit();
  },

  clearFinishedJobs() {
    jobs = jobs.filter((job) => ['queued', 'uploading', 'processing'].includes(job.status));
    emit();
  },

  async startFiles(files: File[]) {
    if (!files.length) return;

    if ('Notification' in window && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        // In-app notifications remain available if browser permission is denied.
      }
    }

    const createdJobs: UploadJob[] = files.map((file) => ({
      id: crypto.randomUUID(),
      fileName: file.name,
      status: 'queued',
      createdAt: Date.now(),
    }));
    jobs = [...createdJobs, ...jobs].slice(0, 50);
    emit();

    addNotification({
      title: files.length === 1 ? 'Upload started' : 'Bulk upload started',
      message: `${files.length} ${files.length === 1 ? 'invoice' : 'invoices'} are being processed in the background.`,
      kind: 'info',
    });

    await Promise.all(createdJobs.map(async (job, index) => {
      const file = files[index];
      updateJob(job.id, { status: 'uploading' });

      let uploadId: string | undefined;
      try {
        if (file.size > 1024 * 1024) {
          throw new Error('Maximum allowed size is 1 MB per invoice.');
        }

        const upload = await api.initiateUpload(file);
        uploadId = upload.invoice_id;
        await api.uploadToS3(upload.upload_url, file);
        updateJob(job.id, { status: 'processing', invoiceId: upload.invoice_id });
      } catch (error) {
        if (uploadId) {
          try { await api.cancelUpload(uploadId); } catch { /* retain original error */ }
        }
        const message = error instanceof Error ? error.message : 'Upload failed.';
        updateJob(job.id, { status: 'failed', error: message });
        addNotification({
          title: 'Upload failed',
          message: `${file.name}: ${message}`,
          kind: 'error',
        });
      }
    }));

    ensurePolling();
  },
};

if (typeof window !== 'undefined') {
  loadStoredState();
}
