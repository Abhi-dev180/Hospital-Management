import { useEffect, useRef, useState } from 'react';
import {
  X, Plus, Trash2, AlertTriangle, CheckCircle2, Save,
  UploadCloud, FileText, Image as ImageIcon, ClipboardEdit, ExternalLink
} from 'lucide-react';
import toast from 'react-hot-toast';
import API_URL from '../../config/api';

const DEFAULT_ROW = {
  testName: '',
  observedValue: '',
  refMin: '',
  refMax: '',
  units: '',
  technicianNotes: ''
};

const ALLOWED_FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export const isValueAbnormal = (observedValue, refMin, refMax) => {
  const num = parseFloat(observedValue);
  if (Number.isNaN(num)) return false;
  const min = refMin !== '' && refMin !== null && refMin !== undefined ? Number(refMin) : null;
  const max = refMax !== '' && refMax !== null && refMax !== undefined ? Number(refMax) : null;
  if (min !== null && !Number.isNaN(min) && num < min) return true;
  if (max !== null && !Number.isNaN(max) && num > max) return true;
  return false;
};

const formatBytes = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const mapResultToRow = (r) => ({
  testId: r.testId || null,
  testName: r.testName || '',
  observedValue: r.observedValue !== undefined && r.observedValue !== null ? String(r.observedValue) : '',
  refMin: r.refMin !== undefined && r.refMin !== null ? String(r.refMin) : '',
  refMax: r.refMax !== undefined && r.refMax !== null ? String(r.refMax) : '',
  units: r.units || '',
  technicianNotes: r.technicianNotes || ''
});

const STARTER_ROW = {
  testName: 'Hemoglobin',
  observedValue: '',
  refMin: '12.0',
  refMax: '17.5',
  units: 'g/dL',
  technicianNotes: ''
};

export default function AdminLabResultEntry({ order, initialTab = 'digital', onClose, onSaved }) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [rows, setRows] = useState(() =>
    Array.isArray(order?.results) && order.results.length > 0
      ? order.results.map(mapResultToRow)
      : [{ ...STARTER_ROW }]
  );
  const [loadingResults, setLoadingResults] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Scanned Report Upload State
  const fileInputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [fileError, setFileError] = useState('');
  const [scanNotes, setScanNotes] = useState(order?.scannedReportNotes || '');
  const [markReady, setMarkReady] = useState(true);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, order?.id]);

  useEffect(() => {
    if (!order?.id) return;
    if (Array.isArray(order.results) && order.results.length > 0) {
      setRows(order.results.map(mapResultToRow));
      return;
    }
    let active = true;
    setLoadingResults(true);
    const token = localStorage.getItem('token');
    fetch(`${API_URL}/api/lab-orders/${order.id}/results`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (Array.isArray(data.results) && data.results.length > 0) {
          setRows(data.results.map(mapResultToRow));
        } else {
          setRows([{ ...STARTER_ROW }]);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingResults(false);
      });
    return () => {
      active = false;
    };
  }, [order?.id, order?.results]);

  if (!order) return null;

  const updateRow = (idx, field, value) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: value } : r)));
  };

  const addRow = () => setRows((prev) => [...prev, { ...DEFAULT_ROW }]);
  const removeRow = (idx) => setRows((prev) => prev.filter((_, i) => i !== idx));

  const validateAndSelectFile = (file) => {
    setFileError('');
    if (!file) return;

    const extOk = /\.(pdf|jpe?g|png)$/i.test(file.name || '');
    if (!ALLOWED_FILE_TYPES.includes(file.type) && !extOk) {
      const msg = 'Unsupported file format. Only PDF, JPG, and PNG files (max 10 MB) are allowed.';
      setFileError(msg);
      toast.error(msg);
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      const msg = `File too large (${formatBytes(file.size)}). Maximum allowed size is 10 MB.`;
      setFileError(msg);
      toast.error(msg);
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    if (file.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl(null);
    }
  };

  const clearSelectedFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setFileError('');
    setUploadProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validRows = rows.filter((r) => r.testName.trim() && String(r.observedValue).trim() !== '');
    if (validRows.length === 0) {
      return toast.error('Enter at least one parameter name and observed value');
    }

    setSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/api/lab-orders/${order.id}/results`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ results: validRows })
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('Lab test results saved!');
        if (onSaved) onSaved(data.results || []);
        onClose();
      } else {
        toast.error(data.message || 'Failed to save lab results');
      }
    } catch {
      toast.error('Network error saving lab results');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadScannedReport = (e) => {
    e.preventDefault();
    if (!selectedFile) {
      const msg = 'Please select or drop a PDF, JPG, or PNG report scan first.';
      setFileError(msg);
      return toast.error(msg);
    }

    setUploading(true);
    setUploadProgress(5);

    const formData = new FormData();
    formData.append('report', selectedFile);
    formData.append('notes', scanNotes.trim());
    formData.append('markReady', String(markReady));

    const token = localStorage.getItem('token');
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_URL}/api/lab-orders/${order.id}/upload-scanned-report`);
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) {
        const pct = Math.min(98, Math.round((ev.loaded / ev.total) * 100));
        setUploadProgress(pct);
      }
    };

    xhr.onload = () => {
      setUploadProgress(100);
      setUploading(false);
      let payload = {};
      try {
        payload = JSON.parse(xhr.responseText || '{}');
      } catch {
        payload = {};
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        toast.success('Scanned report uploaded successfully!');
        if (onSaved) onSaved(payload.order || payload);
        onClose();
      } else {
        const msg = payload.message || 'Failed to upload scanned report';
        setFileError(msg);
        toast.error(msg);
      }
    };

    xhr.onerror = () => {
      setUploading(false);
      setUploadProgress(0);
      const msg = 'Network error uploading scanned report';
      setFileError(msg);
      toast.error(msg);
    };

    xhr.send(formData);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        <div className="px-5 pt-4 pb-3 border-b border-slate-200 bg-slate-50 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Lab Report Entry — {order.orderNumber || `#${order.id}`}
              </h2>
              <p className="text-xs text-slate-500">
                Patient: <span className="font-semibold text-slate-700">{order.patientName}</span> • Enter digital parameters or upload a scanned paper report.
              </p>
            </div>
            <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Tab Switcher */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('digital')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'digital'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <ClipboardEdit className="w-3.5 h-3.5" />
              Digital Parameters
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('upload')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'upload'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <UploadCloud className="w-3.5 h-3.5" />
              Upload Scanned Report
              {order.scannedReportUrl && (
                <span className={`ml-1 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold ${
                  activeTab === 'upload' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-700'
                }`}>
                  Attached
                </span>
              )}
            </button>
          </div>
        </div>

        {activeTab === 'digital' ? (
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              {loadingResults && (
                <div className="text-xs font-semibold text-indigo-600 bg-indigo-50 border border-indigo-100 px-3 py-2 rounded-xl">
                  Loading saved parameters...
                </div>
              )}
              {!loadingResults && Array.isArray(order?.results) && order.results.length > 0 && (
                <div className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  Showing {rows.length} saved parameter(s). Edit values below and click Save Results to update.
                </div>
              )}
              {rows.map((row, idx) => {
                const abnormal = isValueAbnormal(row.observedValue, row.refMin, row.refMax);
                return (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-xl border transition-all space-y-3 ${
                      abnormal ? 'border-rose-400 bg-rose-50/70' : 'border-slate-200 bg-slate-50/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-600">Parameter #{idx + 1}</span>
                      <div className="flex items-center gap-2">
                        {row.observedValue !== '' && (
                          abnormal ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-600 text-white">
                              <AlertTriangle className="w-3 h-3" /> ABNORMAL
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">
                              <CheckCircle2 className="w-3 h-3" /> NORMAL
                            </span>
                          )
                        )}
                        {rows.length > 1 && (
                          <button type="button" onClick={() => removeRow(idx)} className="text-rose-500 hover:text-rose-700 cursor-pointer">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                      <div className="col-span-2 sm:col-span-2">
                        <label className="block text-[10px] font-bold uppercase tracking-wide text-slate-500 mb-1">
                          Parameter Name *
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Hemoglobin"
                          value={row.testName}
                          onChange={(e) => updateRow(idx, 'testName', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wide text-slate-500 mb-1">
                          Observed Value *
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. 14.2"
                          value={row.observedValue}
                          onChange={(e) => updateRow(idx, 'observedValue', e.target.value)}
                          className={`w-full px-3 py-2 rounded-lg border text-xs font-bold ${
                            abnormal
                              ? 'border-rose-500 bg-rose-100 text-rose-900 focus:ring-rose-500'
                              : 'border-slate-200 bg-white text-slate-900'
                          }`}
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wide text-slate-500 mb-1">
                          Ref Min
                        </label>
                        <input
                          type="number"
                          step="any"
                          placeholder="Min"
                          value={row.refMin}
                          onChange={(e) => updateRow(idx, 'refMin', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wide text-slate-500 mb-1">
                          Ref Max
                        </label>
                        <input
                          type="number"
                          step="any"
                          placeholder="Max"
                          value={row.refMax}
                          onChange={(e) => updateRow(idx, 'refMax', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wide text-slate-500 mb-1">
                          Units
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. g/dL, mg/dL"
                          value={row.units}
                          onChange={(e) => updateRow(idx, 'units', e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold uppercase tracking-wide text-slate-500 mb-1">
                          Technician Notes (optional)
                        </label>
                        <input
                          type="text"
                          placeholder="Clinical note or observation"
                          value={row.technicianNotes}
                          onChange={(e) => updateRow(idx, 'technicianNotes', e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={addRow}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Parameter
              </button>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 bg-white flex justify-end gap-2 shrink-0">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer">
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {submitting ? 'Saving...' : 'Save Results'}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleUploadScannedReport} className="p-5 overflow-y-auto space-y-4 flex-1">
            {order.scannedReportUrl && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-emerald-900 truncate">
                    Existing scan attached: {order.scannedReportName || 'Scanned Report'}
                  </p>
                  <p className="text-[11px] text-emerald-700">
                    Uploading a new file will replace the current scanned report.
                  </p>
                </div>
                <a
                  href={order.scannedReportUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-emerald-200 text-emerald-700 text-[11px] font-bold shrink-0 hover:bg-emerald-100"
                >
                  Open <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}

            {/* Drag and drop zone */}
            <div
              onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
              onDragLeave={(e) => { e.preventDefault(); setDragActive(false); }}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                const dropped = e.dataTransfer.files?.[0];
                if (dropped) validateAndSelectFile(dropped);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all cursor-pointer ${
                dragActive
                  ? 'border-indigo-500 bg-indigo-50/70 scale-[1.01]'
                  : fileError
                  ? 'border-rose-300 bg-rose-50/40'
                  : 'border-slate-300 hover:border-indigo-400 bg-slate-50/60'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                onChange={(e) => validateAndSelectFile(e.target.files?.[0])}
                className="hidden"
              />
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto mb-3">
                <UploadCloud className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-800">
                Drag & drop scanned paper report here, or <span className="text-indigo-600 underline">browse file</span>
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Accepted formats: <span className="font-semibold">PDF, JPG, PNG</span> • Maximum file size: <span className="font-semibold">10 MB</span>
              </p>
            </div>

            {fileError && (
              <div className="flex items-center gap-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{fileError}</span>
              </div>
            )}

            {selectedFile && (
              <div className="p-3.5 rounded-xl border border-indigo-200 bg-indigo-50/40 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {previewUrl ? (
                    <img src={previewUrl} alt="Scan preview" className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0" />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                      {selectedFile.type === 'application/pdf' ? <FileText className="w-6 h-6" /> : <ImageIcon className="w-6 h-6" />}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{selectedFile.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {formatBytes(selectedFile.size)} • {selectedFile.type || 'Document'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={clearSelectedFile}
                  disabled={uploading}
                  className="p-1.5 rounded-lg hover:bg-rose-100 text-rose-600 cursor-pointer disabled:opacity-50"
                  title="Remove file"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}

            {(uploading || uploadProgress > 0) && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] font-bold text-slate-600">
                  <span>{uploading ? 'Uploading scanned report...' : 'Upload complete'}</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 rounded-full transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Technician / Pathologist Notes (optional)</label>
                <input
                  type="text"
                  value={scanNotes}
                  onChange={(e) => setScanNotes(e.target.value)}
                  placeholder="e.g. Verified physical lab sheet signed by Dr. Sharma"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={markReady}
                  onChange={(e) => setMarkReady(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                Automatically update order status to <span className="font-bold text-emerald-700">Report Ready</span>
              </label>
            </div>

            <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer">
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploading || !selectedFile}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                {uploading ? `Uploading (${uploadProgress}%)` : 'Upload Scanned Report'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
