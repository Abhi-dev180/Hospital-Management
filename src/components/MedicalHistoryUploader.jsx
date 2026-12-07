import { useState, useEffect, useRef } from 'react';
import {
  UploadCloud,
  FileText,
  Image as ImageIcon,
  Trash2,
  Eye,
  CheckCircle2,
  AlertCircle,
  Loader2
} from 'lucide-react';
import toast from 'react-hot-toast';
import API_URL from '../config/api';

const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export default function MedicalHistoryUploader() {
  const [records, setRecords] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Discharge Summary');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef(null);

  const fetchRecords = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    setLoadingList(true);
    try {
      const res = await fetch(`${API_URL}/api/medical-records`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.records)) {
        setRecords(data.records);
      }
    } catch (err) {
      console.error('Failed to load medical records:', err);
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  const validateAndSelectFile = (file) => {
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error('Invalid file type. Please upload a PDF, JPG, or PNG file.');
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      toast.error('File size exceeds 10 MB limit.');
      return;
    }
    setSelectedFile(file);
    if (!title) {
      setTitle(file.name.replace(/\.[^/.]+$/, ''));
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    validateAndSelectFile(file);
  };

  const handleUpload = () => {
    if (!selectedFile) {
      toast.error('Please select a file first.');
      return;
    }
    const token = localStorage.getItem('token');
    if (!token) {
      toast.error('Please login again.');
      return;
    }

    setUploading(true);
    setProgress(0);

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('title', title.trim() || selectedFile.name);
    formData.append('category', category);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_URL}/api/medical-records/upload`);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const pct = Math.round((event.loaded / event.total) * 100);
        setProgress(pct);
      }
    };

    xhr.onload = () => {
      setUploading(false);
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText);
          if (data.record) {
            setRecords((prev) => [data.record, ...prev]);
          }
          toast.success('Medical record uploaded successfully');
          setSelectedFile(null);
          setTitle('');
          setProgress(0);
          if (fileInputRef.current) fileInputRef.current.value = '';
        } catch {
          toast.success('Medical record uploaded');
        }
      } else {
        try {
          const err = JSON.parse(xhr.responseText);
          toast.error(err.message || 'Upload failed');
        } catch {
          toast.error('Upload failed');
        }
      }
    };

    xhr.onerror = () => {
      setUploading(false);
      toast.error('Network error during upload');
    };

    xhr.send(formData);
  };

  const handleDelete = async (id) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/api/medical-records/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to delete record');
      setRecords((prev) => prev.filter((r) => r.id !== id));
      toast.success('Medical record removed');
    } catch (err) {
      toast.error(err.message || 'Could not delete record');
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sm:p-6 space-y-5">
      <div>
        <h3 className="text-lg font-bold text-gray-900">External Medical Records</h3>
        <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
          Upload past discharge summaries, X-rays, or external lab test sheets (PDF, JPG, PNG up to 10 MB).
        </p>
      </div>

      {/* Drag & Drop Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition ${
          isDragging
            ? 'border-blue-500 bg-blue-50/60'
            : 'border-gray-200 hover:border-blue-400 hover:bg-gray-50/60'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          onChange={(e) => validateAndSelectFile(e.target.files?.[0])}
          className="hidden"
        />
        <UploadCloud className="w-10 h-10 text-blue-600 mx-auto mb-2" />
        {selectedFile ? (
          <div className="space-y-1">
            <p className="text-sm font-semibold text-gray-900 flex items-center justify-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              {selectedFile.name}
            </p>
            <p className="text-xs text-gray-500">
              {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            <p className="text-sm font-medium text-gray-700">
              Drag and drop your file here, or <span className="text-blue-600 font-semibold">browse</span>
            </p>
            <p className="text-xs text-gray-400">Supported formats: PDF, JPG, PNG (Max 10 MB)</p>
          </div>
        )}
      </div>

      {/* Metadata & Upload Action */}
      {selectedFile && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end bg-gray-50 p-4 rounded-xl border border-gray-100">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Document Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. City Hospital Discharge"
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="Discharge Summary">Discharge Summary</option>
              <option value="X-Ray / Imaging">X-Ray / Imaging</option>
              <option value="Lab Test Sheet">Lab Test Sheet</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <button
            type="button"
            onClick={handleUpload}
            disabled={uploading}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium transition flex items-center justify-center gap-2"
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Uploading {progress}%
              </>
            ) : (
              'Upload Record'
            )}
          </button>

          {uploading && (
            <div className="sm:col-span-3 w-full bg-gray-200 rounded-full h-2 overflow-hidden">
              <div
                className="bg-blue-600 h-2 transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}
        </div>
      )}

      {/* Uploaded Records List */}
      <div className="space-y-2.5">
        <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
          Uploaded Records ({records.length})
        </h4>
        {loadingList ? (
          <div className="py-6 text-center text-xs text-gray-400 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
            Loading medical records...
          </div>
        ) : records.length === 0 ? (
          <div className="py-6 text-center text-xs text-gray-400 border border-gray-100 rounded-xl bg-gray-50/50">
            No external medical records uploaded yet.
          </div>
        ) : (
          <div className="divide-y divide-gray-100 border border-gray-100 rounded-xl overflow-hidden">
            {records.map((rec) => (
              <div
                key={rec.id}
                className="p-3.5 flex items-center justify-between gap-3 hover:bg-gray-50/60 transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    {rec.fileType === 'application/pdf' ? (
                      <FileText className="w-4 h-4" />
                    ) : (
                      <ImageIcon className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{rec.title}</p>
                    <p className="text-xs text-gray-500">
                      {rec.category} • {new Date(rec.uploadedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {rec.fileUrl && (
                    <a
                      href={rec.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition"
                      title="View document"
                    >
                      <Eye className="w-4 h-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(rec.id)}
                    className="p-2 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition"
                    title="Delete record"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
