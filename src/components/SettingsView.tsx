import { useState } from 'react';
import { Bell, Sun, Moon, Monitor, Check, Download } from 'lucide-react';
import { CATEGORIES } from '../data/categories';
import type {
  CategoryId,
  DailyGoal,
  Discovery,
  NotificationFrequency,
  ThemeMode,
  UserProfile,
} from '../types';
import {
  getNotificationPermission,
  isEmbeddedFrame,
  requestNotificationPermission,
  showDiscoveryNotification,
} from '../lib/notifications';

interface SettingsViewProps {
  profile: UserProfile;
  todayDiscovery: Discovery;
  onUpdatePreferences: (
    patch: Partial<
      Pick<
        UserProfile,
        | 'preferredCategories'
        | 'dailyGoal'
        | 'theme'
        | 'notificationEnabled'
        | 'notificationTime'
        | 'notificationFrequency'
        | 'eveningReviewEnabled'
        | 'eveningReviewTime'
      >
    >
  ) => Promise<void>;
  onPreviewReminder: (isEveningReview: boolean) => void;
}

export function SettingsView({
  profile,
  todayDiscovery,
  onUpdatePreferences,
  onPreviewReminder,
}: SettingsViewProps) {
  const [permission, setPermission] = useState(() => getNotificationPermission());
  const [embedded] = useState(() => isEmbeddedFrame());
  const [enabling, setEnabling] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [reminderStatus, setReminderStatus] = useState<string | null>(null);
  const [reminderError, setReminderError] = useState<string | null>(null);
  const [bellRingKey, setBellRingKey] = useState(0);

  const flashSaved = () => {
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const toggleCategory = async (catId: CategoryId) => {
    const exists = profile.preferredCategories.includes(catId);
    const next = exists
      ? profile.preferredCategories.filter((id) => id !== catId)
      : [...profile.preferredCategories, catId];
    if (next.length === 0) return;
    await onUpdatePreferences({ preferredCategories: next });
    flashSaved();
  };

  const handleEnableNotifications = async () => {
    setReminderError(null);
    setReminderStatus(null);

    if (!profile.notificationEnabled) {
      setEnabling(true);
      try {
        const perm = await requestNotificationPermission();
        setPermission(perm);
        await onUpdatePreferences({ notificationEnabled: true });
        flashSaved();
        setBellRingKey((k) => k + 1);
        if (perm === 'granted') {
          setReminderStatus(
            'Reminders are active — you will receive both browser and in-app alerts.'
          );
        } else {
          setReminderStatus(
            embedded
              ? 'Reminders are active inside KNOWVERSE. System browser alerts are restricted in embedded previews, so open the app in its own tab if you also want desktop or mobile alerts.'
              : 'Reminders are active inside KNOWVERSE. Browser alerts are blocked or unavailable here, so reminders will appear right inside the app.'
          );
        }
      } catch (err) {
        setReminderError(
          err instanceof Error ? err.message : 'Unable to save reminder preference right now.'
        );
      } finally {
        setEnabling(false);
      }
    } else {
      try {
        await onUpdatePreferences({ notificationEnabled: false });
        flashSaved();
        setReminderStatus('Reminders turned off.');
      } catch (err) {
        setReminderError(
          err instanceof Error ? err.message : 'Unable to save reminder preference right now.'
        );
      }
    }
  };

  const handlePreviewNotification = async () => {
    setReminderError(null);
    setBellRingKey((k) => k + 1);
    let currentPerm = permission;
    if (currentPerm !== 'granted' && currentPerm !== 'denied' && currentPerm !== 'unsupported') {
      currentPerm = await requestNotificationPermission();
      setPermission(currentPerm);
    }

    const browserShown =
      currentPerm === 'granted' ? showDiscoveryNotification(todayDiscovery, false) : false;

    onPreviewReminder(false);
    setReminderStatus(
      browserShown
        ? 'Test notification sent to your browser and displayed inside KNOWVERSE.'
        : 'Test reminder displayed inside KNOWVERSE.'
    );
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-8">
      <header className="border-b border-[#DCE2DC] dark:border-[#24342D] pb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-[#174C3C] dark:text-[#7FD1AE] mb-1.5">
            App Preferences
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#14201C] dark:text-[#EEF3F0]">
            Settings
          </h1>
          <p className="text-sm text-[#4E5D57] dark:text-[#9EB0A8] mt-1.5">
            Personalize appearance, daily reminders, preferred subjects, and reading goals.
          </p>
        </div>
        {savedNotice && (
          <span className="kv-dropdown-in inline-flex items-center gap-1.5 text-xs font-medium text-[#174C3C] dark:text-[#7FD1AE]">
            <Check className="w-4 h-4" />
            Changes saved
          </span>
        )}
      </header>

      {/* Appearance */}
      <section className="border border-[#DCE2DC] dark:border-[#24342D] bg-white dark:bg-[#141F1B] rounded-xl p-6 space-y-4 transition-shadow duration-300 hover:shadow-[var(--kv-card-shadow-hover)]">
        <h2 className="font-serif text-xl font-medium text-[#14201C] dark:text-[#EEF3F0]">
          Appearance
        </h2>
        <div className="grid grid-cols-3 gap-3">
          {(
            [
              { id: 'light', label: 'Light', icon: Sun },
              { id: 'dark', label: 'Dark', icon: Moon },
              { id: 'system', label: 'System', icon: Monitor },
            ] as { id: ThemeMode; label: string; icon: typeof Sun }[]
          ).map(({ id, label, icon: Icon }) => {
            const active = profile.theme === id;
            return (
              <button
                key={id}
                type="button"
                onClick={async () => {
                  await onUpdatePreferences({ theme: id });
                  flashSaved();
                }}
                className={`group flex items-center justify-center gap-2 py-3 text-sm font-medium rounded-lg border transition-all duration-200 active:scale-95 cursor-pointer ${
                  active
                    ? 'border-[#174C3C] dark:border-[#E9B949] bg-[#DDE9DF]/80 dark:bg-[#1D2E27] text-[#174C3C] dark:text-[#E9B949]'
                    : 'border-[#DCE2DC] dark:border-[#24342D] text-[#3F4E48] dark:text-[#C4D3CB] hover:bg-[#F0F6F1] dark:hover:bg-[#192822] hover:border-[#174C3C]/50 dark:hover:border-[#6CC39F]/50'
                }`}
              >
                <Icon className="w-4 h-4 transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110" />
                {label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Daily Notifications & Reminders */}
      <section className="border border-[#DCE2DC] dark:border-[#24342D] bg-white dark:bg-[#141F1B] rounded-xl p-6 space-y-6 transition-shadow duration-300 hover:shadow-[var(--kv-card-shadow-hover)]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl font-medium text-[#14201C] dark:text-[#EEF3F0]">
              Daily Discovery Reminders
            </h2>
            <p className="text-xs text-[#4E5D57] dark:text-[#9EB0A8] mt-1 max-w-md">
              Receive a gentle local reminder (default 7:00 AM) that links straight to the day’s concept.
            </p>
          </div>
          <button
            type="button"
            onClick={handleEnableNotifications}
            disabled={enabling}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-all duration-200 active:scale-95 cursor-pointer whitespace-nowrap disabled:opacity-60 ${
              profile.notificationEnabled
                ? 'bg-[#1F634E] text-white hover:bg-[#174C3C] shadow-sm'
                : 'kv-btn-primary'
            }`}
          >
            {enabling ? 'Enabling...' : profile.notificationEnabled ? 'Reminders on' : 'Enable reminders'}
          </button>
        </div>

        {reminderError && (
          <p className="kv-dropdown-in text-xs text-[#991B1B] dark:text-[#FECACA] bg-[#FEF2F2] dark:bg-[#2C1616] border border-[#FECACA] dark:border-[#5C2323] p-3 rounded-lg">
            {reminderError}
          </p>
        )}

        {reminderStatus && (
          <p className="kv-dropdown-in text-xs text-[#174C3C] dark:text-[#C5E8D8] bg-[#EEF5EF] dark:bg-[#192B24] border border-[#174C3C]/20 dark:border-[#6CC39F]/30 p-3 rounded-lg">
            {reminderStatus}
          </p>
        )}

        {profile.notificationEnabled && permission !== 'granted' && !reminderStatus && (
          <p className="text-xs text-[#4E5D57] dark:text-[#9EB0A8] bg-[#F8F7F2] dark:bg-[#0E1512] border border-[#DCE2DC] dark:border-[#24342D] p-3 rounded-lg">
            Active in-app reminder mode.{' '}
            {embedded
              ? 'Browser pop-up alerts are restricted inside embedded previews — open the app in a separate browser tab for system alerts.'
              : permission === 'denied'
                ? 'Allow notifications in your browser site settings if you also want system alerts.'
                : 'Browser alerts are unavailable in this browser, so reminders will appear inside KNOWVERSE.'}
          </p>
        )}

        {!profile.notificationEnabled && permission === 'denied' && !reminderStatus && (
          <p className="text-xs text-[#4E5D57] dark:text-[#9EB0A8] bg-[#F8F7F2] dark:bg-[#0E1512] border border-[#DCE2DC] dark:border-[#24342D] p-3 rounded-lg">
            System browser notifications are blocked in this window, but tapping <span className="font-medium text-[#14201C] dark:text-[#EEF3F0]">Enable reminders</span> will still turn on in-app reminders right inside KNOWVERSE.
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="notif-time"
              className="block text-xs font-medium text-[#4E5D57] dark:text-[#9EB0A8] mb-1.5"
            >
              Morning reminder time
            </label>
            <input
              id="notif-time"
              type="time"
              value={profile.notificationTime}
              onChange={async (e) => {
                await onUpdatePreferences({ notificationTime: e.target.value || '07:00' });
                flashSaved();
              }}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#C8D2C9] dark:border-[#2E4239] bg-[#F8F7F2] dark:bg-[#0E1512] text-[#14201C] dark:text-[#EEF3F0] tabular-nums focus:border-[#174C3C] dark:focus:border-[#E9B949] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="notif-frequency"
              className="block text-xs font-medium text-[#4E5D57] dark:text-[#9EB0A8] mb-1.5"
            >
              Frequency
            </label>
            <select
              id="notif-frequency"
              value={profile.notificationFrequency}
              onChange={async (e) => {
                await onUpdatePreferences({
                  notificationFrequency: e.target.value as NotificationFrequency,
                });
                flashSaved();
              }}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#C8D2C9] dark:border-[#2E4239] bg-[#F8F7F2] dark:bg-[#0E1512] text-[#14201C] dark:text-[#EEF3F0] focus:border-[#174C3C] dark:focus:border-[#E9B949] focus:outline-none"
            >
              <option value="daily">Every day</option>
              <option value="weekdays">Weekdays (Mon–Fri)</option>
              <option value="weekends">Weekends (Sat–Sun)</option>
            </select>
          </div>
        </div>

        <div className="pt-4 border-t border-[#E6EBE6] dark:border-[#21312A] flex flex-wrap items-center justify-between gap-4">
          <label className="inline-flex items-center gap-2.5 text-sm text-[#14201C] dark:text-[#EEF3F0] cursor-pointer">
            <input
              type="checkbox"
              checked={profile.eveningReviewEnabled}
              onChange={async (e) => {
                await onUpdatePreferences({ eveningReviewEnabled: e.target.checked });
                flashSaved();
              }}
              className="rounded border-[#C8D2C9] accent-[#174C3C]"
            />
            Optional evening knowledge review
          </label>
          <input
            type="time"
            aria-label="Evening review time"
            disabled={!profile.eveningReviewEnabled}
            value={profile.eveningReviewTime}
            onChange={async (e) => {
              await onUpdatePreferences({ eveningReviewTime: e.target.value || '20:00' });
              flashSaved();
            }}
            className="px-3 py-1.5 text-sm rounded-lg border border-[#C8D2C9] dark:border-[#2E4239] bg-[#F8F7F2] dark:bg-[#0E1512] text-[#14201C] dark:text-[#EEF3F0] tabular-nums disabled:opacity-45"
          />
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={handlePreviewNotification}
            className="kv-btn-secondary group inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg cursor-pointer"
          >
            <span key={bellRingKey} className={bellRingKey > 0 ? 'inline-flex kv-bell-ring' : 'inline-flex'}>
              <Bell className="w-3.5 h-3.5" />
            </span>
            Send test notification
          </button>
        </div>
      </section>

      {/* Preferred Categories & Learning Goal */}
      <section className="border border-[#DCE2DC] dark:border-[#24342D] bg-white dark:bg-[#141F1B] rounded-xl p-6 space-y-6 transition-shadow duration-300 hover:shadow-[var(--kv-card-shadow-hover)]">
        <div>
          <h2 className="font-serif text-xl font-medium text-[#14201C] dark:text-[#EEF3F0] mb-1">
            Preferred Discovery Categories
          </h2>
          <p className="text-xs text-[#4E5D57] dark:text-[#9EB0A8]">
            English Language & Linguistics remains prioritized alongside the fields you select below.
          </p>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {CATEGORIES.map((cat) => {
            const selected = profile.preferredCategories.includes(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => toggleCategory(cat.id)}
                className={`text-left px-4 py-3 text-sm rounded-lg border transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer flex items-center justify-between gap-2 ${
                  selected
                    ? 'border-[#174C3C] dark:border-[#E9B949] bg-[#DDE9DF]/80 dark:bg-[#1D2E27] text-[#174C3C] dark:text-[#E9B949] font-medium'
                    : 'border-[#DCE2DC] dark:border-[#24342D] text-[#3F4E48] dark:text-[#C4D3CB] hover:bg-[#F0F6F1] dark:hover:bg-[#192822] hover:border-[#174C3C]/50 dark:hover:border-[#6CC39F]/50'
                }`}
              >
                <span className="truncate">
                  {cat.letter}. {cat.shortName}
                </span>
                {selected && <Check className="w-4 h-4 shrink-0" />}
              </button>
            );
          })}
        </div>

        <div className="pt-4 border-t border-[#E6EBE6] dark:border-[#21312A]">
          <p className="text-xs font-medium text-[#4E5D57] dark:text-[#9EB0A8] mb-3">
            Daily learning goal
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            {(
              [
                { id: '1_daily', label: '1 discovery / day' },
                { id: '2_deep', label: '2 discoveries / day' },
                { id: '3_explorer', label: '3 discoveries / day' },
              ] as { id: DailyGoal; label: string }[]
            ).map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={async () => {
                  await onUpdatePreferences({ dailyGoal: g.id });
                  flashSaved();
                }}
                className={`py-2.5 px-3 text-xs font-medium rounded-lg border transition-all duration-200 active:scale-95 cursor-pointer ${
                  profile.dailyGoal === g.id
                    ? 'border-[#174C3C] dark:border-[#E9B949] bg-[#DDE9DF]/80 dark:bg-[#1D2E27] text-[#174C3C] dark:text-[#E9B949]'
                    : 'border-[#DCE2DC] dark:border-[#24342D] text-[#3F4E48] dark:text-[#C4D3CB] hover:bg-[#F0F6F1] dark:hover:bg-[#192822]'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Documentation */}
      <section className="kv-discovery-card group border rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-xl font-medium text-[#14201C] dark:text-[#EEF3F0]">
            Project Documentation
          </h2>
          <p className="text-xs text-[#4E5D57] dark:text-[#9EB0A8] mt-1">
            Download the KNOWVERSE overview, architecture, API routes, and local setup guide.
          </p>
        </div>
        <a
          href="/api/readme/download"
          download="README.md"
          className="kv-btn-secondary group/btn inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5 transition-transform duration-200 group-hover/btn:translate-y-0.5" />
          Download README.md
        </a>
      </section>
    </div>
  );
}
