import React, { useEffect, useState } from 'react';
import { GitCompare } from 'lucide-react';
import { apiRequest } from '../api/client';

export default function ComparisonPage() {
  const [docs, setDocs] = useState([]);
  const [docA, setDocA] = useState('');
  const [docB, setDocB] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiRequest('/documents')
      .then((d) => setDocs(d.documents || []))
      .catch((err) => setError(err.message));
  }, []);

  const handleCompare = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest('/comparisons', {
        method: 'POST',
        body: JSON.stringify({ documentAId: docA, documentBId: docB }),
      });
      setResult(data.comparison.comparison_result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-white mb-2">Contract Comparison</h1>
      <p className="text-sm text-slate-400 mb-6">
        Select two uploaded contract versions to identify added, removed, and modified clauses.
      </p>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
          {error}
        </div>
      )}

      <form
        onSubmit={handleCompare}
        className="p-6 rounded-xl bg-slate-900/60 border border-slate-800 grid md:grid-cols-3 gap-4 items-end mb-8"
      >
        <div>
          <label className="block text-xs text-slate-400 mb-1.5">First Version (Base)</label>
          <select
            value={docA}
            onChange={(e) => setDocA(e.target.value)}
            required
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
          >
            <option value="">Select document...</option>
            {docs.map((d) => (
              <option key={d.id} value={d.id}>
                {d.filename}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1.5">Second Version (Revised)</label>
          <select
            value={docB}
            onChange={(e) => setDocB(e.target.value)}
            required
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
          >
            <option value="">Select document...</option>
            {docs.map((d) => (
              <option key={d.id} value={d.id}>
                {d.filename}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 rounded-lg text-sm font-medium cursor-pointer"
        >
          <GitCompare className="w-4 h-4" />
          {loading ? 'Comparing...' : 'Compare Versions'}
        </button>
      </form>

      {result && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-sm text-slate-200">
            {result.summary}
          </div>

          {result.added?.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-emerald-400">Added Clauses</h2>
              {result.added.map((c, i) => (
                <div key={i} className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-sm">
                  <div className="font-semibold text-emerald-300 mb-1">{c.clause_number} ({c.category})</div>
                  <p className="text-slate-200">{c.text_b}</p>
                </div>
              ))}
            </div>
          )}

          {result.removed?.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-rose-400">Removed Clauses</h2>
              {result.removed.map((c, i) => (
                <div key={i} className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-sm">
                  <div className="font-semibold text-rose-300 mb-1">{c.clause_number} ({c.category})</div>
                  <p className="text-slate-200">{c.text_a}</p>
                </div>
              ))}
            </div>
          )}

          {result.modified?.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-amber-400">Modified Clauses</h2>
              {result.modified.map((c, i) => (
                <div key={i} className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-sm space-y-2">
                  <div className="font-semibold text-amber-300">{c.clause_number} ({c.category})</div>
                  <div className="grid md:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded bg-slate-950/70 text-slate-300">
                      <strong className="block text-slate-400 mb-1">Base:</strong>
                      {c.text_a}
                    </div>
                    <div className="p-3 rounded bg-slate-950/70 text-slate-200">
                      <strong className="block text-slate-400 mb-1">Revised:</strong>
                      {c.text_b}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
