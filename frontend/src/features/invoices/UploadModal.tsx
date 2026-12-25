import React, { useEffect, useState } from 'react';
import { UploadCloud, X, CheckCircle2, Loader2, AlertCircle, Files } from 'lucide-react';
import { api, UploadQuota } from '../../services/api';
import { uploadQueue } from '../../services/uploadQueue';

interface UploadModalProps {
  onClose: () => void;
}

const MAX_BYTES = 1024 * 1024;

export const UploadModal: React.FC<UploadModalProps> = ({ onClose }) => {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [status, setStatus] = useState<'idle' | 'starting' | 'error'>('idle');
  const [error, setError] = useState('');
  const [quota, setQuota] = useState<UploadQuota | null>(null);

  useEffect(() => {
    api.getUploadQuota().then(setQuota).catch(() => setQuota(null));
  }, []);

  const validateAndAddFiles = (files: File[]) => {
    setStatus('idle');
    setError('');
    const accepted: File[] = [];
    const rejected: string[] = [];

    for (const file of files) {
      const extension = file.name.split('.').pop()?.toLowerCase();
      const allowed = ['pdf', 'png', 'jpg', 'jpeg'].includes(extension || '')
        && (file.type === '' || ['application/pdf', 'image/png', 'image/jpeg'].includes(file.type));
      if (!allowed) {
        rejected.push(`${file.name}: unsupported format`);
      } else if (file.size > MAX_BYTES) {
        rejected.push(`${file.name}: maximum size is 1 MB`);
      } else {
        accepted.push(file);
      }
    }

    setSelectedFiles((current) => {
      const merged = [...current];
      for (const file of accepted) {
        if (!merged.some((item) => item.name === file.name && item.size === file.size && item.lastModified === file.lastModified)) {
          merged.push(file);
        }
      }

      const messages = [...rejected];
      if (quota && quota.used + merged.length > quota.limit) {
        const remaining = Math.max(quota.limit - quota.used, 0);
        messages.push(remaining === 0
          ? 'Daily upload limit reached. No uploads remain today.'
          : `Only ${remaining} successful upload${remaining === 1 ? '' : 's'} remain today; reduce your selection to ${remaining} file${remaining === 1 ? '' : 's'}.`);
      }

      if (messages.length) {
        setError(messages.join(' · '));
        setStatus('error');
      }
      return merged;
    });
  };

  const handleDropFiles = (event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);
    validateAndAddFiles(Array.from(event.dataTransfer.files));
  };

  const handleStartUploads = () => {
    if (!selectedFiles.length) return;
    setStatus('starting');
    setError('');

    if (quota && quota.used + selectedFiles.length > quota.limit) {
      setStatus('error');
      setError(`Only ${Math.max(quota.limit - quota.used, 0)} successful upload(s) remain today.`);
      return;
    }

    void uploadQueue.startFiles(selectedFiles);
    onClose();
  };

  const remaining = quota ? Math.max(quota.limit - quota.used, 0) : 3;
  const selectionExceedsQuota = quota ? quota.used + selectedFiles.length > quota.limit : false;
  const hasBlockingError = status === 'error' && Boolean(error);
  const uploadDisabled = !selectedFiles.length || status === 'starting' || hasBlockingError || selectionExceedsQuota;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          aria-label="Close upload modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="pr-10">
          <h3 className="text-lg font-extrabold text-slate-900">Upload Invoice Documents</h3>
          <p className="text-xs text-slate-500 mt-1">PDF, PNG, JPG or JPEG — 1 MB maximum per invoice.</p>
        </div>

        {quota && (
          <div className="mt-4 mb-5 rounded-xl border border-[#D6E4FF] bg-[#EFF6FF] px-3 py-2.5 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wide text-[#155EEF]">Daily upload allowance</p>
              <p className="text-xs text-slate-600 mt-0.5">{remaining} upload(s) remaining. Resets at 00:00 UTC.</p>
            </div>
            <span className="text-xs font-extrabold text-[#080F24] shrink-0">{quota.used}/{quota.limit} used</span>
          </div>
        )}

        {status === 'error' && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div
          onDragEnter={(event) => { event.preventDefault(); setDragActive(true); }}
          onDragLeave={(event) => { event.preventDefault(); setDragActive(false); }}
          onDragOver={(event) => event.preventDefault()}
          onDrop={handleDropFiles}
          className={`border-2 border-dashed rounded-2xl p-7 text-center transition-all ${dragActive ? 'border-[#2563EB] bg-[#EFF6FF]' : 'border-slate-200 hover:border-[#D6E4FF] hover:bg-[#EFF6FF]/50'}`}
        >
          <div className="w-14 h-14 rounded-2xl bg-[#EFF6FF] text-[#155EEF] flex items-center justify-center mx-auto mb-3">
            <Files className="w-7 h-7" />
          </div>
          <p className="text-sm font-bold text-slate-800">Drag & Drop invoices here</p>
          <p className="text-xs text-slate-400 mt-1">Select one or many documents</p>
          <label className="mt-4 inline-block px-4 py-2 rounded-xl bg-[#155EEF] text-white text-xs font-semibold cursor-pointer hover:bg-[#2563EB] transition-colors shadow-sm">
            Browse Documents
            <input
              type="file"
              multiple
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={(event) => validateAndAddFiles(Array.from(event.target.files || []))}
              className="hidden"
            />
          </label>
        </div>

        {selectedFiles.length > 0 && (
          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-slate-700">{selectedFiles.length} document(s) selected</p>
              <button onClick={() => { setSelectedFiles([]); setError(''); setStatus('idle'); }} className="text-[11px] font-semibold text-slate-400 hover:text-rose-600">Clear all</button>
            </div>
            <div className="max-h-36 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
              {selectedFiles.map((file) => (
                <div key={`${file.name}-${file.lastModified}`} className="px-3 py-2 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span className="text-xs text-slate-700 truncate">{file.name}</span>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedFiles((current) => {
                        const next = current.filter((item) => item !== file);
                        if (quota && quota.used + next.length <= quota.limit) {
                          setError('');
                          setStatus('idle');
                        }
                        return next;
                      });
                    }}
                    className="p-1 text-slate-400 hover:text-rose-600"
                    aria-label={`Remove ${file.name}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {error && selectedFiles.length === 0 && (
          <div className="mt-3 text-xs text-rose-600">{error}</div>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50">Cancel</button>
          <button
            onClick={handleStartUploads}
            disabled={uploadDisabled}
            className="px-5 py-2.5 rounded-xl bg-[#080F24] text-white text-xs font-bold hover:bg-[#155EEF] disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {status === 'starting' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UploadCloud className="w-3.5 h-3.5" />}
            {selectedFiles.length > 1 ? `Upload ${selectedFiles.length} invoices` : 'Upload invoice'}
          </button>
        </div>
      </div>
    </div>
  );
};
