import { useEffect, useState, useCallback } from 'react';
import { FlaskConical, Search, RefreshCw, Home, Building2, Clock, ClipboardEdit, FileText, UploadCloud, Paperclip } from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from '../admin/AdminLayout';
import DashboardTabs from '../../components/DashboardTabs';
import API_URL from '../../config/api';
import { useWebSocket } from '../../hooks/useWebSocket';
import LabStatusTracker from '../../components/lab/LabStatusTracker';
import AdminLabResultEntry from '../../components/lab/AdminLabResultEntry';
import LabReportPreviewModal from '../../components/lab/LabReportPreviewModal';
import { ListSkeleton } from '../../components/Loader';

const STATUS_OPTIONS = ['ALL', 'Order Placed', 'Sample Collected', 'In Analysis', 'Report Ready', 'Delivered'];

export default function AdminLabOrders() {
  const currentUserRole = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}')?.role || 'admin';
    } catch {
      return 'admin';
    }
  })();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [updatingId, setUpdatingId] = useState(null);
  const [selectedOrderForResults, setSelectedOrderForResults] = useState(null);
  const [resultEntryTab, setResultEntryTab] = useState('digital');
  const [selectedOrderForReport, setSelectedOrderForReport] = useState(null);

  const handleAdvanceStatus = async (orderId, nextStatus) => {
    setUpdatingId(orderId);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/api/lab-orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ status: nextStatus })
      });
      const data = await res.json();
      if (res.ok) {
        setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o)));
        toast.success(`Order updated to "${nextStatus}"`);
      } else {
        toast.error(data.message || 'Failed to update status');
      }
    } catch {
      toast.error('Network error updating status');
    } finally {
      setUpdatingId(null);
    }
  };

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const params = new URLSearchParams();
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());

      const res = await fetch(`${API_URL}/api/lab-orders/admin?${params.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const data = await res.json();
      if (res.ok) {
        setOrders(Array.isArray(data.orders) ? data.orders : []);
      } else {
        toast.error(data.message || 'Failed to load lab orders');
      }
    } catch {
      toast.error('Network error loading lab orders');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useWebSocket('lab_order_created', () => {
    fetchOrders();
  });

  useWebSocket('appointment_created', (newAppt) => {
    if (newAppt && (newAppt.appointmentType === 'Lab Test' || newAppt.serviceName)) {
      fetchOrders();
    }
  });

  return (
    <AdminLayout>
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
        <DashboardTabs role={currentUserRole === 'superadmin' ? 'superadmin' : 'admin'} />

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <FlaskConical className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold text-slate-900">Lab Orders Workbench</h1>
                <p className="text-xs text-slate-500">
                  View and manage incoming diagnostic sample requests across hospital visits and home collections.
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

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by order #, patient name, phone, or hospital..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 bg-white"
            >
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st === 'ALL' ? 'All Statuses' : st}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <ListSkeleton rows={4} />
          ) : orders.length === 0 ? (
            <div className="py-12 px-4 text-center border border-dashed border-slate-200 rounded-2xl">
              <FlaskConical className="w-9 h-9 text-slate-300 mx-auto mb-2.5" />
              <p className="text-sm font-bold text-slate-800">
                {search.trim() || statusFilter !== 'ALL' ? 'No matching lab orders' : 'No lab tests ordered'}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {search.trim() || statusFilter !== 'ALL'
                  ? 'Try clearing your search filter or selecting another status.'
                  : 'Incoming diagnostic bookings will appear here once patients place orders.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="p-4 sm:p-5 rounded-2xl border border-slate-200/90 bg-white hover:border-indigo-200 hover:shadow-md/40 transition space-y-4"
                >
                  {/* Top Row: Order info + Patient + Schedule + Amount + Action buttons all visible without horizontal scroll */}
                  <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                    <div className="flex flex-wrap items-start gap-x-6 gap-y-2 min-w-0 flex-1">
                      <div className="min-w-[140px]">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-extrabold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-full">
                            {order.orderNumber || `#${order.id}`}
                          </span>
                          {order.hospitalName && (
                            <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full truncate max-w-[190px]">
                              {order.hospitalName}
                            </span>
                          )}
                        </div>
                        {order.serviceName && (
                          <div className="text-xs font-semibold text-slate-700 mt-1.5 line-clamp-1" title={order.serviceName}>
                            {order.serviceName}
                          </div>
                        )}
                      </div>

                      <div className="min-w-[150px]">
                        <div className="font-bold text-slate-900 text-sm">{order.patientName}</div>
                        <div className="text-xs text-slate-500">{order.patientPhone || order.patientEmail || '—'}</div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                          {order.collectionType === 'Home Collection' ? (
                            <Home className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Building2 className="w-3.5 h-3.5 text-blue-600" />
                          )}
                          {order.collectionType || 'Hospital Visit'}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {order.scheduledDate || '—'} {order.scheduledTime ? `@ ${order.scheduledTime}` : ''}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-extrabold text-slate-900">
                          ₹{order.totalAmount || 0}
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                              String(order.paymentStatus).toLowerCase() === 'paid'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {order.paymentStatus || 'Pending'}
                          </span>
                        </span>
                      </div>
                    </div>

                    {/* Direct Action Buttons — always visible without swiping */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 shrink-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setResultEntryTab('digital');
                            setSelectedOrderForResults(order);
                          }}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition cursor-pointer"
                        >
                          <ClipboardEdit className="w-3.5 h-3.5" />
                          {Array.isArray(order.results) && order.results.length > 0
                            ? `Edit Results (${order.results.length})`
                            : 'Enter Results'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setResultEntryTab('upload');
                            setSelectedOrderForResults(order);
                          }}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold transition cursor-pointer"
                        >
                          <UploadCloud className="w-3.5 h-3.5" />
                          Upload Scan
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedOrderForReport(order)}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-bold transition cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          View Report
                        </button>
                      </div>
                      {order.scannedReportUrl && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100 w-fit">
                          <Paperclip className="w-3 h-3" />
                          {order.scannedReportName || 'Scan Attached'}
                        </span>
                      )}
                    </div>
                  </div>

                  {order.homeAddress && (
                    <div className="text-xs text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200/70">
                      <span className="font-semibold text-slate-700">Collection Address:</span> {order.homeAddress}
                    </div>
                  )}

                  {Array.isArray(order.results) && order.results.length > 0 && (
                    <div className="bg-emerald-50/50 border border-emerald-200/70 rounded-xl px-3.5 py-2.5 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                        <span>Saved Test Parameters ({order.results.length})</span>
                        {order.abnormalCount > 0 && (
                          <span className="text-rose-700 font-extrabold">
                            {order.abnormalCount} Abnormal Flagged
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {order.results.map((r, idx) => (
                          <div
                            key={r.id || idx}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs ${
                              r.isAbnormal
                                ? 'bg-rose-50 border-rose-300 text-rose-900'
                                : 'bg-white border-emerald-200 text-slate-800'
                            }`}
                          >
                            <span className="font-semibold">{r.testName}:</span>
                            <span className="font-extrabold">
                              {r.observedValue}
                              {r.units ? ` ${r.units}` : ''}
                            </span>
                            {(r.refMin !== null && r.refMin !== undefined) || (r.refMax !== null && r.refMax !== undefined) ? (
                              <span className="text-[10px] text-slate-500">
                                (Ref {r.refMin ?? '—'}–{r.refMax ?? '—'})
                              </span>
                            ) : null}
                            <span
                              className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-full ${
                                r.isAbnormal ? 'bg-rose-600 text-white' : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {r.isAbnormal ? 'ABNORMAL' : 'NORMAL'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Full-width 5-Stage Progress Tracker & Advance Button */}
                  <div className="bg-slate-50/80 rounded-xl px-3 sm:px-4 py-3 border border-slate-200/70">
                    <LabStatusTracker
                      status={order.status || 'Order Placed'}
                      updating={updatingId === order.id}
                      onAdvanceStatus={(nextStage) => handleAdvanceStatus(order.id, nextStage)}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {selectedOrderForResults && (
        <AdminLabResultEntry
          order={selectedOrderForResults}
          initialTab={resultEntryTab}
          onClose={() => setSelectedOrderForResults(null)}
          onSaved={() => fetchOrders()}
        />
      )}

      {selectedOrderForReport && (
        <LabReportPreviewModal
          order={selectedOrderForReport}
          onClose={() => setSelectedOrderForReport(null)}
        />
      )}
    </AdminLayout>
  );
}
