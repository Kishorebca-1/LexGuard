import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, ShieldCheck, AlertTriangle, Upload } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { user } = useAuth();
  const [docs, setDocs] = useState([]);
  const [analyses, setAnalyses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([apiRequest('/documents?limit=5'), apiRequest('/analyses')])
      .then(([docRes, anaRes]) => {
        setDocs(docRes.documents || []);
        setAnalyses(anaRes.analyses || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const completedAnalyses = analyses.filter((a) => a.status === 'completed');
  const highRiskCount = completedAnalyses.filter((a) => a.overall_risk === 'High').length;

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Welcome, {user?.name}</h1>
          <p className="text-sm text-slate-400">Overview of your uploaded contracts and risk analyses.</p>
        </div>
        <Link
          to="/documents"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium transition-colors"
        >
          <Upload className="w-4 h-4" />
          Upload Contract
        </Link>
      </div>

      <div className="grid sm:grid-cols-3 gap-5 mb-8">
        <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-sm mb-2">
            <span>Uploaded Documents</span>
            <FileText className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-3xl font-bold text-white">{loading ? '—' : docs.length}</div>
        </div>
        <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-sm mb-2">
            <span>Completed Analyses</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-bold text-white">
            {loading ? '—' : completedAnalyses.length}
          </div>
        </div>
        <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-sm mb-2">
            <span>High-Risk Contracts</span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-3xl font-bold text-white">{loading ? '—' : highRiskCount}</div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white">Recent Documents</h2>
            <Link to="/documents" className="text-xs text-indigo-400 hover:underline">
              View all
            </Link>
          </div>
          {docs.length === 0 ? (
            <p className="text-sm text-slate-400">No documents uploaded yet.</p>
          ) : (
            <ul className="space-y-3">
              {docs.slice(0, 5).map((d) => (
                <li
                  key={d.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-slate-950/60 border border-slate-800/80"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-white truncate">{d.filename}</div>
                    <div className="text-xs text-slate-400">
                      {d.category} • {d.clause_count} clauses
                    </div>
                  </div>
                  {d.latest_analysis_id ? (
                    <Link
                      to={`/analyses/${d.latest_analysis_id}`}
                      className="text-xs px-3 py-1.5 rounded bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-600/30"
                    >
                      View Analysis
                    </Link>
                  ) : (
                    <Link to="/documents" className="text-xs text-slate-400 hover:text-white">
                      Analyze →
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="p-6 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white">Recent Analyses</h2>
            <Link to="/history" className="text-xs text-indigo-400 hover:underline">
              View history
            </Link>
          </div>
          {completedAnalyses.length === 0 ? (
            <p className="text-sm text-slate-400">No completed analyses yet.</p>
          ) : (
            <ul className="space-y-3">
              {completedAnalyses.slice(0, 5).map((a) => (
                <li
                  key={a.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-slate-950/60 border border-slate-800/80"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-white truncate">{a.filename}</div>
                    <div className="text-xs text-slate-400">
                      Risk: {a.overall_risk} ({a.risk_score}/100)
                    </div>
                  </div>
                  <Link
                    to={`/analyses/${a.id}`}
                    className="text-xs px-3 py-1.5 rounded bg-slate-800 text-slate-200 hover:bg-slate-700"
                  >
                    Open
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
