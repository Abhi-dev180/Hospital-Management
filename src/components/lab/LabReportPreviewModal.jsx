import { useEffect, useRef, useState } from 'react';
import { X, Download, Printer, FileText, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import API_URL from '../../config/api';

export default function LabReportPreviewModal({ order, onClose }) {
  const [pdfUrl, setPdfUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const iframeRef = useRef(null);

  useEffect(() => {
    if (!order?.id) return;
    let active = true;
    let objectUrl = null;
    setLoading(true);

    const token = localStorage.getItem('token');
    fetch(`${API_URL}/api/lab-orders/${order.id}/report-pdf`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('Could not generate report PDF');
        return res.blob();
      })
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setPdfUrl(objectUrl);
      })
      .catch((err) => {
        if (active) toast.error(err.message || 'Failed to load PDF report');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [order?.id]);

  if (!order) return null;

  const filename = `lab_report_${order.orderNumber || order.id}.pdf`;

  const handlePrint = () => {
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.focus();
      iframeRef.current.contentWindow.print();
    } else if (pdfUrl) {
      window.open(pdfUrl, '_blank');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl h-[88vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 truncate">
                Official Lab Report — {order.orderNumber || `#${order.id}`}
              </h3>
              <p className="text-[11px] text-slate-500 truncate">
                Patient: {order.patientName || 'Patient'} • {order.hospitalName || 'Diagnostic Lab'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              disabled={!pdfUrl}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer disabled:opacity-50"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>

            {pdfUrl && (
              <a
                href={pdfUrl}
                download={filename}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-xs transition"
              >
                <Download className="w-3.5 h-3.5" />
                Download PDF
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 cursor-pointer"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* PDF Viewer */}
        <div className="flex-1 bg-slate-100 flex items-center justify-center overflow-hidden">
          {loading ? (
            <div className="flex flex-col items-center gap-2 text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-sky-600" />
              <span className="text-xs font-semibold">Compiling clinical PDF report...</span>
            </div>
          ) : pdfUrl ? (
            <iframe
              ref={iframeRef}
              src={pdfUrl}
              title={`Lab Report ${order.orderNumber || order.id}`}
              className="w-full h-full border-0"
            />
          ) : (
            <div className="text-xs text-slate-500 font-medium">
              Unable to render PDF preview. Try refreshing.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
