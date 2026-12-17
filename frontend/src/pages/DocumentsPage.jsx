import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, Trash2, Play, FileText, Loader2 } from 'lucide-react';
import { apiRequest } from '../api/client';

const CATEGORIES = [
  'Freelance Agreements',
  'Employment Contracts',
  'Job Offer Letters',
  'Apartment Rental Agreements',
  'SaaS Terms of Service',
  'Privacy Policies',
  'General Business Agreements',
];

export default function DocumentsPage() {
  const navigate = useNavigate();
  const [docs, setDocs] = useState([]);
  const [files, setFiles] = useState([]);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [jurisdiction, setJurisdiction] = useState('India');
  const [uploading, setUploading] = useState(false);
  const [analyzingId, setAnalyzingId] = useState(null);
  const [error, setError] = useState('');

  const loadDocs = async () => {
    try {
      const data = await apiRequest('/documents');
      setDocs(data.documents || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadDocs();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!files || files.length === 0) return;
    setError('');
    setUploading(true);
    try {
      const formData = new FormData();
      for (const f of files) {
        formData.append('files', f);
      }
      formData.append('category', category);
      if (jurisdiction.trim()) formData.append('jurisdiction', jurisdiction.trim());

      await apiRequest('/documents/upload', {
        method: 'POST',
        body: formData,
      });
      setFiles([]);
      await loadDocs();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleAnalyze = async (documentId) => {
    setError('');
    setAnalyzingId(documentId);
    try {
      const data = await apiRequest('/analyses/start', {
        method: 'POST',
        body: JSON.stringify({ documentId }),
      });
      navigate(`/analyses/${data.analysis.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setAnalyzingId(null);
    }
  };

  const handleDelete = async (documentId) => {
    if (!window.confirm('Delete this document and all associated analyses?')) return;
    try {
      await apiRequest(`/documents/${documentId}`, { method: 'DELETE' });
      await loadDocs();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <h1 className="text-2xl font-bold text-white mb-2">My Documents</h1>
      <p className="text-sm text-slate-400 mb-6">
        Upload PDF, DOCX, JPG, or PNG contracts to extract clauses and run AI red-flag analysis.
      </p>

      {error && (
        <div className="mb-6 p-3.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
          {error}
        </div>
      )}

      <form
        onSubmit={handleUpload}
        className="p-6 rounded-xl bg-slate-900/60 border border-slate-800 mb-8 grid md:grid-cols-4 gap-4 items-end"
      >
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">
            Contract File (PDF / DOCX / JPG / PNG)
          </label>
          <input
            type="file"
            accept=".pdf,.docx,.jpg,.jpeg,.png"
            multiple
            onChange={(e) => {
              const picked = Array.from(e.target.files || []);
              if (picked.length > 0) {
                setFiles((prev) => [...prev, ...picked]);
              }
              e.target.value = '';
            }}
            className="w-full text-sm text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-slate-800 file:text-slate-200 hover:file:bg-slate-700"
          />
          {files.length > 0 && (
            <div className="mt-2 flex items-center justify-between text-xs text-indigo-300">
              <span>{files.length} file(s) selected</span>
              <button
                type="button"
                onClick={() => setFiles([])}
                className="text-slate-400 hover:text-white underline cursor-pointer"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">
            Jurisdiction (Optional)
          </label>
          <input
            type="text"
            value={jurisdiction}
            onChange={(e) => setJurisdiction(e.target.value)}
            placeholder="e.g. India, California"
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
          />
        </div>

        <button
          type="submit"
          disabled={uploading || files.length === 0}
          className="flex items-center justify-center gap-2 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 rounded-lg text-sm font-medium transition-colors cursor-pointer"
        >
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          {uploading ? 'Uploading...' : 'Upload Document'}
        </button>
      </form>

      <div className="space-y-3">
        {docs.length === 0 ? (
          <div className="p-8 text-center rounded-xl bg-slate-900/40 border border-slate-800 text-slate-400 text-sm">
            No documents uploaded yet. Upload a PDF or DOCX above to get started.
          </div>
        ) : (
          docs.map((d) => (
            <div
              key={d.id}
              className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3 min-w-0">
                <FileText className="w-5 h-5 text-indigo-400 shrink-0" />
                <div className="min-w-0">
                  <div className="font-medium text-white truncate">{d.filename}</div>
                  <div className="text-xs text-slate-400">
                    {d.file_type} • {d.category} • {d.jurisdiction || 'No jurisdiction'} •{' '}
                    {d.clause_count} clauses
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {d.latest_analysis_id && (
                  <button
                    onClick={() => navigate(`/analyses/${d.latest_analysis_id}`)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  >
                    View Latest ({d.latest_overall_risk})
                  </button>
                )}

                <button
                  onClick={() => handleAnalyze(d.id)}
                  disabled={analyzingId === d.id}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white cursor-pointer"
                >
                  {analyzingId === d.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  {analyzingId === d.id ? 'Analyzing...' : 'Run AI Analysis'}
                </button>

                <button
                  onClick={() => handleDelete(d.id)}
                  aria-label="Delete document"
                  className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
