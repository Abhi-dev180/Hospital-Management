import { useState, useEffect } from 'react';
import {
  FlaskConical,
  Plus,
  Search,
  Edit3,
  Trash2,
  X,
  Loader2
} from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from '../admin/AdminLayout';
import DashboardTabs from '../../components/DashboardTabs';
import { ListSkeleton, TableSkeleton } from '../../components/Loader';
import API_URL from '../../config/api';

const EMPTY_FORM = {
  name: '',
  category: 'Pathology',
  sampleType: 'Blood',
  turnaroundTime: '24 Hours',
  price: '',
  refMin: '',
  refMax: '',
  units: ''
};

export default function AdminLabCatalog() {
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const fetchTests = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/lab-tests`);
      const data = await res.json();
      if (res.ok && Array.isArray(data.tests)) {
        setTests(data.tests);
      }
    } catch (err) {
      console.error('Error fetching lab tests:', err);
      toast.error('Failed to load lab catalog');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTests();
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setFormData(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (test) => {
    setEditingId(test.id);
    setFormData({
      name: test.name || '',
      category: test.category || 'Pathology',
      sampleType: test.sampleType || 'Blood',
      turnaroundTime: test.turnaroundTime || '24 Hours',
      price: test.price ?? '',
      refMin: test.refMin ?? '',
      refMax: test.refMax ?? '',
      units: test.units || ''
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Test name is required');
      return;
    }
    const token = localStorage.getItem('token');
    if (!token) {
      toast.error('Please login again');
      return;
    }

    setSaving(true);
    try {
      const url = editingId
        ? `${API_URL}/api/lab-tests/${editingId}`
        : `${API_URL}/api/lab-tests`;
      const res = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to save lab test');

      toast.success(editingId ? 'Lab test updated' : 'Lab test added');
      setModalOpen(false);
      fetchTests();
    } catch (err) {
      toast.error(err.message || 'Could not save lab test');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/api/lab-tests/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to delete lab test');
      setTests((prev) => prev.filter((t) => t.id !== id));
      toast.success('Lab test deleted');
    } catch (err) {
      toast.error(err.message || 'Could not delete lab test');
    }
  };

  const filteredTests = tests.filter((t) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      t.name?.toLowerCase().includes(q) ||
      t.category?.toLowerCase().includes(q) ||
      t.sampleType?.toLowerCase().includes(q)
    );
  });

  return (
    <AdminLayout>
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
        <DashboardTabs role="admin" />

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 mb-2 border border-blue-100">
              <FlaskConical className="w-3.5 h-3.5" />
              Diagnostic Lab Catalog
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Lab Tests & Pricing</h1>
            <p className="text-sm text-gray-500 mt-1">
              Create, update, and manage diagnostic test packages, turnaround times, and reference ranges.
            </p>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm transition shadow-md shadow-blue-500/20"
          >
            <Plus className="w-4 h-4" />
            Add Lab Test
          </button>
        </div>

        {/* Search */}
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by test name, category, or sample type..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Table / Mobile Cards */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-4 sm:p-6">
              <div className="hidden md:block">
                <TableSkeleton rows={5} cols={6} />
              </div>
              <div className="md:hidden">
                <ListSkeleton rows={4} />
              </div>
            </div>
          ) : filteredTests.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <FlaskConical className="w-9 h-9 text-gray-300 mx-auto" />
              <p className="text-sm font-bold text-gray-800">
                {searchTerm.trim() ? 'No matching lab tests' : 'No lab tests configured'}
              </p>
              <p className="text-xs text-gray-500">
                {searchTerm.trim()
                  ? 'Try adjusting your search keywords.'
                  : 'Click "Add Lab Test" to create your first diagnostic test package.'}
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="md:hidden divide-y divide-gray-100">
                {filteredTests.map((test) => (
                  <div key={test.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-gray-900 text-sm">{test.name}</p>
                        <p className="text-xs text-gray-500">{test.category} • {test.sampleType}</p>
                      </div>
                      <span className="font-extrabold text-gray-900 text-sm shrink-0">
                        Rs. {Number(test.price || 0).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
                      <span>Turnaround: {test.turnaroundTime}</span>
                      <span>
                        Range:{' '}
                        {test.refMin !== null && test.refMax !== null
                          ? `${test.refMin} - ${test.refMax} ${test.units || ''}`
                          : 'N/A'}
                      </span>
                    </div>
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(test)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(test.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase">
                    <th className="py-3.5 px-4">Test Name</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Sample Type</th>
                    <th className="py-3.5 px-4">Turnaround</th>
                    <th className="py-3.5 px-4">Normal Range</th>
                    <th className="py-3.5 px-4">Price</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {filteredTests.map((test) => (
                    <tr key={test.id} className="hover:bg-gray-50/60 transition">
                      <td className="py-3.5 px-4 font-semibold text-gray-900">{test.name}</td>
                      <td className="py-3.5 px-4 text-gray-600">{test.category}</td>
                      <td className="py-3.5 px-4 text-gray-600">{test.sampleType}</td>
                      <td className="py-3.5 px-4 text-gray-600">{test.turnaroundTime}</td>
                      <td className="py-3.5 px-4 text-gray-500 text-xs">
                        {test.refMin !== null && test.refMax !== null
                          ? `${test.refMin} - ${test.refMax} ${test.units || ''}`
                          : 'N/A'}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-gray-900">
                        Rs. {Number(test.price || 0).toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(test)}
                          className="p-1.5 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition"
                          title="Edit"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(test.id)}
                          className="p-1.5 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900">
                {editingId ? 'Edit Lab Test' : 'Add New Lab Test'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Test Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Complete Blood Count (CBC)"
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                  >
                    <option value="Pathology">Pathology</option>
                    <option value="Radiology">Radiology</option>
                    <option value="Biochemistry">Biochemistry</option>
                    <option value="Microbiology">Microbiology</option>
                    <option value="Cardiology">Cardiology</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Sample Type</label>
                  <input
                    type="text"
                    value={formData.sampleType}
                    onChange={(e) => setFormData({ ...formData, sampleType: e.target.value })}
                    placeholder="Blood / Urine / Swab"
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Turnaround Time</label>
                  <input
                    type="text"
                    value={formData.turnaroundTime}
                    onChange={(e) => setFormData({ ...formData, turnaroundTime: e.target.value })}
                    placeholder="e.g. 24 Hours"
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Price (Rs.)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    placeholder="500"
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Ref Min</label>
                  <input
                    type="number"
                    step="any"
                    value={formData.refMin}
                    onChange={(e) => setFormData({ ...formData, refMin: e.target.value })}
                    placeholder="e.g. 12.0"
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Ref Max</label>
                  <input
                    type="number"
                    step="any"
                    value={formData.refMax}
                    onChange={(e) => setFormData({ ...formData, refMax: e.target.value })}
                    placeholder="e.g. 16.0"
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Units</label>
                  <input
                    type="text"
                    value={formData.units}
                    onChange={(e) => setFormData({ ...formData, units: e.target.value })}
                    placeholder="g/dL"
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium flex items-center gap-2"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingId ? 'Save Changes' : 'Add Test'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
