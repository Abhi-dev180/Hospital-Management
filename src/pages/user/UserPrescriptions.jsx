import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  Search,
  Calendar,
  Stethoscope,
  Building2,
  Pill,
  Eye,
  Download,
  Loader2,
  ClipboardList
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/DashboardLayout';
import DashboardTabs from '../../components/DashboardTabs';
import API_URL from '../../config/api';

export default function UserPrescriptions() {
  const [user, setUser] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [previewLoadingId, setPreviewLoadingId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const userData = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    if (!userData || !token) {
      navigate('/login');
      return;
    }

    const parsedUser = JSON.parse(userData);
    setUser(parsedUser);

    const fetchPrescriptions = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${API_URL}/api/prescriptions/patient/${parsedUser.id}`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || 'Failed to load prescriptions');
        }
        setPrescriptions(Array.isArray(data.prescriptions) ? data.prescriptions : []);
      } catch (err) {
        console.error('Error fetching prescriptions:', err);
        toast.error(err.message || 'Could not load prescriptions');
      } finally {
        setLoading(false);
      }
    };

    fetchPrescriptions();
  }, [navigate]);

  const filteredPrescriptions = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return prescriptions;
    return prescriptions.filter((rx) => {
      const medsMatch = Array.isArray(rx.items)
        ? rx.items.some((item) => item.medicineName?.toLowerCase().includes(q))
        : false;
      return (
        rx.doctorName?.toLowerCase().includes(q) ||
        rx.hospitalName?.toLowerCase().includes(q) ||
        rx.department?.toLowerCase().includes(q) ||
        rx.diagnosis?.toLowerCase().includes(q) ||
        rx.id?.toLowerCase().includes(q) ||
        medsMatch
      );
    });
  }, [prescriptions, searchTerm]);

  const handleViewPdf = async (prescriptionId) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    setPreviewLoadingId(prescriptionId);
    try {
      const res = await fetch(`${API_URL}/api/prescriptions/${prescriptionId}/pdf`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to load prescription PDF');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      toast.error(err.message || 'Could not open prescription PDF');
    } finally {
      setPreviewLoadingId(null);
    }
  };

  const handleDownloadPdf = async (prescriptionId) => {
    const token = localStorage.getItem('token');
    if (!token) return;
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

  return (
    <DashboardLayout
      title="My e-Prescriptions"
      subtitle="View, track, and download official clinical prescriptions issued by your doctors."
      user={user}
    >
      <DashboardTabs role="user" />

      <div className="max-w-5xl mx-auto space-y-6">
        {/* Search & Filter Header */}
        <div className="bg-white p-4 sm:p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-96">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by doctor, department, diagnosis, or medicine..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="text-xs text-gray-500 font-medium">
            Total Prescriptions:{' '}
            <span className="font-bold text-gray-900">{filteredPrescriptions.length}</span>
          </div>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-12 flex flex-col items-center justify-center gap-3 text-gray-500">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            <p className="text-sm font-medium">Loading your prescription history...</p>
          </div>
        ) : filteredPrescriptions.length === 0 ? (
          /* Empty State */
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-10 text-center space-y-4">
            <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto border border-blue-100 text-blue-600">
              <FileText className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">
                {searchTerm ? 'No Matching Prescriptions' : 'Digital Health Records Active'}
              </h3>
              <p className="text-sm text-gray-500 max-w-md mx-auto mt-1">
                {searchTerm
                  ? 'Try adjusting your search terms for doctor, diagnosis, or medicine.'
                  : 'Your attending physicians will publish digital prescriptions directly here following your consultations.'}
              </p>
            </div>
            {!searchTerm && (
              <div className="pt-2">
                <Link
                  to="/dashboard/book-appointment"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm transition shadow-md shadow-blue-500/20"
                >
                  <Stethoscope className="w-4 h-4" />
                  Book Doctor Consultation
                </Link>
              </div>
            )}
          </div>
        ) : (
          /* Prescription Cards List */
          <div className="grid grid-cols-1 gap-4">
            {filteredPrescriptions.map((rx) => {
              const formattedDate = rx.createdAt
                ? new Date(rx.createdAt).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric'
                  })
                : 'N/A';

              return (
                <div
                  key={rx.id}
                  className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sm:p-6 hover:shadow-md transition"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold">
                          <Calendar className="w-3.5 h-3.5" />
                          {formattedDate}
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold uppercase">
                          {rx.status || 'ACTIVE'}
                        </span>
                        {rx.department && (
                          <span className="px-2.5 py-1 rounded-lg bg-gray-100 text-gray-700 text-xs font-medium">
                            {rx.department}
                          </span>
                        )}
                      </div>

                      <h3 className="text-base sm:text-lg font-bold text-gray-900 flex items-center gap-2">
                        <Stethoscope className="w-4 h-4 text-blue-600 shrink-0" />
                        Dr. {rx.doctorName || 'Attending Physician'}
                      </h3>

                      {rx.hospitalName && (
                        <p className="text-xs sm:text-sm text-gray-500 flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                          {rx.hospitalName}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleViewPdf(rx.id)}
                        disabled={previewLoadingId === rx.id}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 disabled:opacity-60 text-gray-800 text-xs sm:text-sm font-medium transition"
                      >
                        {previewLoadingId === rx.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                        View PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadPdf(rx.id)}
                        disabled={downloadingId === rx.id}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs sm:text-sm font-medium transition shadow-sm"
                      >
                        {downloadingId === rx.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Download className="w-4 h-4" />
                        )}
                        Download PDF
                      </button>
                    </div>
                  </div>

                  {/* Diagnosis */}
                  <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                        <ClipboardList className="w-3.5 h-3.5" />
                        Diagnosis
                      </p>
                      <p className="text-sm font-medium text-gray-800 mt-1">
                        {rx.diagnosis || 'General Consultation'}
                      </p>
                    </div>

                    {/* Medications Summary */}
                    <div>
                      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Pill className="w-3.5 h-3.5" />
                        Medications ({Array.isArray(rx.items) ? rx.items.length : 0})
                      </p>
                      {Array.isArray(rx.items) && rx.items.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                          {rx.items.map((item, idx) => (
                            <span
                              key={item.id || idx}
                              className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-gray-100 text-gray-700 text-xs font-medium"
                            >
                              {item.medicineName}
                              {item.dosage ? ` (${item.dosage})` : ''}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-gray-500 mt-1">No medications listed</p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
