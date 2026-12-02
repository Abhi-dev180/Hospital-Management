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
  Loader2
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
  const [downloadingId, setDownloadingId] = useState(null);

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
                </div>

                <div className="pt-2 border-t border-gray-100 flex items-center justify-end">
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
