import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FlaskConical,
  Search,
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Clock,
  Building2,
  Home,
  Loader2,
  Paperclip,
  RefreshCw,
  ShieldAlert
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/DashboardLayout';
import DashboardTabs from '../../components/DashboardTabs';
import LabReportPreviewModal from '../../components/lab/LabReportPreviewModal';
import LabStatusTracker from '../../components/lab/LabStatusTracker';
import API_URL from '../../config/api';

const FILTER_TABS = [
  { key: 'all', label: 'All Reports' },
  { key: 'ready', label: 'Report Ready' },
  { key: 'abnormal', label: 'Abnormal Warnings' },
  { key: 'pending', label: 'In Progress' }
];

export default function UserLabReports() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTab, setFilterTab] = useState('all');
  const [downloadingId, setDownloadingId] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const highlightedOrderId = searchParams.get('order');

  const fetchOrders = async () => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    if (!token || !userData) {
      navigate('/login');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/lab-orders/my-orders`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to load diagnostic reports');
      const list = Array.isArray(data.orders) ? data.orders : [];
      setOrders(list);

      if (highlightedOrderId) {
        const matched = list.find((o) => String(o.id) === String(highlightedOrderId));
        if (matched) setSelectedOrder(matched);
      }
    } catch (err) {
      toast.error(err.message || 'Could not load lab reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const summary = useMemo(() => {
    const total = orders.length;
    const ready = orders.filter((o) => o.status === 'Report Ready' || o.status === 'Delivered').length;
    const withAbnormal = orders.filter((o) => Number(o.abnormalCount) > 0).length;
    const totalAbnormalMetrics = orders.reduce((acc, o) => acc + (Number(o.abnormalCount) || 0), 0);
    const scannedCount = orders.filter((o) => Boolean(o.scannedReportUrl)).length;
    return { total, ready, withAbnormal, totalAbnormalMetrics, scannedCount };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return orders.filter((order) => {
      const isReady = order.status === 'Report Ready' || order.status === 'Delivered';
      const hasAbnormal = Number(order.abnormalCount) > 0;

      if (filterTab === 'ready' && !isReady) return false;
      if (filterTab === 'abnormal' && !hasAbnormal) return false;
      if (filterTab === 'pending' && isReady) return false;

      if (!q) return true;
      const paramMatch = Array.isArray(order.results)
        ? order.results.some((r) => (r.testName || '').toLowerCase().includes(q))
        : false;

      return (
        (order.orderNumber || '').toLowerCase().includes(q) ||
        (order.hospitalName || '').toLowerCase().includes(q) ||
        (order.patientName || '').toLowerCase().includes(q) ||
        (order.status || '').toLowerCase().includes(q) ||
        paramMatch
      );
    });
  }, [orders, filterTab, searchTerm]);

  const handleDownloadReport = async (order) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    setDownloadingId(order.id);
    try {
      if (order.scannedReportUrl) {
        const a = document.createElement('a');
        a.href = order.scannedReportUrl;
        a.download = order.scannedReportName || `lab_report_${order.orderNumber || order.id}`;
        a.target = '_blank';
        a.rel = 'noreferrer';
        document.body.appendChild(a);
        a.click();
        a.remove();
        toast.success('Scanned lab report downloaded');
        return;
      }

      const res = await fetch(`${API_URL}/api/lab-orders/${order.id}/report-pdf`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Could not generate report PDF');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lab_report_${order.orderNumber || order.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Verified lab report PDF downloaded');
    } catch (err) {
      toast.error(err.message || 'Failed to download report');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
        <DashboardTabs role="user" />

        {/* Header + Summary Chips */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="h-12 w-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <FlaskConical className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  Diagnostic Lab Reports
                </h1>
                <p className="text-xs sm:text-sm text-slate-500">
                  View verified test parameters, abnormal metric alerts, and download official lab reports.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={fetchOrders}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer self-start sm:self-auto"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>

          {/* Summary Chips */}
          <div className="flex flex-wrap gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-800 border border-slate-200">
              <FileText className="w-3.5 h-3.5 text-indigo-600" />
              {summary.total} Total {summary.total === 1 ? 'Order' : 'Orders'}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              {summary.ready} Verified & Ready
            </span>
            {summary.totalAbnormalMetrics > 0 ? (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-rose-50 text-rose-800 border border-rose-200">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                {summary.totalAbnormalMetrics} Abnormal {summary.totalAbnormalMetrics === 1 ? 'Metric' : 'Metrics'} Flagged
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-sky-50 text-sky-800 border border-sky-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-sky-600" />
                0 Abnormal Warnings
              </span>
            )}
            {summary.scannedCount > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
                <Paperclip className="w-3.5 h-3.5 text-indigo-600" />
                {summary.scannedCount} Scanned {summary.scannedCount === 1 ? 'Copy' : 'Copies'}
              </span>
            )}
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap gap-1.5">
              {FILTER_TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setFilterTab(t.key)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                    filterTab === t.key
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search order #, hospital, or parameter..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
          </div>
        </motion.div>

        {/* Reports Grid */}
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 animate-pulse">
                <div className="h-4 w-32 bg-slate-200 rounded" />
                <div className="h-5 w-48 bg-slate-200 rounded" />
                <div className="h-12 w-full bg-slate-100 rounded-xl" />
              </div>
            ))}
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-10 text-center space-y-3">
            <FlaskConical className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-base font-extrabold text-slate-800">
              {orders.length === 0 ? 'No lab tests ordered' : 'No diagnostic reports found'}
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {orders.length === 0
                ? 'Book a diagnostic blood, urine, or imaging test to view your lab reports here.'
                : 'No lab reports matched your current filter or search query.'}
            </p>
            <Link
              to="/dashboard/services"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition"
            >
              Browse Diagnostic Tests
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filteredOrders.map((order, idx) => {
              const results = Array.isArray(order.results) ? order.results : [];
              const abnormalItems = results.filter((r) => Boolean(r.isAbnormal));
              const normalCount = results.length - abnormalItems.length;
              const isReady = order.status === 'Report Ready' || order.status === 'Delivered';

              return (
                <motion.div
                  key={order.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  className={`bg-white rounded-2xl border shadow-xs p-5 space-y-4 transition-all hover:shadow-md ${
                    abnormalItems.length > 0
                      ? 'border-rose-200'
                      : isReady
                      ? 'border-emerald-200/80'
                      : 'border-slate-200'
                  }`}
                >
                  {/* Top Row */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-extrabold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full">
                          {order.orderNumber || `#${order.id}`}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            isReady
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {order.status || 'Order Placed'}
                        </span>
                        {order.scannedReportUrl && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800">
                            <Paperclip className="w-3 h-3" /> Scanned Report
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-extrabold text-slate-900 mt-1.5">
                        {order.hospitalName || 'MediPark Diagnostics'}
                      </h3>
                    </div>

                    <div className="text-right text-[11px] text-slate-500 shrink-0">
                      <div className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {order.scheduledDate || '—'}
                      </div>
                      {order.scheduledTime && <div className="font-semibold">@ {order.scheduledTime}</div>}
                    </div>
                  </div>

                  {/* Metadata & Summary Chips */}
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
                      {order.collectionType === 'Home Collection' ? (
                        <Home className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Building2 className="w-3 h-3 text-blue-600" />
                      )}
                      {order.collectionType || 'Hospital Visit'}
                    </span>

                    {results.length > 0 && (
                      <>
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
                          {results.length} {results.length === 1 ? 'Parameter' : 'Parameters'}
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold">
                          {normalCount} Normal
                        </span>
                        {abnormalItems.length > 0 && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-100 text-rose-800 font-extrabold">
                            <AlertTriangle className="w-3 h-3" />
                            {abnormalItems.length} Abnormal
                          </span>
                        )}
                      </>
                    )}
                  </div>

                  {/* Abnormal Value Warning Callout */}
                  {abnormalItems.length > 0 && (
                    <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-extrabold text-rose-800">
                        <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                        <span>Abnormal Value Warning ({abnormalItems.length} out-of-range)</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {abnormalItems.map((item) => (
                          <span
                            key={item.id || item.testName}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-rose-200 text-[11px] font-bold text-rose-800"
                          >
                            {item.testName}: {item.observedValue} {item.units || ''}
                            {(item.refMin !== null || item.refMax !== null) && (
                              <span className="text-[10px] font-normal text-rose-500">
                                (Ref {item.refMin ?? '—'}–{item.refMax ?? '—'})
                              </span>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Stepper */}
                  <div className="pt-1">
                    <LabStatusTracker status={order.status || 'Order Placed'} />
                  </div>

                  {/* Actions */}
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(order)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Preview Report
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadReport(order)}
                      disabled={downloadingId === order.id}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold shadow-xs transition cursor-pointer"
                    >
                      {downloadingId === order.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                      {downloadingId === order.id ? 'Preparing...' : 'Download Report'}
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {selectedOrder && (
        <LabReportPreviewModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
        />
      )}
    </DashboardLayout>
  );
}
