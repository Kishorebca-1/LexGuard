import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Download, Copy, Check, Sparkles, AlertTriangle, Info, Search } from 'lucide-react';
import { apiRequest } from '../api/client';

const RISK_STYLES = {
  'High Risk': 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  Caution: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  'Needs Review': 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  Safe: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
};

export default function AnalysisViewerPage() {
  const { id } = useParams();
  const [analysis, setAnalysis] = useState(null);
  const [findings, setFindings] = useState([]);
  const [selectedFinding, setSelectedFinding] = useState(null);
  const [activeTab, setActiveTab] = useState('clause'); // 'clause' | 'intelligence'
  const [riskFilter, setRiskFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedField, setCopiedField] = useState('');
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest(`/analyses/${id}`)
      .then((data) => {
        setAnalysis(data.analysis);
        setFindings(data.findings || []);
        if (data.findings?.length > 0) {
          setSelectedFinding(data.findings[0]);
        }
      })
      .catch((err) => setError(err.message));
  }, [id]);

  const copyText = (text, label) => {
    navigator.clipboard.writeText(text);
    setCopiedField(label);
    setTimeout(() => setCopiedField(''), 2000);
  };

  const handleExportPdf = async () => {
    setExporting(true);
    try {
      const gen = await apiRequest(`/reports/generate/${id}`, { method: 'POST' });
      const res = await apiRequest(`/reports/download/${gen.report.id}`, { rawResponse: true });
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lexguard-report-${id}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    } finally {
      setExporting(false);
    }
  };

  if (error) {
    return <div className="p-8 text-rose-400">Error: {error}</div>;
  }
  if (!analysis) {
    return <div className="p-8 text-slate-400">Loading analysis...</div>;
  }

  const crossFindings = Array.isArray(analysis.cross_clause_findings)
    ? analysis.cross_clause_findings
    : [];

  const filteredFindings = findings.filter((f) => {
    const matchesRisk = riskFilter === 'All' || f.risk_level === riskFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      f.clause_text?.toLowerCase().includes(q) ||
      f.clause_number?.toLowerCase().includes(q) ||
      f.clause_category?.toLowerCase().includes(q);
    return matchesRisk && matchesSearch;
  });

  return (
    <div className="h-screen flex flex-col bg-slate-950">
      <header className="px-6 py-4 border-b border-slate-800 bg-slate-900/60 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-white">{analysis.filename}</h1>
          <div className="text-xs text-slate-400">
            {analysis.category} • Overall Risk:{' '}
            <span className="font-semibold text-white">{analysis.overall_risk}</span> (
            {analysis.risk_score}/100) • Provider: {analysis.ai_provider}
          </div>
        </div>

        <button
          onClick={handleExportPdf}
          disabled={exporting}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-medium cursor-pointer"
        >
          <Download className="w-4 h-4" />
          {exporting ? 'Generating PDF...' : 'Export PDF Report'}
        </button>
      </header>

      <div className="px-6 py-3 bg-amber-500/10 border-b border-amber-500/20 text-xs text-amber-200 flex items-center gap-2">
        <Info className="w-4 h-4 shrink-0" />
        <span>
          AI-generated explanations and counter-edits are for informational purposes only and do not
          constitute legal advice.
        </span>
      </div>

      <div className="flex-1 grid lg:grid-cols-2 overflow-hidden">
        {/* Left Panel: Extracted Clauses */}
        <div className="border-r border-slate-800 overflow-y-auto p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">
              Original Clauses ({filteredFindings.length}/{findings.length})
            </h2>
          </div>

          <div className="relative mb-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search clauses by keyword or section..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex flex-wrap gap-1.5 pb-2">
            {['All', 'High Risk', 'Caution', 'Needs Review', 'Safe'].map((level) => (
              <button
                key={level}
                onClick={() => setRiskFilter(level)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  riskFilter === level
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {level}
              </button>
            ))}
          </div>

          {filteredFindings.length === 0 ? (
            <p className="text-sm text-slate-400 py-4">No clauses match your filter.</p>
          ) : (
            filteredFindings.map((f) => {
              const isSelected = selectedFinding?.id === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => {
                    setSelectedFinding(f);
                    setActiveTab('clause');
                  }}
                  className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900 border-indigo-500 ring-1 ring-indigo-500/40'
                      : 'bg-slate-900/40 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-semibold text-slate-300">
                      {f.clause_number} • {f.clause_category} (p.{f.page_number})
                    </span>
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full border font-medium ${
                        RISK_STYLES[f.risk_level] || RISK_STYLES['Needs Review']
                      }`}
                    >
                      {f.risk_level}
                    </span>
                  </div>
                  <p className="text-sm text-slate-300 line-clamp-3 leading-relaxed">
                    {f.clause_text}
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Right Panel: Analysis & Contract Intelligence */}
        <div className="overflow-y-auto p-6">
          <div className="flex gap-2 border-b border-slate-800 pb-3 mb-5">
            <button
              onClick={() => setActiveTab('clause')}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-medium cursor-pointer ${
                activeTab === 'clause'
                  ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Clause Analysis
            </button>
            <button
              onClick={() => setActiveTab('intelligence')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-medium cursor-pointer ${
                activeTab === 'intelligence'
                  ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Contract Intelligence ({crossFindings.length})
            </button>
          </div>

          {activeTab === 'clause' && selectedFinding && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-white">
                  {selectedFinding.clause_number} — {selectedFinding.clause_category}
                </h3>
                <span
                  className={`text-xs px-3 py-1 rounded-full border font-medium ${
                    RISK_STYLES[selectedFinding.risk_level] || RISK_STYLES['Needs Review']
                  }`}
                >
                  {selectedFinding.risk_level}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="text-xs font-semibold text-slate-400 uppercase mb-1.5">
                  Plain-English Explanation
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">
                  {selectedFinding.explanation}
                </p>
              </div>

              {selectedFinding.potential_impact && (
                <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                  <div className="text-xs font-semibold text-slate-400 uppercase mb-1.5">
                    Potential Impact
                  </div>
                  <p className="text-sm text-slate-200">{selectedFinding.potential_impact}</p>
                </div>
              )}

              {selectedFinding.suggested_action && (
                <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                  <div className="text-xs font-semibold text-slate-400 uppercase mb-1.5">
                    Suggested Action
                  </div>
                  <p className="text-sm text-slate-200">{selectedFinding.suggested_action}</p>
                </div>
              )}

              {selectedFinding.uncertainty && (
                <div className="text-xs text-slate-400 italic">
                  Confidence / Uncertainty: {selectedFinding.uncertainty}
                </div>
              )}

              {selectedFinding.suggested_edit && (
                <div className="p-4 rounded-xl bg-indigo-950/30 border border-indigo-500/30">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold text-indigo-300 uppercase">
                      Suggested Counter-Edit
                    </span>
                    <button
                      onClick={() => copyText(selectedFinding.suggested_edit, 'edit')}
                      className="inline-flex items-center gap-1 text-xs text-indigo-300 hover:text-white cursor-pointer"
                    >
                      {copiedField === 'edit' ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedField === 'edit' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-sm text-slate-200">{selectedFinding.suggested_edit}</p>
                </div>
              )}

              {selectedFinding.negotiation_message && (
                <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold text-slate-400 uppercase">
                      Negotiation Message
                    </span>
                    <button
                      onClick={() => copyText(selectedFinding.negotiation_message, 'msg')}
                      className="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-white cursor-pointer"
                    >
                      {copiedField === 'msg' ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedField === 'msg' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-sm text-slate-200">{selectedFinding.negotiation_message}</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'intelligence' && (
            <div className="space-y-4">
              {crossFindings.length === 0 ? (
                <p className="text-sm text-slate-400">
                  No cross-clause conflicts or interactions detected in this document.
                </p>
              ) : (
                crossFindings.map((cc, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl bg-slate-900/70 border border-amber-500/30 space-y-2"
                  >
                    <div className="flex items-center gap-2 text-amber-300 text-sm font-semibold">
                      <AlertTriangle className="w-4 h-4" />
                      Related Clauses: {(cc.related_clauses || []).join(' + ')}
                    </div>
                    <p className="text-sm text-slate-200">{cc.potential_issue}</p>
                    <p className="text-xs text-slate-400">
                      <strong>Impact:</strong> {cc.possible_user_impact}
                    </p>
                    <p className="text-xs text-indigo-300">
                      <strong>Suggestion:</strong> {cc.suggested_clarification}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
