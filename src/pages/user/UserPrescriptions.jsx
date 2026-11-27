import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FileText,
  Search,
  Calendar,
  User,
  Stethoscope,
  Download,
  Eye,
  Building2,
  Clock,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import DashboardTabs from '../../components/DashboardTabs';

export default function UserPrescriptions() {
  const [user, setUser] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    } else {
      navigate('/login');
    }
  }, [navigate]);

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
              placeholder="Search by doctor, hospital, or medicine..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="text-xs text-gray-500 font-medium">
            Total Prescriptions: <span className="font-bold text-gray-900">{prescriptions.length}</span>
          </div>
        </div>

        {/* Empty state / placeholder */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-10 text-center space-y-4">
          <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto border border-blue-100 text-blue-600">
            <FileText className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900">Digital Health Records Active</h3>
            <p className="text-sm text-gray-500 max-w-md mx-auto mt-1">
              Your attending physicians will publish digital prescriptions directly here following your consultations.
            </p>
          </div>
          <div className="pt-2">
            <Link
              to="/dashboard/book-appointment"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm transition shadow-md shadow-blue-500/20"
            >
              <Stethoscope className="w-4 h-4" />
              Book Doctor Consultation
            </Link>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
