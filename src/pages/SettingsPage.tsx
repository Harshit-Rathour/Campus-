import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  DEFAULT_SETTINGS_VALUES,
  FontSizeOption,
  IssuesPerPageOption,
  LanguageOption,
  ThemeMode,
  UserProfile,
  UserSettings,
} from '../types';
import { saveUserSettings } from '../lib/firestore';
import { useAuth } from '../components/AuthProvider';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { useToast } from '../components/ui/Toast';

interface SettingsPageProps {
  profile: UserProfile;
  settings: UserSettings | null;
  onSaved: () => Promise<void>;
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-6 py-4 first:pt-0 last:pb-0">
      <div>
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{label}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${
          checked ? 'bg-[#3569e8]' : 'bg-slate-300 dark:bg-slate-700'
        }`}
      >
        <span
          className={`block w-4.5 h-4.5 rounded-full bg-white transition-transform transform ${
            checked ? 'translate-x-5.5' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsPage({ profile, settings, onSaved }: SettingsPageProps) {
  const { applyThemePreview } = useAuth();
  const { showToast } = useToast();

  const initial = settings
    ? {
        emailNotify: settings.emailNotify,
        smsNotify: settings.smsNotify,
        statusNotify: settings.statusNotify,
        weeklySummary: settings.weeklySummary,
        showPhone: settings.showPhone,
        anonymousReport: settings.anonymousReport,
        theme: settings.theme,
        fontSize: settings.fontSize,
        language: settings.language,
        issuesPerPage: settings.issuesPerPage,
      }
    : { ...DEFAULT_SETTINGS_VALUES };

  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  const updateAppearance = (patch: Partial<{ theme: ThemeMode; fontSize: FontSizeOption }>) => {
    const next = { ...form, ...patch };
    setForm(next);
    applyThemePreview(next.theme, next.fontSize);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveUserSettings(profile.uid, form);
      await onSaved();
      applyThemePreview(form.theme, form.fontSize);
      showToast('Settings saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    try {
      await saveUserSettings(profile.uid, DEFAULT_SETTINGS_VALUES);
      setForm({ ...DEFAULT_SETTINGS_VALUES });
      applyThemePreview(DEFAULT_SETTINGS_VALUES.theme, DEFAULT_SETTINGS_VALUES.fontSize);
      await onSaved();
      setResetOpen(false);
      showToast('Settings reset to default.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to reset settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Account Settings
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Manage notifications, theme appearance, and default privacy options.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setResetOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Defaults</span>
        </button>
      </div>

      <form onSubmit={(e) => void handleSave(e)} className="space-y-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-6">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-4">
            Notification Preferences
          </h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            <ToggleRow
              label="Email Notifications"
              description="Receive updates when your issue status changes."
              checked={form.emailNotify}
              onChange={(v) => setForm({ ...form, emailNotify: v })}
            />
            <ToggleRow
              label="SMS Alerts"
              description="Alert preference for urgent critical issues."
              checked={form.smsNotify}
              onChange={(v) => setForm({ ...form, smsNotify: v })}
            />
            <ToggleRow
              label="Status Updates"
              description="Notify when an issue moves to In Progress or Resolved."
              checked={form.statusNotify}
              onChange={(v) => setForm({ ...form, statusNotify: v })}
            />
            <ToggleRow
              label="Weekly Summary"
              description="Summary digest of your open campus reports."
              checked={form.weeklySummary}
              onChange={(v) => setForm({ ...form, weeklySummary: v })}
            />
          </div>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-6">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-4">
            Appearance
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-theme" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Theme
              </label>
              <select
                id="set-theme"
                value={form.theme}
                onChange={(e) => updateAppearance({ theme: e.target.value as ThemeMode })}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </div>
            <div>
              <label htmlFor="set-font" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Text Size
              </label>
              <select
                id="set-font"
                value={form.fontSize}
                onChange={(e) => updateAppearance({ fontSize: e.target.value as FontSizeOption })}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="small">Small</option>
                <option value="medium">Medium</option>
                <option value="large">Large</option>
              </select>
            </div>
            <div>
              <label htmlFor="set-lang" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Language
              </label>
              <select
                id="set-lang"
                value={form.language}
                onChange={(e) => setForm({ ...form, language: e.target.value as LanguageOption })}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="English">English</option>
                <option value="Hindi">Hindi</option>
              </select>
            </div>
            <div>
              <label htmlFor="set-perpage" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Issues Per Page
              </label>
              <select
                id="set-perpage"
                value={form.issuesPerPage}
                onChange={(e) => setForm({ ...form, issuesPerPage: e.target.value as IssuesPerPageOption })}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="5">5</option>
                <option value="10">10</option>
                <option value="20">20</option>
              </select>
            </div>
          </div>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-6">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-4">
            Privacy Defaults
          </h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            <ToggleRow
              label="Show Phone Number"
              description="Default setting allowing administrators to see your phone number on new complaints."
              checked={form.showPhone}
              onChange={(v) => setForm({ ...form, showPhone: v })}
            />
            <ToggleRow
              label="Anonymous Reporting"
              description="Default to hiding your name when submitting sensitive campus complaints."
              checked={form.anonymousReport}
              onChange={(v) => setForm({ ...form, anonymousReport: v })}
            />
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-lg bg-[#3569e8] hover:bg-[#2455cc] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      <ConfirmModal
        open={resetOpen}
        title="Reset settings to default?"
        description="This restores all notification, appearance, and privacy preferences back to their default values."
        confirmLabel="Reset Settings"
        busy={saving}
        onConfirm={() => void handleReset()}
        onCancel={() => setResetOpen(false)}
      />
    </div>
  );
}
