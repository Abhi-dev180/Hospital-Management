import { useEffect, useRef, useState } from 'react';
import { X, Download, Printer, FileText, Loader2, Image as ImageIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import API_URL from '../../config/api';

export default function LabReportPreviewModal({ order, onClose }) {
  const hasScanned = Boolean(order?.scannedReportUrl);
  const [viewMode, setViewMode] = useState(hasScanned ? 'scanned' : 'generated');
  const [pdfUrl, setPdfUrl] = useState(null);
  const [loading, setLoading] = useState(!hasScanned);
  const iframeRef = useRef(null);

  useEffect(() => {
    setViewMode(order?.scannedReportUrl ? 'scanned' : 'generated');
  }, [order?.id, order?.scannedReportUrl]);

  useEffect(() => {
    if (!order?.id || viewMode !== 'generated') return;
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
  }, [order?.id, viewMode]);

  if (!order) return null;

  const isScannedView = viewMode === 'scanned' && hasScanned;
  const scannedIsImage =
    isScannedView &&
    (String(order.scannedReportType || '').startsWith('image/') ||
      /\.(jpe?g|png|webp)(\?|$)/i.test(order.scannedReportUrl || ''));

  const filename = isScannedView
    ? (order.scannedReportName || `scanned_report_${order.orderNumber || order.id}`)
    : `lab_report_${order.orderNumber || order.id}.pdf`;

  const downloadHref = isScannedView ? order.scannedReportUrl : pdfUrl;

  const handlePrint = () => {
    if (isScannedView && scannedIsImage) {
      const w = window.open('', '_blank');
      if (w) {
        w.document.write(`<img src="${order.scannedReportUrl}" style="max-width:100%;height:auto;" onload="window.print()" />`);
        w.document.close();
      }
      return;
    }
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.focus();
      iframeRef.current.contentWindow.print();
    } else if (downloadHref) {
      window.open(downloadHref, '_blank');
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
              {scannedIsImage ? <ImageIcon className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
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

          <div className="flex flex-wrap items-center gap-2">
            {hasScanned && (
              <div className="inline-flex rounded-xl bg-slate-200/80 p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setViewMode('scanned')}
                  className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                    viewMode === 'scanned' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Uploaded Scan
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('generated')}
                  className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                    viewMode === 'generated' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Digital PDF
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handlePrint}
              disabled={!downloadHref}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer disabled:opacity-50"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>

            {downloadHref && (
              <a
                href={downloadHref}
                download={filename}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-xs transition"
              >
                <Download className="w-3.5 h-3.5" />
                Download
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

        {/* Viewer */}
        <div className="flex-1 bg-slate-100 flex items-center justify-center overflow-auto p-2">
          {isScannedView ? (
            scannedIsImage ? (
              <img
                src={order.scannedReportUrl}
                alt={order.scannedReportName || 'Scanned Lab Report'}
                className="max-w-full max-h-full object-contain rounded-xl shadow"
              />
            ) : (
              <iframe
                ref={iframeRef}
                src={order.scannedReportUrl}
                title={`Scanned Lab Report ${order.orderNumber || order.id}`}
                className="w-full h-full border-0 rounded-lg bg-white"
              />
            )
          ) : loading ? (
            <div className="flex flex-col items-center gap-2 text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-sky-600" />
              <span className="text-xs font-semibold">Compiling clinical PDF report...</span>
            </div>
          ) : pdfUrl ? (
            <iframe
              ref={iframeRef}
              src={pdfUrl}
              title={`Lab Report ${order.orderNumber || order.id}`}
              className="w-full h-full border-0 rounded-lg bg-white"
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
