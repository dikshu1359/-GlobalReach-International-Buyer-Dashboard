import React, { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCircle,
} from 'lucide-react';
import { REGIONS } from '../data/seedBuyers';
import { Region } from '../types/buyer';
import { useGlobalReach } from '../context/GlobalReachContext';

export const ProfileView: React.FC = () => {
  const { profile, user, metrics, updateUserProfile } = useGlobalReach();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [organization, setOrganization] = useState(profile?.organization || '');
  const [roleTitle, setRoleTitle] = useState(profile?.roleTitle || '');
  const [defaultRegion, setDefaultRegion] = useState<Region | 'All'>(
    profile?.defaultRegion || 'All',
  );
  const [defaultExportFormat, setDefaultExportFormat] = useState<
    'xlsx' | 'csv' | 'json'
  >(profile?.defaultExportFormat || 'xlsx');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName);
    setOrganization(profile.organization);
    setRoleTitle(profile.roleTitle);
    setDefaultRegion(profile.defaultRegion);
    setDefaultExportFormat(profile.defaultExportFormat);
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateUserProfile({
        displayName,
        organization,
        roleTitle,
        defaultRegion,
        defaultExportFormat,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <section className="bg-white rounded-2xl border border-indigo-100 p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#635BFF] to-[#53B9F5] text-white flex items-center justify-center text-lg font-bold">
            {(profile?.displayName || 'GR').slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[#252447] truncate">
              {profile?.displayName || user?.displayName}
            </h2>
            <p className="text-xs text-slate-500 truncate">
              {profile?.email || user?.email}
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[#F5F4FF] border border-indigo-100 text-xs space-y-1.5">
          <div className="flex items-center gap-1.5 font-semibold text-[#635BFF]">
            <ShieldCheck size={14} />
            Authenticated Google Cloud Workspace
          </div>
          <p className="text-slate-600">
            All buyers, opportunities, research briefs, and exports are strictly isolated to your authenticated user ID.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-center">
          <div className="p-3 rounded-xl bg-[#F5F4FF]">
            <div className="font-mono text-lg font-bold text-[#252447]">
              {metrics.totalBuyers}
            </div>
            <div className="text-[11px] text-slate-500">Saved Buyers</div>
          </div>
          <div className="p-3 rounded-xl bg-[#F5F4FF]">
            <div className="font-mono text-lg font-bold text-[#635BFF]">
              {metrics.recentExportsCount}
            </div>
            <div className="text-[11px] text-slate-500">Exports Run</div>
          </div>
        </div>
      </section>

      <form
        onSubmit={handleSave}
        className="lg:col-span-2 bg-white rounded-2xl border border-indigo-100 p-6 shadow-xs space-y-4"
      >
        <h3 className="text-sm font-bold text-[#252447] flex items-center gap-2">
          <UserCircle size={17} className="text-[#635BFF]" />
          Profile & Workspace Defaults
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Full Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={profile?.email || ''}
              disabled
              className="w-full px-3 py-2 text-xs bg-slate-100 border border-slate-200 rounded-xl text-slate-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Organization / Agency
            </label>
            <input
              type="text"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Role / Title
            </label>
            <input
              type="text"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Default Focus Region
            </label>
            <select
              value={defaultRegion}
              onChange={(e) =>
                setDefaultRegion(e.target.value as Region | 'All')
              }
              className="w-full px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
            >
              <option value="All">All Regions</option>
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Default Export Format
            </label>
            <select
              value={defaultExportFormat}
              onChange={(e) =>
                setDefaultExportFormat(
                  e.target.value as 'xlsx' | 'csv' | 'json',
                )
              }
              className="w-full px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
            >
              <option value="xlsx">Excel Workbook (.xlsx)</option>
              <option value="csv">CSV (.csv)</option>
              <option value="json">JSON (.json)</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#635BFF] text-white text-xs font-semibold hover:bg-[#5249F5] disabled:opacity-50"
        >
          <Save size={14} />
          {saving ? 'Saving...' : 'Save Profile Changes'}
        </button>
      </form>
    </div>
  );
};

export const SettingsView: React.FC = () => {
  const {
    profile,
    buyers,
    activityLogs,
    capabilities,
    updateUserProfile,
    loadSampleStarterPack,
    clearSampleBuyers,
  } = useGlobalReach();

  const [busySample, setBusySample] = useState(false);
  const sampleCount = buyers.filter((b) => b.isSample).length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Automation & Notification Preferences */}
        <section className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-[#252447]">
            Workspace Preferences & Integrations
          </h2>

          <div className="space-y-3 text-xs">
            <label className="flex items-center justify-between p-3 rounded-xl bg-[#F5F4FF] cursor-pointer">
              <span>Enable Workspace Notifications</span>
              <input
                type="checkbox"
                checked={profile?.notificationsEnabled ?? true}
                onChange={(e) =>
                  updateUserProfile({ notificationsEnabled: e.target.checked })
                }
                className="accent-[#635BFF]"
              />
            </label>
            <label className="flex items-center justify-between p-3 rounded-xl bg-[#F5F4FF] cursor-pointer">
              <span>Auto-Create Tasks on High-Priority Opportunities</span>
              <input
                type="checkbox"
                checked={profile?.autoRuleHighPriorityTask ?? true}
                onChange={(e) =>
                  updateUserProfile({
                    autoRuleHighPriorityTask: e.target.checked,
                  })
                }
                className="accent-[#635BFF]"
              />
            </label>
            <label className="flex items-center justify-between p-3 rounded-xl bg-[#F5F4FF] cursor-pointer">
              <span>Auto-Create Reminders on Buyer Follow-Up Dates</span>
              <input
                type="checkbox"
                checked={profile?.autoRuleFollowUpReminder ?? true}
                onChange={(e) =>
                  updateUserProfile({
                    autoRuleFollowUpReminder: e.target.checked,
                  })
                }
                className="accent-[#635BFF]"
              />
            </label>
          </div>

          <div className="pt-2 border-t border-indigo-100 space-y-1.5 text-xs text-slate-600">
            <div>
              AI Strategy Engine:{' '}
              <strong className="text-[#252447]">
                {capabilities.geminiConfigured
                  ? 'Live Gemini API Configured'
                  : 'Rule-Based Workspace Analyzer (Demo Mode)'}
              </strong>
            </div>
            <div>
              Direct Email Dispatch:{' '}
              <strong className="text-[#252447]">
                Not configured (draft & copy mode active)
              </strong>
            </div>
          </div>
        </section>

        {/* Sample Data Management */}
        <section className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-[#252447]">
            Sample Dataset Controls
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            New workspaces start completely clean. You can load the clearly labeled sample starter pack at any time to evaluate analytics, or remove sample buyers without touching your own real records.
          </p>
          <div className="p-3.5 rounded-xl bg-[#F5F4FF] text-xs flex items-center justify-between">
            <span>Sample buyer records currently in database:</span>
            <strong className="font-mono text-[#635BFF]">{sampleCount}</strong>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={busySample}
              onClick={async () => {
                setBusySample(true);
                try {
                  await loadSampleStarterPack();
                } finally {
                  setBusySample(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#635BFF] text-white text-xs font-semibold hover:bg-[#5249F5] disabled:opacity-50"
            >
              <Sparkles size={14} />
              Load Sample Starter Pack
            </button>
            <button
              type="button"
              disabled={busySample || sampleCount === 0}
              onClick={async () => {
                setBusySample(true);
                try {
                  await clearSampleBuyers();
                } finally {
                  setBusySample(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-50 disabled:opacity-40"
            >
              <Trash2 size={14} />
              Clear Sample Buyers
            </button>
          </div>
        </section>
      </div>

      {/* Full Activity Audit Trail */}
      <section className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <Activity size={16} className="text-[#635BFF]" />
          <h3 className="text-sm font-bold text-[#252447]">
            Workspace Activity Audit Trail ({activityLogs.length})
          </h3>
        </div>
        {activityLogs.length === 0 ? (
          <p className="text-xs text-slate-400 py-6 text-center">
            No activity recorded yet.
          </p>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
            {activityLogs.map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-xl bg-[#F5F4FF]/70 border border-indigo-50 flex items-start justify-between gap-3 text-xs"
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle2
                    size={14}
                    className="text-[#70DCC0] shrink-0 mt-0.5"
                  />
                  <div>
                    <div className="font-semibold text-[#252447]">
                      {log.summary}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {log.module} · {log.actionType}
                    </div>
                  </div>
                </div>
                <span className="font-mono text-[11px] text-slate-400 shrink-0">
                  {log.createdAt.slice(0, 16).replace('T', ' ')}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
