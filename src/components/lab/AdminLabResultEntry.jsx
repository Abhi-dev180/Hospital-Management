import { useState } from 'react';
import { X, Plus, Trash2, AlertTriangle, CheckCircle2, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import API_URL from '../../config/api';

const DEFAULT_ROW = {
  testName: '',
  observedValue: '',
  refMin: '',
  refMax: '',
  units: '',
  technicianNotes: ''
};

export const isValueAbnormal = (observedValue, refMin, refMax) => {
  const num = parseFloat(observedValue);
  if (Number.isNaN(num)) return false;
  const min = refMin !== '' && refMin !== null && refMin !== undefined ? Number(refMin) : null;
  const max = refMax !== '' && refMax !== null && refMax !== undefined ? Number(refMax) : null;
  if (min !== null && !Number.isNaN(min) && num < min) return true;
  if (max !== null && !Number.isNaN(max) && num > max) return true;
  return false;
};

export default function AdminLabResultEntry({ order, onClose, onSaved }) {
  const [rows, setRows] = useState([
    { testName: 'Hemoglobin', observedValue: '', refMin: '12.0', refMax: '17.5', units: 'g/dL', technicianNotes: '' }
  ]);
  const [submitting, setSubmitting] = useState(false);

  if (!order) return null;

  const updateRow = (idx, field, value) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: value } : r)));
  };

  const addRow = () => setRows((prev) => [...prev, { ...DEFAULT_ROW }]);
  const removeRow = (idx) => setRows((prev) => prev.filter((_, i) => i !== idx));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validRows = rows.filter((r) => r.testName.trim() && String(r.observedValue).trim() !== '');
    if (validRows.length === 0) {
      return toast.error('Enter at least one parameter name and observed value');
    }

    setSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/api/lab-orders/${order.id}/results`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ results: validRows })
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('Lab test results saved!');
        if (onSaved) onSaved(data.results || []);
        onClose();
      } else {
        toast.error(data.message || 'Failed to save lab results');
      }
    } catch {
      toast.error('Network error saving lab results');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Enter Lab Results — {order.orderNumber || `#${order.id}`}
            </h2>
            <p className="text-xs text-slate-500">
              Patient: <span className="font-semibold text-slate-700">{order.patientName}</span> • Out-of-range values are automatically flagged in red.
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 flex-1">
          {rows.map((row, idx) => {
            const abnormal = isValueAbnormal(row.observedValue, row.refMin, row.refMax);
            return (
              <div
                key={idx}
                className={`p-3.5 rounded-xl border transition-all space-y-3 ${
                  abnormal ? 'border-rose-400 bg-rose-50/70' : 'border-slate-200 bg-slate-50/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-600">Parameter #{idx + 1}</span>
                  <div className="flex items-center gap-2">
                    {row.observedValue !== '' && (
                      abnormal ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-600 text-white">
                          <AlertTriangle className="w-3 h-3" /> ABNORMAL
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3 h-3" /> NORMAL
                        </span>
                      )
                    )}
                    {rows.length > 1 && (
                      <button type="button" onClick={() => removeRow(idx)} className="text-rose-500 hover:text-rose-700 cursor-pointer">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  <input
                    type="text"
                    placeholder="Parameter Name *"
                    value={row.testName}
                    onChange={(e) => updateRow(idx, 'testName', e.target.value)}
                    className="col-span-2 sm:col-span-2 px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Observed Value *"
                    value={row.observedValue}
                    onChange={(e) => updateRow(idx, 'observedValue', e.target.value)}
                    className={`px-3 py-2 rounded-lg border text-xs font-bold ${
                      abnormal
                        ? 'border-rose-500 bg-rose-100 text-rose-900 focus:ring-rose-500'
                        : 'border-slate-200 bg-white text-slate-900'
                    }`}
                    required
                  />
                  <input
                    type="number"
                    step="any"
                    placeholder="Ref Min"
                    value={row.refMin}
                    onChange={(e) => updateRow(idx, 'refMin', e.target.value)}
                    className="px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                  />
                  <input
                    type="number"
                    step="any"
                    placeholder="Ref Max"
                    value={row.refMax}
                    onChange={(e) => updateRow(idx, 'refMax', e.target.value)}
                    className="px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    placeholder="Units (e.g. g/dL, mg/dL)"
                    value={row.units}
                    onChange={(e) => updateRow(idx, 'units', e.target.value)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Technician Notes (optional)"
                    value={row.technicianNotes}
                    onChange={(e) => updateRow(idx, 'technicianNotes', e.target.value)}
                    className="sm:col-span-2 px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                  />
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={addRow}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Parameter
          </button>

          <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {submitting ? 'Saving...' : 'Save Results'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
