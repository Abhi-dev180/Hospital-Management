import { useState, useEffect, useRef } from 'react';
import {
  Plus,
  Trash2,
  Search,
  Sparkles,
  Info,
  Clock,
  Calendar,
  Pill
} from 'lucide-react';
import API_URL from '../../config/api';

export default function PrescriptionMedicineTable({ medicines, onChange, onAdd, onRemove }) {
  const [activeDropdownIndex, setActiveDropdownIndex] = useState(null);
  const [searchResults, setSearchResults] = useState({});
  const [loadingSearch, setLoadingSearch] = useState(false);
  const dropdownRef = useRef(null);

  // Close suggestions on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setActiveDropdownIndex(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Fetch autocompletion for a specific row
  const fetchSuggestions = async (index, query) => {
    try {
      setLoadingSearch(true);
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/api/prescriptions/medicines/search?q=${encodeURIComponent(query || '')}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (res.ok) {
        const data = await res.json();
        setSearchResults((prev) => ({ ...prev, [index]: data.medicines || [] }));
      }
    } catch (err) {
      console.warn('Medicine search failed:', err);
    } finally {
      setLoadingSearch(false);
    }
  };

  const handleInputChange = (index, field, value) => {
    onChange(index, field, value);

    if (field === 'medicineName') {
      setActiveDropdownIndex(index);
      fetchSuggestions(index, value);
    }
  };

  const handleSelectMedicine = (index, med) => {
    onChange(index, 'medicineName', `${med.name} (${med.strength || med.brand})`);
    if (med.strength) onChange(index, 'dosage', med.strength);
    if (med.defaultFrequency) onChange(index, 'frequency', med.defaultFrequency);
    if (med.defaultTiming) onChange(index, 'timing', med.defaultTiming);
    if (med.defaultDuration) onChange(index, 'duration', med.defaultDuration);
    if (med.instructions) onChange(index, 'instructions', med.instructions);

    setActiveDropdownIndex(null);
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-gray-100">
        <div>
          <div className="flex items-center gap-2">
            <Pill className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-bold text-gray-900">Medications & Prescription Table (Rx)</h2>
          </div>
          <p className="text-xs text-gray-500 mt-0.5">
            Type to search common drugs with standard dosage, frequency, and food timing presets.
          </p>
        </div>

        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold text-xs transition border border-blue-200 shadow-2xs self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Medication
        </button>
      </div>

      {/* Dynamic medicine rows */}
      <div className="space-y-3" ref={dropdownRef}>
        {medicines.map((med, index) => (
          <div
            key={index}
            className="p-3.5 bg-gray-50/80 hover:bg-gray-50 rounded-2xl border border-gray-200/80 transition-all space-y-3"
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
              {/* Medicine Name with Autocomplete dropdown */}
              <div className="md:col-span-5 relative">
                <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wider mb-1">
                  Medicine Name & Strength *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="e.g. Paracetamol 650mg, Augmentin..."
                    value={med.medicineName}
                    onFocus={() => {
                      setActiveDropdownIndex(index);
                      fetchSuggestions(index, med.medicineName);
                    }}
                    onChange={(e) => handleInputChange(index, 'medicineName', e.target.value)}
                    className="w-full pl-8 pr-3 py-2 text-sm bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                </div>

                {/* Suggestions Dropdown */}
                {activeDropdownIndex === index && searchResults[index]?.length > 0 && (
                  <div className="absolute z-30 left-0 right-0 mt-1.5 bg-white border border-gray-200 rounded-xl shadow-xl max-h-56 overflow-y-auto divide-y divide-gray-50">
                    <div className="p-2 text-[10px] font-bold uppercase tracking-wider text-gray-400 bg-gray-50/80 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-amber-500" />
                      Suggested Clinical Drugs
                    </div>
                    {searchResults[index].map((item, itemIdx) => (
                      <button
                        type="button"
                        key={itemIdx}
                        onClick={() => handleSelectMedicine(index, item)}
                        className="w-full text-left p-2.5 hover:bg-blue-50/80 transition flex items-center justify-between text-xs cursor-pointer group"
                      >
                        <div>
                          <div className="font-bold text-gray-900 group-hover:text-blue-700">
                            {item.name}{' '}
                            <span className="text-[11px] font-normal text-blue-600">({item.strength})</span>
                          </div>
                          <div className="text-[11px] text-gray-500">
                            {item.brand && <span className="text-gray-700 font-medium">{item.brand} • </span>}
                            <span>{item.category}</span>
                          </div>
                        </div>
                        <span className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-mono">
                          {item.defaultFrequency}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Frequency */}
              <div className="md:col-span-2">
                <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wider mb-1">
                  Frequency
                </label>
                <select
                  value={med.frequency || '1-0-1'}
                  onChange={(e) => handleInputChange(index, 'frequency', e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="1-0-1">1-0-1 (Morning & Night)</option>
                  <option value="1-1-1">1-1-1 (Thrice daily)</option>
                  <option value="1-0-0">1-0-0 (Morning only)</option>
                  <option value="0-0-1">0-0-1 (Night only)</option>
                  <option value="0-1-0">0-1-0 (Afternoon only)</option>
                  <option value="SOS">SOS (As needed)</option>
                  <option value="Once Weekly">Once Weekly</option>
                </select>
              </div>

              {/* Timing */}
              <div className="md:col-span-2">
                <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wider mb-1">
                  Food Timing
                </label>
                <select
                  value={med.timing || 'After Food'}
                  onChange={(e) => handleInputChange(index, 'timing', e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="After Food">After Food</option>
                  <option value="Before Food">Before Food</option>
                  <option value="With Food">With Food</option>
                  <option value="Empty Stomach">Empty Stomach</option>
                </select>
              </div>

              {/* Duration */}
              <div className="md:col-span-2">
                <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wider mb-1">
                  Duration
                </label>
                <input
                  type="text"
                  placeholder="e.g. 5 days"
                  value={med.duration || ''}
                  onChange={(e) => handleInputChange(index, 'duration', e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              {/* Delete action */}
              <div className="md:col-span-1 flex md:justify-center pt-5">
                <button
                  type="button"
                  title="Remove medication row"
                  disabled={medicines.length <= 1}
                  onClick={() => onRemove(index)}
                  className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl disabled:opacity-25 transition cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Special Instructions / Dosage notes */}
            <div>
              <input
                type="text"
                placeholder="Special instructions for patient (e.g. Dissolve in warm water, avoid milk, complete full 5-day course)..."
                value={med.instructions || ''}
                onChange={(e) => handleInputChange(index, 'instructions', e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-white/70 border border-gray-200/80 rounded-lg text-gray-600 placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
