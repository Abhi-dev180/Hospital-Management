import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FileText,
  Plus,
  Search,
  Filter,
  Calendar,
  User,
  Stethoscope,
  Download,
  Eye,
  CheckCircle,
  Clock,
  AlertCircle,
  Loader2,
  Lock,
  Mail,
  Edit3
} from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from './AdminLayout';
import DashboardTabs from '../../components/DashboardTabs';
import API_URL from '../../config/api';

export default function AdminPrescriptions() {
  const [user, setUser] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [appointments, setAppointments] = useState([]);
  const [apptDateFilter, setApptDateFilter] = useState(() => new Date().toISOString().split('T')[0]);
  const [downloadingId, setDownloadingId] = useState(null);
  const [finalizingId, setFinalizingId] = useState(null);
  const [resendingId, setResendingId] = useState(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  const fetchPrescriptions = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const params = new URLSearchParams();
      if (statusFilter && statusFilter !== 'ALL') params.append('status', statusFilter);
      if (searchTerm) params.append('search', searchTerm);

      const res = await fetch(`${API_URL}/api/prescriptions?${params.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });

      if (res.ok) {
        const data = await res.json();
        setPrescriptions(data.prescriptions || []);
      }
    } catch (err) {
      console.warn('Error fetching prescriptions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrescriptions();
  }, [statusFilter]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;
    fetch(`${API_URL}/api/appointments`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((r) => r.json())
      .then((data) => {
        const list = Array.isArray(data) ? data : data.appointments || [];
        setAppointments(list.filter((a) => a.status !== 'Cancelled'));
      })
      .catch(() => {});
  }, []);

  const handleDownloadPdf = async (prescriptionId) => {
    const token = localStorage.getItem('token');
    if (!token) {
      toast.error('Please login again to download');
      return;
    }
    setDownloadingId(prescriptionId);
    try {
      const res = await fetch(`${API_URL}/api/prescriptions/${prescriptionId}/download`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to download prescription PDF');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Prescription-${prescriptionId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Prescription PDF downloaded');
    } catch (err) {
      toast.error(err.message || 'Could not download prescription PDF');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleFinalize = async (prescriptionId) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    setFinalizingId(prescriptionId);
    try {
      const res = await fetch(`${API_URL}/api/prescriptions/${prescriptionId}/finalize`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to finalize prescription');
      setPrescriptions((prev) =>
        prev.map((p) => (p.id === prescriptionId ? { ...p, ...data.prescription } : p))
      );
      toast.success('Prescription finalized and locked');
    } catch (err) {
      toast.error(err.message || 'Could not finalize prescription');
    } finally {
      setFinalizingId(null);
    }
  };

  const handleResendEmail = async (prescriptionId) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    setResendingId(prescriptionId);
    try {
      const res = await fetch(`${API_URL}/api/prescriptions/${prescriptionId}/resend-email`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to resend email');
      setPrescriptions((prev) =>
        prev.map((p) =>
          p.id === prescriptionId
            ? { ...p, emailStatus: data.emailStatus, emailSentAt: data.emailSentAt }
            : p
        )
      );
      toast.success(data.message || 'Prescription email sent');
    } catch (err) {
      toast.error(err.message || 'Could not resend email');
    } finally {
      setResendingId(null);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchPrescriptions();
  };

  return (
    <AdminLayout>
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
        <DashboardTabs role="admin" />

        {/* Header section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 mb-2 border border-blue-100">
              <FileText className="w-3.5 h-3.5" />
              EMR & e-Prescriptions
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Hospital Prescriptions</h1>
            <p className="text-sm text-gray-500 mt-1">
              Issue, manage, and track clinical digital prescriptions for patient appointments.
            </p>
          </div>

          <Link
            to="/admin/prescriptions/new"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm transition-all shadow-md shadow-blue-500/20"
          >
            <Plus className="w-4 h-4" />
            Issue New Prescription
          </Link>
        </div>

        {/* Booked Appointments & Consultations Quick-Select */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-gray-900">Booked Appointments & Consultations</h2>
              <p className="text-xs text-gray-500">
                Select a booked patient to issue a prescription directly without re-entering details.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={apptDateFilter}
                onChange={(e) => setApptDateFilter(e.target.value)}
                className="px-3 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {apptDateFilter && (
                <button
                  type="button"
                  onClick={() => setApptDateFilter('')}
                  className="px-2.5 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
                >
                  All Dates
                </button>
              )}
            </div>
          </div>

          {(() => {
            const filteredAppts = apptDateFilter
              ? appointments.filter((a) => a.date === apptDateFilter)
              : appointments;
            if (filteredAppts.length === 0) {
              return (
                <p className="text-xs text-gray-400 py-3 text-center bg-gray-50 rounded-xl">
                  No booked appointments found{apptDateFilter ? ` for ${apptDateFilter}` : ''}.
                </p>
              );
            }
            return (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-64 overflow-y-auto pr-1">
                {filteredAppts.map((appt) => (
                  <div
                    key={appt.id}
                    className="p-3.5 rounded-xl border border-gray-100 bg-gray-50/60 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-gray-900 truncate">
                        {appt.patientName || 'Patient'}
                      </p>
                      <p className="text-xs text-gray-500 truncate">
                        {appt.date} {appt.time ? `• ${appt.time}` : ''}
                      </p>
                      <p className="text-[11px] text-gray-400 truncate">
                        {appt.doctorName ? `Dr. ${appt.doctorName}` : appt.serviceName || 'Consultation'}
                      </p>
                    </div>
                    <Link
                      to={`/admin/prescriptions/new?appointmentId=${appt.id}&patientId=${appt.userId || ''}&patientName=${encodeURIComponent(appt.patientName || '')}&patientEmail=${encodeURIComponent(appt.email || '')}&doctorName=${encodeURIComponent(appt.doctorName || '')}`}
                      className="shrink-0 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition"
                    >
                      Write Rx
                    </Link>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>

        {/* Filter & Search Bar */}
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row items-center gap-4 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by patient name, prescription ID, or doctor..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Filter className="w-4 h-4 text-gray-400 shrink-0" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full sm:w-auto px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">All Statuses</option>
              <option value="Finalized">Finalized</option>
              <option value="Draft">Draft</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
        </form>

        {/* Prescriptions List / Empty state */}
        {loading ? (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center">
            <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-2" />
            <p className="text-sm text-gray-500 font-medium">Loading clinical prescriptions...</p>
          </div>
        ) : prescriptions.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 text-center">
            <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-blue-100 text-blue-600">
              <FileText className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">No Prescriptions Found</h3>
            <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">
              Create a digital prescription for completed or in-progress patient consultations.
            </p>
            <Link
              to="/admin/prescriptions/new"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium transition"
            >
              <Plus className="w-4 h-4" />
              Create First Prescription
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {prescriptions.map((rx) => (
              <div
                key={rx.id}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4 hover:shadow-md transition"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-gray-400">
                      {rx.id}
                    </span>
                    <h4 className="text-base font-bold text-gray-900 mt-0.5">{rx.patientName}</h4>
                    <p className="text-xs text-gray-500">
                      {rx.patientGender || 'Patient'} • {rx.patientAge ? `${rx.patientAge}` : 'Age N/A'}
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                      rx.status === 'Finalized'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    {rx.status}
                  </span>
                </div>

                <div className="pt-2 border-t border-gray-50 space-y-1.5 text-xs text-gray-600">
                  <div className="flex items-center gap-2">
                    <Stethoscope className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span className="font-medium text-gray-900">{rx.doctorName || 'Attending Physician'}</span>
                  </div>
                  {rx.diagnosis && (
                    <p className="text-gray-500 line-clamp-1">
                      <span className="font-semibold text-gray-700">Diagnosis:</span> {rx.diagnosis}
                    </p>
                  )}
                  <p className="text-gray-400 text-[11px]">
                    Created: {new Date(rx.createdAt).toLocaleDateString()}
                  </p>
                  {rx.status === 'Finalized' && (
                    <div className="flex items-center gap-1.5 pt-1">
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          rx.emailStatus === 'Sent'
                            ? 'bg-emerald-50 text-emerald-700'
                            : rx.emailStatus === 'Failed'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        <Mail className="w-3 h-3" />
                        Email: {rx.emailStatus || 'Pending'}
                      </span>
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-gray-100 flex flex-wrap items-center justify-end gap-2">
                  {rx.status !== 'Finalized' ? (
                    <>
                      <Link
                        to={`/admin/prescriptions/new?edit=${rx.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-medium transition"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit Draft
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleFinalize(rx.id)}
                        disabled={finalizingId === rx.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-medium transition"
                      >
                        {finalizingId === rx.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Lock className="w-3.5 h-3.5" />
                        )}
                        Finalize
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        to={`/admin/prescriptions/new?edit=${rx.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-medium transition"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleResendEmail(rx.id)}
                        disabled={resendingId === rx.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 disabled:opacity-60 text-indigo-700 text-xs font-medium transition"
                      >
                        {resendingId === rx.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Mail className="w-3.5 h-3.5" />
                        )}
                        Resend Email
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDownloadPdf(rx.id)}
                    disabled={downloadingId === rx.id}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-medium transition shadow-sm"
                  >
                    {downloadingId === rx.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    Download PDF
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
