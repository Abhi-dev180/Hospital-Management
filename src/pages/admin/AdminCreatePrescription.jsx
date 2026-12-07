import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  FileText,
  User,
  Activity,
  Plus,
  Trash2,
  Save,
  CheckCircle,
  ArrowLeft,
  Loader2,
  Eye
} from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from './AdminLayout';
import DashboardTabs from '../../components/DashboardTabs';
import PrescriptionMedicineTable from '../../components/prescriptions/PrescriptionMedicineTable';
import PrescriptionPreviewModal from '../../components/prescriptions/PrescriptionPreviewModal';
import API_URL from '../../config/api';

export default function AdminCreatePrescription() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const [isLocked, setIsLocked] = useState(false);
  const appointmentId = searchParams.get('appointmentId') || '';
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadingAppointment, setLoadingAppointment] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  const [formData, setFormData] = useState({
    appointmentId,
    patientId: '',
    patientName: '',
    patientAge: '',
    patientGender: 'Male',
    patientPhone: '',
    department: 'General Medicine',
    doctorName: '',
    diagnosis: '',
    symptoms: '',
    notes: '',
    vitals: {
      bp: '',
      pulse: '',
      spo2: '',
      temp: '',
      weight: ''
    }
  });

  const [medicines, setMedicines] = useState([
    { medicineName: '', dosage: '', frequency: '1-0-1', timing: 'After Food', duration: '5 days', instructions: '' }
  ]);

  // If appointmentId is passed, prefill patient details
  useEffect(() => {
    if (!appointmentId) return;
    const fetchAppt = async () => {
      setLoadingAppointment(true);
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_URL}/api/appointments/${appointmentId}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        if (res.ok) {
          const data = await res.json();
          const appt = data.appointment || data;
          setFormData((prev) => ({
            ...prev,
            patientId: appt.userId || '',
            patientName: appt.patientName || '',
            patientPhone: appt.patientPhone || '',
            symptoms: appt.reason || '',
            department: appt.department || 'General Medicine'
          }));
        }
      } catch (err) {
        console.warn('Could not prefill appointment:', err);
      } finally {
        setLoadingAppointment(false);
      }
    };
    fetchAppt();
  }, [appointmentId]);

  const handleVitalChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      vitals: { ...prev.vitals, [field]: value }
    }));
  };

  const handleAddMedicine = () => {
    setMedicines((prev) => [
      ...prev,
      { medicineName: '', dosage: '', frequency: '1-0-1', timing: 'After Food', duration: '5 days', instructions: '' }
    ]);
  };

  const handleRemoveMedicine = (index) => {
    setMedicines((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleMedicineChange = (index, field, value) => {
    setMedicines((prev) => {
      const copy = [...prev];
      copy[index][field] = value;
      return copy;
    });
  };

  useEffect(() => {
    if (editId) return;
    const apptId = searchParams.get('appointmentId');
    const pId = searchParams.get('patientId');
    const pName = searchParams.get('patientName');
    const pEmail = searchParams.get('patientEmail');
    const dName = searchParams.get('doctorName');
    if (apptId || pId || pName || pEmail || dName) {
      setFormData((prev) => ({
        ...prev,
        ...(apptId ? { appointmentId: apptId } : {}),
        ...(pId ? { patientId: pId } : {}),
        ...(pName ? { patientName: pName } : {}),
        ...(pEmail ? { patientEmail: pEmail } : {}),
        ...(dName ? { doctorName: dName } : {})
      }));
    }
  }, [editId, searchParams]);

  useEffect(() => {
    if (!editId) return;
    const token = localStorage.getItem('token');
    fetch(`${API_URL}/api/prescriptions/${editId}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    })
      .then((r) => r.json())
      .then((data) => {
        const rx = data.prescription || data;
        if (rx && rx.id) {
          setFormData((prev) => ({
            ...prev,
            patientId: rx.patientId || '',
            patientName: rx.patientName || '',
            patientAge: rx.patientAge || '',
            patientGender: rx.patientGender || 'Male',
            doctorName: rx.doctorName || prev.doctorName,
            diagnosis: rx.diagnosis || '',
            clinicalNotes: rx.clinicalNotes || rx.notes || ''
          }));
          if (Array.isArray(data.items) && data.items.length > 0) {
            setMedicines(data.items);
          } else if (Array.isArray(rx.items) && rx.items.length > 0) {
            setMedicines(rx.items);
          }
        }
      })
      .catch(() => {});
  }, [editId]);

  const handleSubmit = async (e, saveStatus = 'Draft') => {
    e.preventDefault();
    if (!formData.patientName || !formData.patientName.trim()) {
      toast.error('Patient Name is required');
      return;
    }

    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      const payload = {
        ...formData,
        status: saveStatus,
        items: medicines
      };

      const url = editId
        ? `${API_URL}/api/prescriptions/${editId}`
        : `${API_URL}/api/prescriptions`;
      const res = await fetch(url, {
        method: editId ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Failed to save prescription');
      }

      if (editId && saveStatus === 'Finalized') {
        await fetch(`${API_URL}/api/prescriptions/${editId}/finalize`, {
          method: 'PATCH',
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
      }

      toast.success(
        saveStatus === 'Finalized'
          ? 'Prescription finalized and recorded'
          : 'Prescription draft saved successfully'
      );
      navigate('/admin/prescriptions');
    } catch (error) {
      toast.error(error.message || 'Network error saving prescription');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AdminLayout>
      <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-6">
        <DashboardTabs role="admin" />

        <div className="flex items-center justify-between">
          <Link
            to="/admin/prescriptions"
            className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 transition font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Prescriptions
          </Link>
          <div className="flex items-center gap-2">
            {loadingAppointment && (
              <span className="text-xs text-blue-600 inline-flex items-center gap-1 font-medium">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Loading appointment...
              </span>
            )}
            <span className="text-xs font-semibold px-3 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-full">
              Clinical Prescription Form
            </span>
          </div>
        </div>

        <form onSubmit={(e) => handleSubmit(e, 'Draft')} className="space-y-6">
          {/* Patient Summary Card */}
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <User className="w-5 h-5 text-blue-600" />
              Patient Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Patient Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. John Doe"
                  value={formData.patientName}
                  onChange={(e) => setFormData({ ...formData, patientName: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Age</label>
                <input
                  type="text"
                  placeholder="e.g. 35 yrs"
                  value={formData.patientAge}
                  onChange={(e) => setFormData({ ...formData, patientAge: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Gender</label>
                <select
                  value={formData.patientGender}
                  onChange={(e) => setFormData({ ...formData, patientGender: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Phone Number</label>
                <input
                  type="tel"
                  placeholder="10-digit number"
                  value={formData.patientPhone}
                  onChange={(e) => setFormData({ ...formData, patientPhone: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Vitals Card */}
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Activity className="w-5 h-5 text-red-500" />
              Patient Vitals
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">BP (mmHg)</label>
                <input
                  type="text"
                  placeholder="120/80"
                  value={formData.vitals.bp}
                  onChange={(e) => handleVitalChange('bp', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Pulse (bpm)</label>
                <input
                  type="text"
                  placeholder="72"
                  value={formData.vitals.pulse}
                  onChange={(e) => handleVitalChange('pulse', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">SpO2 (%)</label>
                <input
                  type="text"
                  placeholder="98"
                  value={formData.vitals.spo2}
                  onChange={(e) => handleVitalChange('spo2', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Temp (°F)</label>
                <input
                  type="text"
                  placeholder="98.6"
                  value={formData.vitals.temp}
                  onChange={(e) => handleVitalChange('temp', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Weight (kg)</label>
                <input
                  type="text"
                  placeholder="68"
                  value={formData.vitals.weight}
                  onChange={(e) => handleVitalChange('weight', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Clinical Findings & Diagnosis */}
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <FileText className="w-5 h-5 text-indigo-600" />
              Clinical Diagnosis & Symptoms
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Chief Complaints / Symptoms</label>
                <textarea
                  rows="3"
                  placeholder="e.g. Mild fever, dry cough, sore throat for 3 days"
                  value={formData.symptoms}
                  onChange={(e) => setFormData({ ...formData, symptoms: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Primary Clinical Diagnosis</label>
                <textarea
                  rows="3"
                  placeholder="e.g. Acute Upper Respiratory Tract Infection (URTI)"
                  value={formData.diagnosis}
                  onChange={(e) => setFormData({ ...formData, diagnosis: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Doctor Advice / Clinical Notes</label>
              <textarea
                rows="2"
                placeholder="e.g. Drink plenty of warm water, review after 5 days if fever persists"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Dynamic Medicines & Prescription Table (Day 3 Component) */}
          <PrescriptionMedicineTable
            medicines={medicines}
            onChange={handleMedicineChange}
            onAdd={handleAddMedicine}
            onRemove={handleRemoveMedicine}
          />

          {/* Form Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                if (!formData.patientName || !formData.patientName.trim()) {
                  toast.error('Please enter patient name to preview prescription');
                  return;
                }
                setShowPreviewModal(true);
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-blue-200 bg-blue-50/70 hover:bg-blue-100/80 text-blue-700 font-semibold text-sm transition cursor-pointer shadow-2xs"
            >
              <Eye className="w-4 h-4" />
              Preview Prescription (PDF)
            </button>

            <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => navigate('/admin/prescriptions')}
                className="px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={(e) => handleSubmit(e, 'Draft')}
                className="inline-flex items-center gap-2 px-4.5 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium text-sm transition cursor-pointer"
              >
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save Draft
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={(e) => handleSubmit(e, 'Finalized')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm transition shadow-md shadow-blue-500/20 cursor-pointer"
              >
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                Finalize & Issue
              </button>
            </div>
          </div>
        </form>

        {/* Prescription Live PDF Preview Modal (Day 4) */}
        <PrescriptionPreviewModal
          isOpen={showPreviewModal}
          onClose={() => setShowPreviewModal(false)}
          prescriptionData={{
            ...formData,
            items: medicines
          }}
          onConfirmFinalize={() => {
            const fakeEvent = { preventDefault: () => {} };
            handleSubmit(fakeEvent, 'Finalized');
          }}
        />
      </div>
    </AdminLayout>
  );
}
