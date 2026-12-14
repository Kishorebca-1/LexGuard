import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';

export default function HistoryPage() {
  const [analyses, setAnalyses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/analyses')
      .then((data) => setAnalyses(data.analyses || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-white mb-2">Analysis History</h1>
      <p className="text-sm text-slate-400 mb-6">
        Reopen previously completed contract analyses without re-running AI processing.
      </p>

      {loading ? (
        <div className="text-slate-400 text-sm">Loading history...</div>
      ) : analyses.length === 0 ? (
        <div className="p-8 rounded-xl bg-slate-900/40 border border-slate-800 text-center text-slate-400 text-sm">
          No analyses found.
        </div>
      ) : (
        <div className="space-y-3">
          {analyses.map((a) => (
            <div
              key={a.id}
              className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <div className="font-medium text-white">{a.filename}</div>
                <div className="text-xs text-slate-400">
                  {new Date(a.created_at).toLocaleString()} • Status: {a.status} •{' '}
                  {a.overall_risk ? `Risk: ${a.overall_risk} (${a.risk_score}/100)` : 'Failed'}
                </div>
              </div>
              {a.status === 'completed' && (
                <Link
                  to={`/analyses/${a.id}`}
                  className="px-4 py-2 rounded-lg bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-600/30 text-xs font-medium"
                >
                  Open Analysis
                </Link>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
