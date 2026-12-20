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
      <header className="border-b border-[#E4E7EC] dark:border-[#262D38] pb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-[#525B6B] dark:text-[#9BA3B0] mb-1.5">
            App Preferences
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#111827] dark:text-[#F0F2F5]">
            Settings
          </h1>
          <p className="text-sm text-[#525B6B] dark:text-[#9BA3B0] mt-1.5">
            Personalize appearance, daily reminders, preferred subjects, and reading goals.
          </p>
        </div>
        {savedNotice && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E] dark:text-[#5EEAD4]">
            <Check className="w-4 h-4" />
            Changes saved
          </span>
        )}
      </header>

      {/* Appearance */}
      <section className="border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] rounded-xl p-6 space-y-4">
        <h2 className="font-serif text-xl font-medium text-[#111827] dark:text-[#F0F2F5]">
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
                className={`flex items-center justify-center gap-2 py-3 text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? 'border-[#1E3A8A] dark:border-[#60A5FA] bg-[#EFF6FF] dark:bg-[#162338] text-[#1E3A8A] dark:text-[#BFDBFE]'
                    : 'border-[#E4E7EC] dark:border-[#262D38] text-[#424B5A] dark:text-[#C5CCD6] hover:bg-[#F8F9FB] dark:hover:bg-[#1C222B]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Daily Notifications & Reminders */}
      <section className="border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl font-medium text-[#111827] dark:text-[#F0F2F5]">
              Daily Discovery Reminders
            </h2>
            <p className="text-xs text-[#525B6B] dark:text-[#9BA3B0] mt-1 max-w-md">
              Receive a gentle local reminder (default 7:00 AM) that links straight to the day’s concept.
            </p>
          </div>
          <button
            type="button"
            onClick={handleEnableNotifications}
            disabled={enabling}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 ${
              profile.notificationEnabled
                ? 'bg-[#0F766E] text-white hover:bg-[#0D625B]'
                : 'bg-[#1E3A8A] text-white hover:bg-[#172E6E]'
            }`}
          >
            {enabling ? 'Enabling...' : profile.notificationEnabled ? 'Reminders on' : 'Enable reminders'}
          </button>
        </div>

        {reminderError && (
          <p className="text-xs text-[#991B1B] dark:text-[#FECACA] bg-[#FEF2F2] dark:bg-[#2C1616] border border-[#FECACA] dark:border-[#5C2323] p-3 rounded-lg">
            {reminderError}
          </p>
        )}

        {reminderStatus && (
          <p className="text-xs text-[#1E3A8A] dark:text-[#BFDBFE] bg-[#EFF6FF] dark:bg-[#162338] border border-[#DBEAFE] dark:border-[#243B61] p-3 rounded-lg">
            {reminderStatus}
          </p>
        )}

        {profile.notificationEnabled && permission !== 'granted' && !reminderStatus && (
          <p className="text-xs text-[#525B6B] dark:text-[#9BA3B0] bg-[#F8F9FB] dark:bg-[#0D1117] border border-[#E4E7EC] dark:border-[#262D38] p-3 rounded-lg">
            Active in-app reminder mode.{' '}
            {embedded
              ? 'Browser pop-up alerts are restricted inside embedded previews — open the app in a separate browser tab for system alerts.'
              : permission === 'denied'
                ? 'Allow notifications in your browser site settings if you also want system alerts.'
                : 'Browser alerts are unavailable in this browser, so reminders will appear inside KNOWVERSE.'}
          </p>
        )}

        {!profile.notificationEnabled && permission === 'denied' && !reminderStatus && (
          <p className="text-xs text-[#525B6B] dark:text-[#9BA3B0] bg-[#F8F9FB] dark:bg-[#0D1117] border border-[#E4E7EC] dark:border-[#262D38] p-3 rounded-lg">
            System browser notifications are blocked in this window, but tapping <span className="font-medium text-[#111827] dark:text-[#F0F2F5]">Enable reminders</span> will still turn on in-app reminders right inside KNOWVERSE.
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="notif-time"
              className="block text-xs font-medium text-[#525B6B] dark:text-[#9BA3B0] mb-1.5"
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
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#D0D5DD] dark:border-[#303846] bg-[#F8F9FB] dark:bg-[#0D1117] text-[#111827] dark:text-[#F0F2F5] tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="notif-frequency"
              className="block text-xs font-medium text-[#525B6B] dark:text-[#9BA3B0] mb-1.5"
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
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#D0D5DD] dark:border-[#303846] bg-[#F8F9FB] dark:bg-[#0D1117] text-[#111827] dark:text-[#F0F2F5]"
            >
              <option value="daily">Every day</option>
              <option value="weekdays">Weekdays (Mon–Fri)</option>
              <option value="weekends">Weekends (Sat–Sun)</option>
            </select>
          </div>
        </div>

        <div className="pt-4 border-t border-[#ECEFF3] dark:border-[#232A35] flex flex-wrap items-center justify-between gap-4">
          <label className="inline-flex items-center gap-2.5 text-sm text-[#111827] dark:text-[#F0F2F5] cursor-pointer">
            <input
              type="checkbox"
              checked={profile.eveningReviewEnabled}
              onChange={async (e) => {
                await onUpdatePreferences({ eveningReviewEnabled: e.target.checked });
                flashSaved();
              }}
              className="rounded border-[#D0D5DD] accent-[#1E3A8A]"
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
            className="px-3 py-1.5 text-sm rounded-lg border border-[#D0D5DD] dark:border-[#303846] bg-[#F8F9FB] dark:bg-[#0D1117] text-[#111827] dark:text-[#F0F2F5] tabular-nums disabled:opacity-45"
          />
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={handlePreviewNotification}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#D0D5DD] dark:border-[#303846] text-[#111827] dark:text-[#F0F2F5] hover:bg-[#F2F4F7] dark:hover:bg-[#1F2630] cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5" />
            Send test notification
          </button>
        </div>
      </section>

      {/* Preferred Categories & Learning Goal */}
      <section className="border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] rounded-xl p-6 space-y-6">
        <div>
          <h2 className="font-serif text-xl font-medium text-[#111827] dark:text-[#F0F2F5] mb-1">
            Preferred Discovery Categories
          </h2>
          <p className="text-xs text-[#525B6B] dark:text-[#9BA3B0]">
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
                className={`text-left px-4 py-3 text-sm rounded-lg border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                  selected
                    ? 'border-[#1E3A8A] dark:border-[#60A5FA] bg-[#EFF6FF] dark:bg-[#162338] text-[#1E3A8A] dark:text-[#BFDBFE] font-medium'
                    : 'border-[#E4E7EC] dark:border-[#262D38] text-[#424B5A] dark:text-[#C5CCD6] hover:bg-[#F8F9FB] dark:hover:bg-[#1C222B]'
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

        <div className="pt-4 border-t border-[#ECEFF3] dark:border-[#232A35]">
          <p className="text-xs font-medium text-[#525B6B] dark:text-[#9BA3B0] mb-3">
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
                className={`py-2.5 px-3 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                  profile.dailyGoal === g.id
                    ? 'border-[#1E3A8A] dark:border-[#60A5FA] bg-[#EFF6FF] dark:bg-[#162338] text-[#1E3A8A] dark:text-[#BFDBFE]'
                    : 'border-[#E4E7EC] dark:border-[#262D38] text-[#424B5A] dark:text-[#C5CCD6]'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Documentation */}
      <section className="border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-xl font-medium text-[#111827] dark:text-[#F0F2F5]">
            Project Documentation
          </h2>
          <p className="text-xs text-[#525B6B] dark:text-[#9BA3B0] mt-1">
            Download the KNOWVERSE overview, architecture, API routes, and local setup guide.
          </p>
        </div>
        <a
          href="/api/readme/download"
          download="README.md"
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg border border-[#D0D5DD] dark:border-[#303846] text-[#111827] dark:text-[#F0F2F5] hover:bg-[#F2F4F7] dark:hover:bg-[#1F2630] transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Download README.md
        </a>
      </section>
    </div>
  );
}
