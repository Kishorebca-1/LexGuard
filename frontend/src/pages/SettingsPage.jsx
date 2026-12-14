import React, { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';

export default function SettingsPage() {
  const [policy, setPolicy] = useState('manual');
  const [days, setDays] = useState(90);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/settings')
      .then((data) => {
        if (data.preferences) {
          setPolicy(data.preferences.retention_policy);
          setDays(data.preferences.retention_days);
        }
      })
      .catch((err) => setError(err.message));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSaved(false);
    try {
      await apiRequest('/settings', {
        method: 'PUT',
        body: JSON.stringify({ retention_policy: policy, retention_days: Number(days) }),
      });
      setSaved(true);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="p-8 max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white mb-2">Settings & Privacy</h1>
        <p className="text-sm text-slate-400">
          Manage your document retention preferences and review data handling practices.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
          {error}
        </div>
      )}
      {saved && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">
          Preferences saved.
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="p-6 rounded-xl bg-slate-900/60 border border-slate-800 space-y-4"
      >
        <h2 className="font-semibold text-white">Document Retention Policy</h2>
        <div>
          <label className="block text-xs text-slate-400 mb-1.5">Retention Mode</label>
          <select
            value={policy}
            onChange={(e) => setPolicy(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
          >
            <option value="manual">Retain until manually deleted</option>
            <option value="auto_delete">Automatically delete after retention period</option>
          </select>
        </div>

        {policy === 'auto_delete' && (
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Retention Period (Days)</label>
            <input
              type="number"
              min={1}
              max={3650}
              value={days}
              onChange={(e) => setDays(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
            />
          </div>
        )}

        <button
          type="submit"
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium cursor-pointer"
        >
          Save Preferences
        </button>
      </form>

      <div className="p-6 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2 text-sm text-slate-300">
        <h2 className="font-semibold text-white">Privacy & AI Processing Disclosure</h2>
        <p className="text-slate-400">
          Uploaded documents are stored securely on the server and processed via the configured AI
          provider only when you initiate an analysis. You may delete your documents at any time
          from the My Documents page.
        </p>
      </div>
    </div>
  );
}
