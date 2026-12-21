import { useState, useEffect } from 'react';
import {
  LogIn,
  LogOut,
  Check,
  SlidersHorizontal,
  Cloud,
  User as UserIcon,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import type { UserProfile } from '../types';

interface AccountViewProps {
  profile: UserProfile;
  isAuthenticated: boolean;
  completedCount: number;
  savedCount: number;
  quizzesPassedCount: number;
  onUpdateDisplayName: (displayName: string) => Promise<void>;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenSettings: () => void;
  onOpenLearning: () => void;
  onOpenDashboard: () => void;
}

export function AccountView({
  profile,
  isAuthenticated,
  completedCount,
  savedCount,
  quizzesPassedCount,
  onUpdateDisplayName,
  onSignIn,
  onSignOut,
  onOpenSettings,
  onOpenLearning,
  onOpenDashboard,
}: AccountViewProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    setDisplayName(profile.displayName);
  }, [profile.displayName]);

  const handleSaveName = async () => {
    const trimmed = displayName.trim();
    if (!trimmed) return;
    setSaving(true);
    try {
      await onUpdateDisplayName(trimmed);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  const handleSignInClick = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await onSignIn();
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Unable to sign in with Google right now. Please try again.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-8">
      <header className="border-b border-[#DCE2DC] dark:border-[#24342D] pb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-[#174C3C] dark:text-[#7FD1AE] mb-1.5">
            Profile & Cloud Sync
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#14201C] dark:text-[#EEF3F0]">
            Account
          </h1>
        </div>
        {savedNotice && (
          <span className="kv-dropdown-in inline-flex items-center gap-1.5 text-xs font-medium text-[#174C3C] dark:text-[#7FD1AE]">
            <Check className="w-4 h-4" />
            Profile updated
          </span>
        )}
      </header>

      {/* Profile Identity Card */}
      <section className="border border-[#DCE2DC] dark:border-[#24342D] bg-white dark:bg-[#141F1B] rounded-xl p-6 sm:p-8 space-y-6 transition-shadow duration-300 hover:shadow-[var(--kv-card-shadow-hover)]">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            {profile.photoURL && /^https:\/\//i.test(profile.photoURL) ? (
              <img
                src={profile.photoURL}
                alt={profile.displayName}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-full object-cover border border-[#DCE2DC] dark:border-[#24342D] shrink-0 transition-transform duration-300 hover:scale-105"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-[#DDE9DF] dark:bg-[#1D2E27] text-[#174C3C] dark:text-[#7FD1AE] flex items-center justify-center shrink-0">
                <UserIcon className="w-6 h-6" />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="font-serif text-2xl font-medium text-[#14201C] dark:text-[#EEF3F0] truncate">
                {isAuthenticated ? profile.displayName : 'Guest Reader'}
              </h2>
              <p className="text-sm text-[#4E5D57] dark:text-[#9EB0A8] truncate mt-0.5">
                {isAuthenticated
                  ? profile.email
                  : 'Currently storing progress locally in this browser.'}
              </p>
            </div>
          </div>

          {isAuthenticated ? (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onOpenDashboard}
                className="kv-btn-primary group inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap"
              >
                Dashboard
                <ArrowRight className="w-3.5 h-3.5 kv-arrow-right" />
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="kv-btn-secondary inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-4 h-4" />
                Sign out
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleSignInClick}
              disabled={signingIn}
              className="kv-btn-primary group inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap"
            >
              {signingIn ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LogIn className="w-4 h-4 kv-arrow-right" />
              )}
              {signingIn ? 'Signing in...' : 'Sign in with Google'}
            </button>
          )}
        </div>

        {authError && !isAuthenticated && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-[#FEF2F2] dark:bg-[#2C1616] border border-[#FECACA] dark:border-[#5C2323] text-xs leading-relaxed text-[#991B1B] dark:text-[#FECACA]"
          >
            {authError}
          </div>
        )}

        <div className="pt-5 border-t border-[#E6EBE6] dark:border-[#21312A] flex items-start gap-2.5 text-xs text-[#4E5D57] dark:text-[#9EB0A8] leading-relaxed">
          <Cloud className="w-4 h-4 shrink-0 mt-0.5 text-[#174C3C] dark:text-[#7FD1AE]" />
          <p>
            {isAuthenticated
              ? 'Your reading streak, saved concepts, study notes, quizzes, and flashcards are backed up automatically to Cloud Firestore.'
              : 'Sign in with Google anytime to back up your streak, notes, saved concepts, and flashcards across devices.'}
          </p>
        </div>

        {isAuthenticated && (
          <div className="pt-5 border-t border-[#E6EBE6] dark:border-[#21312A] flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[220px]">
              <label
                htmlFor="account-display-name"
                className="block text-xs font-medium text-[#4E5D57] dark:text-[#9EB0A8] mb-1.5"
              >
                Display name
              </label>
              <input
                id="account-display-name"
                type="text"
                maxLength={100}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveName();
                }}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C8D2C9] dark:border-[#2E4239] bg-[#F8F7F2] dark:bg-[#0E1512] text-[#14201C] dark:text-[#EEF3F0] focus:outline-none focus:border-[#174C3C] dark:focus:border-[#E9B949] transition-colors"
              />
            </div>
            <button
              type="button"
              onClick={handleSaveName}
              disabled={saving || !displayName.trim()}
              className="kv-btn-secondary px-4 py-2.5 text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap"
            >
              {saving ? 'Saving...' : 'Save name'}
            </button>
          </div>
        )}
      </section>

      {/* Account Summary Metrics */}
      <section className="grid grid-cols-3 gap-4 sm:gap-6">
        {[
          { label: 'Read', value: completedCount },
          { label: 'Quizzes passed', value: quizzesPassedCount },
          { label: 'Saved', value: savedCount },
        ].map((metric) => (
          <button
            key={metric.label}
            type="button"
            onClick={onOpenLearning}
            className="kv-discovery-card group text-left border rounded-xl p-5 cursor-pointer"
          >
            <p className="text-xs text-[#4E5D57] dark:text-[#9EB0A8] mb-1">{metric.label}</p>
            <p className="font-serif text-2xl sm:text-3xl font-medium text-[#14201C] dark:text-[#EEF3F0] tabular-nums group-hover:text-[#174C3C] dark:group-hover:text-[#7FD1AE] transition-colors">
              {metric.value}
            </p>
          </button>
        ))}
      </section>

      {/* Helpful Link to Settings */}
      <section className="kv-discovery-card group border rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <SlidersHorizontal className="w-5 h-5 text-[#174C3C] dark:text-[#7FD1AE] mt-0.5 shrink-0 transition-transform duration-300 group-hover:rotate-12" />
          <div>
            <h3 className="font-serif text-lg font-medium text-[#14201C] dark:text-[#EEF3F0]">
              Looking for theme, reminders, or interests?
            </h3>
            <p className="text-xs text-[#4E5D57] dark:text-[#9EB0A8] mt-0.5">
              Customize light/dark mode, daily notification times, preferred topics, and learning goals in Settings.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenSettings}
          className="kv-btn-secondary group/btn inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap"
        >
          Open Settings
          <ArrowRight className="w-3.5 h-3.5 kv-arrow-right" />
        </button>
      </section>
    </div>
  );
}
