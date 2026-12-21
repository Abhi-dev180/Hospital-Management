import { useEffect, useState, useCallback } from 'react';
import { FlaskConical, Search, RefreshCw, Home, Building2, Clock, ClipboardEdit, FileText, UploadCloud, Paperclip } from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from '../admin/AdminLayout';
import DashboardTabs from '../../components/DashboardTabs';
import API_URL from '../../config/api';
import LabStatusTracker from '../../components/lab/LabStatusTracker';
import AdminLabResultEntry from '../../components/lab/AdminLabResultEntry';
import LabReportPreviewModal from '../../components/lab/LabReportPreviewModal';

const STATUS_OPTIONS = ['ALL', 'Order Placed', 'Sample Collected', 'In Analysis', 'Report Ready', 'Delivered'];

export default function AdminLabOrders() {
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

  return (
    <AdminLayout>
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
        <DashboardTabs role="admin" />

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
            <div className="py-12 text-center text-sm text-slate-500">Loading lab orders...</div>
          ) : orders.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-slate-200 rounded-2xl">
              <FlaskConical className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700">No lab orders found</p>
              <p className="text-xs text-slate-400 mt-1">Incoming diagnostic bookings will appear here.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-3">Order #</th>
                    <th className="py-3 px-3">Patient</th>
                    <th className="py-3 px-3">Collection</th>
                    <th className="py-3 px-3">Schedule</th>
                    <th className="py-3 px-3">Amount / Payment</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {orders.map((order) => (
                    <tr key={order.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-3 font-extrabold text-indigo-700 whitespace-nowrap">
                        {order.orderNumber || `#${order.id}`}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">{order.patientName}</div>
                        <div className="text-xs text-slate-500">{order.patientPhone || order.patientEmail || '—'}</div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700">
                          {order.collectionType === 'Home Collection' ? (
                            <Home className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Building2 className="w-3.5 h-3.5 text-blue-600" />
                          )}
                          {order.collectionType || 'Hospital Visit'}
                        </span>
                        {order.homeAddress && (
                          <div className="text-[11px] text-slate-400 max-w-[220px] truncate" title={order.homeAddress}>
                            {order.homeAddress}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {order.scheduledDate || '—'} {order.scheduledTime ? `@ ${order.scheduledTime}` : ''}
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-bold text-slate-900">₹{order.totalAmount || 0}</div>
                        <div className="text-[11px] text-emerald-600 font-semibold">{order.paymentStatus || 'Pending'}</div>
                      </td>
                      <td className="py-3 px-3 min-w-[320px]">
                        <LabStatusTracker
                          status={order.status || 'Order Placed'}
                          updating={updatingId === order.id}
                          onAdvanceStatus={(nextStage) => handleAdvanceStatus(order.id, nextStage)}
                        />
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setResultEntryTab('digital');
                                setSelectedOrderForResults(order);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition cursor-pointer"
                            >
                              <ClipboardEdit className="w-3.5 h-3.5" />
                              Enter Results
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setResultEntryTab('upload');
                                setSelectedOrderForResults(order);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold transition cursor-pointer"
                            >
                              <UploadCloud className="w-3.5 h-3.5" />
                              Upload Scan
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedOrderForReport(order)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-bold transition cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              View Report
                            </button>
                          </div>
                          {order.scannedReportUrl && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                              <Paperclip className="w-3 h-3" />
                              Scan Attached: {order.scannedReportName || 'Report File'}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
