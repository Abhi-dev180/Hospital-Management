import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Printer,
  Download,
  FileText,
  Loader2,
  CheckCircle,
  AlertCircle,
  ExternalLink,
  Building2,
  Stethoscope,
  Maximize2
} from 'lucide-react';
import toast from 'react-hot-toast';
import API_URL from '../../config/api';

export default function PrescriptionPreviewModal({ isOpen, onClose, prescriptionData, onConfirmFinalize }) {
  const [pdfBlobUrl, setPdfBlobUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isOpen || !prescriptionData) {
      if (pdfBlobUrl) {
        URL.revokeObjectURL(pdfBlobUrl);
        setPdfBlobUrl(null);
      }
      return;
    }

    let isMounted = true;

    const generatePreview = async () => {
      setLoading(true);
      setError(null);
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_URL}/api/prescriptions/preview-pdf`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {})
          },
          body: JSON.stringify(prescriptionData)
        });

        if (!res.ok) {
          throw new Error('Failed to generate prescription PDF stream');
        }

        const blob = await res.blob();
        if (isMounted) {
          const url = URL.createObjectURL(blob);
          setPdfBlobUrl(url);
        }
      } catch (err) {
        if (isMounted) {
          console.error('Prescription preview error:', err);
          setError(err.message || 'Could not render prescription preview.');
          toast.error('Could not load PDF preview.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    generatePreview();

    return () => {
      isMounted = false;
      if (pdfBlobUrl) {
        URL.revokeObjectURL(pdfBlobUrl);
      }
    };
  }, [isOpen, prescriptionData]);

  if (!isOpen) return null;

  const handlePrint = () => {
    if (!pdfBlobUrl) return;
    const printWindow = window.open(pdfBlobUrl);
    if (printWindow) {
      printWindow.focus();
      printWindow.print();
    } else {
      toast.error('Pop-up blocked. Please allow pop-ups to print the prescription.');
    }
  };

  const handleDownload = () => {
    if (!pdfBlobUrl) return;
    const link = document.createElement('a');
    link.href = pdfBlobUrl;
    link.download = `Prescription-${prescriptionData?.patientName?.replace(/\s+/g, '_') || 'Draft'}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Prescription PDF downloaded');
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 15 }}
          transition={{ duration: 0.2 }}
          className="bg-white rounded-3xl shadow-2xl border border-gray-200 w-full max-w-4xl h-[90vh] flex flex-col overflow-hidden"
        >
          {/* Modal Header */}
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between bg-slate-50/70">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-100 flex items-center justify-center text-blue-700">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 text-sm sm:text-base flex items-center gap-2">
                  Prescription Preview
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                    Live PDF
                  </span>
                </h3>
                <p className="text-xs text-gray-500">
                  Patient: <span className="font-semibold text-gray-700">{prescriptionData?.patientName || 'N/A'}</span>
                  {prescriptionData?.diagnosis && (
                    <span className="hidden sm:inline"> • Diagnosis: {prescriptionData.diagnosis}</span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrint}
                disabled={!pdfBlobUrl}
                title="Print prescription"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-semibold transition disabled:opacity-40 cursor-pointer shadow-2xs"
              >
                <Printer className="w-3.5 h-3.5 text-gray-600" />
                <span className="hidden sm:inline">Print</span>
              </button>

              <button
                type="button"
                onClick={handleDownload}
                disabled={!pdfBlobUrl}
                title="Download prescription PDF"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-blue-200 bg-blue-50/80 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition disabled:opacity-40 cursor-pointer shadow-2xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Download</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition cursor-pointer ml-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Modal Body / PDF Viewer Frame */}
          <div className="flex-1 bg-slate-100 relative overflow-hidden flex items-center justify-center">
            {loading && (
              <div className="flex flex-col items-center justify-center gap-3 p-8">
                <Loader2 className="w-9 h-9 text-blue-600 animate-spin" />
                <p className="text-sm font-semibold text-gray-700">Compiling official clinical prescription PDF...</p>
                <p className="text-xs text-gray-400">Rendering header, vitals, Rx tables, and doctor signature stamp</p>
              </div>
            )}

            {!loading && error && (
              <div className="text-center p-8 max-w-md bg-white rounded-2xl shadow-sm border border-red-100 space-y-3">
                <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
                <h4 className="font-bold text-gray-900 text-base">Preview Generation Failed</h4>
                <p className="text-xs text-gray-500">{error}</p>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-xl text-xs font-semibold text-gray-700 transition"
                >
                  Return to Form
                </button>
              </div>
            )}

            {!loading && pdfBlobUrl && (
              <iframe
                src={`${pdfBlobUrl}#toolbar=0&navpanes=0`}
                title="Prescription PDF Document"
                className="w-full h-full border-0"
              />
            )}
          </div>

          {/* Modal Footer Actions */}
          <div className="px-5 py-3.5 bg-white border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-gray-500 text-center sm:text-left">
              Review all medications and dosages carefully before finalizing the prescription.
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 font-medium text-xs transition cursor-pointer"
              >
                Back to Edit
              </button>

              {onConfirmFinalize && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onConfirmFinalize();
                  }}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-md shadow-blue-500/25 transition cursor-pointer"
                >
                  <CheckCircle className="w-3.5 h-3.5" />
                  Confirm & Issue Prescription
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
