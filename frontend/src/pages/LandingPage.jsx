import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  FileSearch,
  GitCompare,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col relative overflow-hidden">
      {/* Subtle radial glow */}
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[700px] h-[400px] rounded-full bg-indigo-600/15 blur-3xl" />

      <header className="relative z-10 border-b border-slate-800/80 px-6 py-4 flex items-center justify-between max-w-6xl w-full mx-auto">
        <div className="flex items-center gap-2.5">
          <ShieldAlert className="w-6 h-6 text-indigo-400" />
          <span className="font-semibold text-lg tracking-tight">LexGuard</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login" className="px-4 py-2 text-sm text-slate-300 hover:text-white transition-colors">
            Sign In
          </Link>
          <Link
            to="/register"
            className="px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-500 rounded-lg transition-colors shadow-lg shadow-indigo-600/20"
          >
            Get Started
          </Link>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-6 py-16 lg:py-24">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              AI Contract & Terms-of-Service Red-Flag Analyzer
            </span>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-white mb-6 leading-tight">
              Spot hidden contract traps before you sign.
            </h1>
            <p className="text-lg text-slate-400 mb-8 leading-relaxed">
              Upload PDF, DOCX, or scanned contract images to get clause-by-clause risk
              classification, plain-English explanations, suggested counter-edits, and cross-clause
              Contract Intelligence.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-medium transition-colors shadow-lg shadow-indigo-600/25"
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
            <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> PDF, DOCX &amp; OCR Images
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Cross-Clause Intelligence
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Exportable PDF Reports
              </span>
            </div>
          </div>

          {/* Interactive-style Preview Card */}
          <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <div className="text-sm font-semibold text-white">Freelance_Agreement_v2.pdf</div>
                <div className="text-xs text-slate-400">8 clauses • Jurisdiction: India</div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-300 border border-rose-500/30">
                High Risk (72/100)
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-rose-500/30 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-300">Clause 3 • Intellectual Property</span>
                <span className="text-rose-300 font-medium">High Risk</span>
              </div>
              <p className="text-xs text-slate-400">
                IP transfers immediately upon creation regardless of payment status.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                <AlertTriangle className="w-3.5 h-3.5" />
                Contract Intelligence: Clause 4 + Clause 5
              </div>
              <p className="text-xs text-slate-300">
                60-day auto-renewal window conflicts with unilateral 7-day termination.
              </p>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mt-20">
          <div className="p-6 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition-colors">
            <FileSearch className="w-6 h-6 text-indigo-400 mb-4" />
            <h3 className="font-semibold text-white mb-2">Clause-Level Risk Detection</h3>
            <p className="text-sm text-slate-400">
              Every finding is anchored to its original clause with Safe, Caution, High Risk, or
              Needs Review classifications.
            </p>
          </div>
          <div className="p-6 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition-colors">
            <Sparkles className="w-6 h-6 text-indigo-400 mb-4" />
            <h3 className="font-semibold text-white mb-2">Contract Intelligence</h3>
            <p className="text-sm text-slate-400">
              Detects cross-clause interactions like auto-renewal traps, IP transfer before payment,
              and liability mismatches.
            </p>
          </div>
          <div className="p-6 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition-colors">
            <GitCompare className="w-6 h-6 text-indigo-400 mb-4" />
            <h3 className="font-semibold text-white mb-2">Version Comparison &amp; PDF Reports</h3>
            <p className="text-sm text-slate-400">
              Compare contract revisions side-by-side and export structured PDF reports for review.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
