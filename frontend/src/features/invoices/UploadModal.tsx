import React, { useEffect, useState } from 'react';
import { UploadCloud, X, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';
import { api, UploadQuota } from '../../services/api';

interface UploadModalProps {
  onClose: () => void;
}

export const UploadModal: React.FC<UploadModalProps> = ({ onClose }) => {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [status, setStatus] = useState<'idle' | 'uploading' | 'processing' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');
  const [quota, setQuota] = useState<UploadQuota | null>(null);

  useEffect(() => {
    api.getUploadQuota().then(setQuota).catch(() => setQuota(null));
  }, []);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelected(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelected(e.target.files[0]);
    }
  };

  const handleFileSelected = async (file: File) => {
    setSelectedFile(file);
    setError('');

    const MAX_BYTES = 1 * 1024 * 1024; // 1 MB
    if (file.size > MAX_BYTES) {
      setStatus('error');
      setError(`File is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum allowed size is 1 MB.`);
      return;
    }

    if (!api.isConfigured()) {
      setStatus('error');
      setError('The API endpoint is not configured. Deploy the Amplify backend or set VITE_API_BASE_URL, then redeploy.');
      return;
    }

    let uploadId = '';
    let s3UploadCompleted = false;
    try {
      if (quota && quota.used >= quota.limit) {
        throw new Error('Daily upload limit reached. You can upload up to 3 invoices per day.');
      }
      setStatus('uploading');
      const upload = await api.initiateUpload(file);
      uploadId = upload.invoice_id;
      setQuota(upload.quota);
      await api.uploadToS3(upload.upload_url, file);
      s3UploadCompleted = true;
      setStatus('processing');

      for (let attempt = 0; attempt < 30; attempt += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 2000));
        const invoice = await api.getInvoice(upload.invoice_id);
        if (invoice.status === 'PROCESSED') {
          setStatus('done');
          return;
        }
        if (invoice.status === 'FAILED') {
          throw new Error(invoice.error_message || 'Amazon Bedrock could not process this invoice');
        }
      }

      throw new Error('Processing is still in progress. The invoice will remain available under Invoices.');
    } catch (uploadError) {
      if (uploadId && !s3UploadCompleted) {
        try {
          const cancellation = await api.cancelUpload(uploadId);
          setQuota(cancellation.quota);
        } catch {
          // Keep the original upload error when cancellation is unavailable.
        }
      }
      setStatus('error');
      setError(uploadError instanceof Error ? uploadError.message : 'Upload failed');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-lg font-extrabold text-slate-900 mb-1">
          Upload Invoice Document
        </h3>
        <p className="text-xs text-slate-500 mb-3">
          Supported formats: PDF, PNG, JPG — max 1 MB. Encrypted directly to AWS S3.
        </p>
        {quota && (
          <div className="mb-5 rounded-xl border border-[#D6E4FF] bg-[#EFF6FF] px-3 py-2.5 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wide text-[#155EEF]">Daily upload allowance</p>
              <p className="text-xs text-slate-600 mt-0.5">Successful uploads reset at 00:00 UTC.</p>
            </div>
            <span className="text-xs font-extrabold text-[#080F24] shrink-0">{quota.used}/{quota.limit} used</span>
          </div>
        )}

        {status === 'idle' && (
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all ${
              dragActive 
                ? 'border-[#2563EB] bg-[#EFF6FF]' 
                : 'border-slate-200 hover:border-[#D6E4FF] hover:bg-[#EFF6FF]/50'
            }`}
          >
            <div className="w-14 h-14 rounded-2xl bg-[#EFF6FF] text-[#155EEF] flex items-center justify-center mx-auto mb-3">
              <UploadCloud className="w-7 h-7" />
            </div>

            <p className="text-sm font-bold text-slate-800">
              Drag & Drop your invoice here
            </p>
            <p className="text-xs text-slate-400 mt-1">or browse files from your computer</p>

            <label className="mt-4 inline-block px-4 py-2 rounded-xl bg-[#155EEF] text-white text-xs font-semibold cursor-pointer hover:bg-[#2563EB] transition-colors shadow-sm">
              Browse Document
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>
        )}

        {(status === 'uploading' || status === 'processing') && (
          <div className="py-10 text-center space-y-4">
            <Loader2 className="w-10 h-10 text-[#155EEF] animate-spin mx-auto" />
            <div>
              <p className="text-sm font-bold text-slate-800">
                {status === 'uploading' ? 'Uploading to secure S3 storage...' : 'Amazon Bedrock AI extracting structured tokens...'}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {selectedFile?.name} ({(selectedFile?.size ? selectedFile.size / 1024 : 0).toFixed(0)} KB)
              </p>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="py-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-7 h-7" />
            </div>
            <div>
              <h4 className="text-base font-bold text-slate-900">Upload could not complete</h4>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">{error}</p>
            </div>
            <button onClick={() => setStatus('idle')} className="px-6 py-2.5 rounded-full border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50">
              Try again
            </button>
          </div>
        )}

        {status === 'done' && (
          <div className="py-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <h4 className="text-base font-bold text-slate-900">Invoice Extracted & Indexed!</h4>
              <p className="text-xs text-slate-500 mt-1">
                Line items, VAT rates, and vendor fields are now immediately searchable across the platform.
              </p>
            </div>
            <button
              onClick={onClose}
              className="mt-4 px-6 py-2.5 rounded-full bg-[#080F24] text-white text-xs font-bold hover:bg-[#155EEF] transition-colors"
            >
              Done
            </button>
          </div>
        )}

      </div>
    </div>
  );
};
