import { useState, useEffect } from 'react';
import {
  LogIn,
  LogOut,
  Check,
  SlidersHorizontal,
  Cloud,
  User as UserIcon,
  Loader2,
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
      <header className="border-b border-[#E4E7EC] dark:border-[#262D38] pb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-[#525B6B] dark:text-[#9BA3B0] mb-1.5">
            Profile & Cloud Sync
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#111827] dark:text-[#F0F2F5]">
            Account
          </h1>
        </div>
        {savedNotice && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E] dark:text-[#5EEAD4]">
            <Check className="w-4 h-4" />
            Profile updated
          </span>
        )}
      </header>

      {/* Profile Identity Card */}
      <section className="border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            {profile.photoURL && /^https:\/\//i.test(profile.photoURL) ? (
              <img
                src={profile.photoURL}
                alt={profile.displayName}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-full object-cover border border-[#E4E7EC] dark:border-[#262D38] shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-[#EEF1F5] dark:bg-[#1C222B] text-[#525B6B] dark:text-[#9BA3B0] flex items-center justify-center shrink-0">
                <UserIcon className="w-6 h-6" />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="font-serif text-2xl font-medium text-[#111827] dark:text-[#F0F2F5] truncate">
                {isAuthenticated ? profile.displayName : 'Guest Reader'}
              </h2>
              <p className="text-sm text-[#525B6B] dark:text-[#9BA3B0] truncate mt-0.5">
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
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172E6E] cursor-pointer whitespace-nowrap"
              >
                Dashboard
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-[#D0D5DD] dark:border-[#303846] text-[#111827] dark:text-[#F0F2F5] hover:bg-[#F2F4F7] dark:hover:bg-[#1F2630] cursor-pointer whitespace-nowrap"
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
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172E6E] disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {signingIn ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LogIn className="w-4 h-4" />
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

        <div className="pt-5 border-t border-[#ECEFF3] dark:border-[#232A35] flex items-start gap-2.5 text-xs text-[#525B6B] dark:text-[#9BA3B0] leading-relaxed">
          <Cloud className="w-4 h-4 shrink-0 mt-0.5 text-[#1E3A8A] dark:text-[#93C5FD]" />
          <p>
            {isAuthenticated
              ? 'Your reading streak, saved concepts, study notes, quizzes, and flashcards are backed up automatically to Cloud Firestore.'
              : 'Sign in with Google anytime to back up your streak, notes, saved concepts, and flashcards across devices.'}
          </p>
        </div>

        {isAuthenticated && (
          <div className="pt-5 border-t border-[#ECEFF3] dark:border-[#232A35] flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[220px]">
              <label
                htmlFor="account-display-name"
                className="block text-xs font-medium text-[#525B6B] dark:text-[#9BA3B0] mb-1.5"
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
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#D0D5DD] dark:border-[#303846] bg-[#F8F9FB] dark:bg-[#0D1117] text-[#111827] dark:text-[#F0F2F5] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
              />
            </div>
            <button
              type="button"
              onClick={handleSaveName}
              disabled={saving || !displayName.trim()}
              className="px-4 py-2.5 text-sm font-medium rounded-lg border border-[#D0D5DD] dark:border-[#303846] text-[#111827] dark:text-[#F0F2F5] hover:bg-[#F2F4F7] dark:hover:bg-[#1F2630] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {saving ? 'Saving...' : 'Save name'}
            </button>
          </div>
        )}
      </section>

      {/* Account Summary Metrics */}
      <section className="grid grid-cols-3 gap-4 sm:gap-6">
        <button
          type="button"
          onClick={onOpenLearning}
          className="text-left border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] hover:border-[#98A2B3] dark:hover:border-[#4A5568] rounded-xl p-5 transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#525B6B] dark:text-[#9BA3B0] mb-1">Read</p>
          <p className="font-serif text-2xl sm:text-3xl font-medium text-[#111827] dark:text-[#F0F2F5] tabular-nums">
            {completedCount}
          </p>
        </button>
        <button
          type="button"
          onClick={onOpenLearning}
          className="text-left border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] hover:border-[#98A2B3] dark:hover:border-[#4A5568] rounded-xl p-5 transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#525B6B] dark:text-[#9BA3B0] mb-1">Quizzes passed</p>
          <p className="font-serif text-2xl sm:text-3xl font-medium text-[#111827] dark:text-[#F0F2F5] tabular-nums">
            {quizzesPassedCount}
          </p>
        </button>
        <button
          type="button"
          onClick={onOpenLearning}
          className="text-left border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] hover:border-[#98A2B3] dark:hover:border-[#4A5568] rounded-xl p-5 transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#525B6B] dark:text-[#9BA3B0] mb-1">Saved</p>
          <p className="font-serif text-2xl sm:text-3xl font-medium text-[#111827] dark:text-[#F0F2F5] tabular-nums">
            {savedCount}
          </p>
        </button>
      </section>

      {/* Helpful Link to Settings */}
      <section className="border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <SlidersHorizontal className="w-5 h-5 text-[#525B6B] dark:text-[#9BA3B0] mt-0.5 shrink-0" />
          <div>
            <h3 className="font-serif text-lg font-medium text-[#111827] dark:text-[#F0F2F5]">
              Looking for theme, reminders, or interests?
            </h3>
            <p className="text-xs text-[#525B6B] dark:text-[#9BA3B0] mt-0.5">
              Customize light/dark mode, daily notification times, preferred topics, and learning goals in Settings.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenSettings}
          className="px-4 py-2 text-sm font-medium rounded-lg border border-[#D0D5DD] dark:border-[#303846] text-[#111827] dark:text-[#F0F2F5] hover:bg-[#F2F4F7] dark:hover:bg-[#1F2630] cursor-pointer whitespace-nowrap"
        >
          Open Settings
        </button>
      </section>
    </div>
  );
}
