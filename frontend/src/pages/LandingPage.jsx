import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, FileSearch, GitCompare, Sparkles, ArrowRight } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <header className="border-b border-slate-800 px-6 py-4 flex items-center justify-between max-w-6xl w-full mx-auto">
        <div className="flex items-center gap-2.5">
          <ShieldAlert className="w-6 h-6 text-indigo-400" />
          <span className="font-semibold text-lg">LexGuard</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login" className="px-4 py-2 text-sm text-slate-300 hover:text-white">
            Sign In
          </Link>
          <Link
            to="/register"
            className="px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-500 rounded-lg transition-colors"
          >
            Get Started
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-20">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            AI Contract & Terms-of-Service Red-Flag Analyzer
          </span>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-white mb-6">
            Spot hidden contract traps before you sign.
          </h1>
          <p className="text-lg text-slate-400 mb-8 leading-relaxed">
            Upload PDF or DOCX agreements to get clause-by-clause risk classification, plain-English
            explanations, suggested counter-edits, negotiation messages, and cross-clause Contract
            Intelligence.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-medium transition-colors"
            >
              Analyze a Contract
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-6 py-3 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg font-medium transition-colors"
            >
              Sign In
            </Link>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mt-20">
          <div className="p-6 rounded-xl bg-slate-900/60 border border-slate-800">
            <FileSearch className="w-6 h-6 text-indigo-400 mb-4" />
            <h3 className="font-semibold text-white mb-2">Clause-Level Risk Detection</h3>
            <p className="text-sm text-slate-400">
              Every finding is anchored to its original clause with Safe, Caution, High Risk, or
              Needs Review classifications.
            </p>
          </div>
          <div className="p-6 rounded-xl bg-slate-900/60 border border-slate-800">
            <Sparkles className="w-6 h-6 text-indigo-400 mb-4" />
            <h3 className="font-semibold text-white mb-2">Contract Intelligence</h3>
            <p className="text-sm text-slate-400">
              Detects cross-clause interactions like auto-renewal traps, IP transfer before payment,
              and liability mismatches.
            </p>
          </div>
          <div className="p-6 rounded-xl bg-slate-900/60 border border-slate-800">
            <GitCompare className="w-6 h-6 text-indigo-400 mb-4" />
            <h3 className="font-semibold text-white mb-2">Version Comparison & PDF Reports</h3>
            <p className="text-sm text-slate-400">
              Compare contract revisions side-by-side and export structured PDF reports for review.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
