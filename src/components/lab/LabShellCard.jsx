import { FlaskConical, ClipboardList, FileCheck2 } from 'lucide-react';

export default function LabShellCard() {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
          <FlaskConical className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-gray-900">Diagnostic Lab Management</h2>
          <p className="text-xs text-gray-500">
            Manage test catalogs, reference ranges, sample collections, and lab reports.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
        <div className="p-4 rounded-xl bg-gray-50 border border-gray-100 space-y-1">
          <FlaskConical className="w-5 h-5 text-blue-600" />
          <p className="text-sm font-semibold text-gray-900">Test Catalog</p>
          <p className="text-xs text-gray-500">Configure lab tests, pricing, and normal reference ranges.</p>
        </div>
        <div className="p-4 rounded-xl bg-gray-50 border border-gray-100 space-y-1">
          <ClipboardList className="w-5 h-5 text-emerald-600" />
          <p className="text-sm font-semibold text-gray-900">Lab Orders</p>
          <p className="text-xs text-gray-500">Track incoming home collection and hospital visit samples.</p>
        </div>
        <div className="p-4 rounded-xl bg-gray-50 border border-gray-100 space-y-1">
          <FileCheck2 className="w-5 h-5 text-indigo-600" />
          <p className="text-sm font-semibold text-gray-900">Lab Reports</p>
          <p className="text-xs text-gray-500">Enter observed values, verify results, and publish PDFs.</p>
        </div>
      </div>
    </div>
  );
}
