import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FlaskConical, Home, Building2, Clock, FileText, ArrowRight } from 'lucide-react';
import API_URL from '../../config/api';
import LabStatusTracker from './LabStatusTracker';
import LabReportPreviewModal from './LabReportPreviewModal';

export default function UserLabOrdersList() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedReportOrder, setSelectedReportOrder] = useState(null);

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem('token');
    fetch(`${API_URL}/api/lab-orders/my-orders`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setOrders(Array.isArray(data.orders) ? data.orders : []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 text-xs text-slate-500">
        Loading your diagnostic lab orders...
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <FlaskConical className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">My Diagnostic Lab Orders</h3>
            <p className="text-[11px] text-slate-500">Track sample collection and report status</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/dashboard/lab-reports"
            className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-3 py-1 rounded-full transition"
          >
            All Reports <ArrowRight className="w-3 h-3" />
          </Link>
          <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full">
            {orders.length} {orders.length === 1 ? 'Order' : 'Orders'}
          </span>
        </div>
      </div>

      {orders.length === 0 ? (
        <p className="text-xs text-slate-500 py-3 text-center border border-dashed border-slate-200 rounded-xl">
          No diagnostic lab orders placed yet.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {orders.slice(0, 6).map((order) => (
            <div key={order.id} className="p-3.5 rounded-xl border border-slate-200/90 bg-slate-50/50 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-indigo-700">
                  {order.orderNumber || `#${order.id}`}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                  {order.status || 'Order Placed'}
                </span>
              </div>
              <div className="text-xs font-bold text-slate-800 truncate">
                {order.hospitalName || 'Diagnostic Centre'}
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  {order.collectionType === 'Home Collection' ? (
                    <Home className="w-3 h-3 text-emerald-600" />
                  ) : (
                    <Building2 className="w-3 h-3 text-blue-600" />
                  )}
                  {order.collectionType || 'Hospital Visit'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {order.scheduledDate || '—'} {order.scheduledTime || ''}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200/70">
                <LabStatusTracker status={order.status || 'Order Placed'} />
              </div>
              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedReportOrder(order)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-[11px] font-bold transition cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  View Report PDF
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedReportOrder && (
        <LabReportPreviewModal
          order={selectedReportOrder}
          onClose={() => setSelectedReportOrder(null)}
        />
      )}
    </div>
  );
}
