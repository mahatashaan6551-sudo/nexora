import React, { useState, useEffect } from 'react';
import {
  ActiveTab,
  AppPreferences,
  LearningPersonalization,
  LearningStyleOption,
  NotificationCategory,
  NotificationPreferences,
  ProgressState,
  UserProfile,
} from '../types';
import {
  AVAILABLE_INTERESTS,
  clearAllLocalNexoraData,
} from '../lib/userPreferences';
import { calculateLevel } from '../lib/progressTracker';
import { NOTIFICATION_CATEGORY_LABELS } from '../lib/notifications';
import {
  AVATAR_COLORS,
  AVATAR_OPTIONS,
  AvatarBadge,
} from '../components/AvatarBadge';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { User as SupabaseUser } from '@supabase/supabase-js';
import {
  Accessibility,
  AlertTriangle,
  Bell,
  Brain,
  CheckCircle2,
  Cloud,
  FileText,
  Globe,
  HardDrive,
  Info,
  Lock,
  LogOut,
  Moon,
  Palette,
  Plus,
  Save,
  Shield,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  User,
  UserPlus,
  X,
} from 'lucide-react';

interface SettingsProps {
  user: SupabaseUser | null;
  isGuest: boolean;
  isCloudSynced: boolean;
  userProfile: UserProfile;
  onUpdateProfile: (profile: UserProfile) => void;
  appPrefs: AppPreferences;
  onUpdateAppPrefs: (prefs: AppPreferences) => void;
  learningPrefs: LearningPersonalization;
  onUpdateLearningPrefs: (prefs: LearningPersonalization) => void;
  notifPrefs: NotificationPreferences;
  onUpdateNotifPrefs: (prefs: NotificationPreferences) => void;
  progress: ProgressState;
  onLogout: () => void;
  onOpenAuth: () => void;
  onClearLocalData: () => void;
  onOpenLegal: (doc: 'about' | 'privacy' | 'terms') => void;
  initialSection?: 'profile' | 'appearance' | 'ai' | 'notifications' | 'account';
  setActiveTab: (tab: ActiveTab) => void;
}

const LEARNING_STYLES: { id: LearningStyleOption; label: string; desc: string }[] = [
  { id: 'simple', label: 'Simple Explanations', desc: 'Clear, accessible language with minimal jargon' },
  { id: 'detailed', label: 'Detailed Explanations', desc: 'Deep, thorough explanations with full context' },
  { id: 'step-by-step', label: 'Step-by-Step Teaching', desc: 'Structured breakdown from basics to mastery' },
  { id: 'examples-first', label: 'Examples-First Teaching', desc: 'Starts with concrete real-world examples first' },
  { id: 'visual', label: 'Visual Learning Suggestions', desc: 'Uses spatial diagrams and mental imagery' },
  { id: 'practice', label: 'Practice-Oriented Learning', desc: 'Includes practice questions after concepts' },
];

export function Settings({
  user,
  isGuest,
  isCloudSynced,
  userProfile,
  onUpdateProfile,
  appPrefs,
  onUpdateAppPrefs,
  learningPrefs,
  onUpdateLearningPrefs,
  notifPrefs,
  onUpdateNotifPrefs,
  progress,
  onLogout,
  onOpenAuth,
  onClearLocalData,
  onOpenLegal,
  initialSection,
  setActiveTab,
}: SettingsProps) {
  const [activeSection, setActiveSection] = useState<
    'profile' | 'appearance' | 'ai' | 'notifications' | 'account'
  >(initialSection || 'profile');

  useEffect(() => {
    if (initialSection) setActiveSection(initialSection);
  }, [initialSection]);

  // Draft profile for preview before saving
  const [draftProfile, setDraftProfile] = useState<UserProfile>(userProfile);
  const [newGoalInput, setNewGoalInput] = useState('');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [browserPermissionMsg, setBrowserPermissionMsg] = useState<string | null>(null);

  useEffect(() => {
    setDraftProfile(userProfile);
  }, [userProfile]);

  const levelInfo = calculateLevel(progress.xp);
  const unlockedBadgesCount = Object.keys(progress.unlockedAchievements).length;

  const showToast = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner(null), 3200);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (PNG, JPG, WEBP).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast('Profile image must be smaller than 2MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraftProfile((prev) => ({ ...prev, customAvatarDataUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleToggleInterest = (interest: string) => {
    setDraftProfile((prev) => {
      const exists = prev.interests.includes(interest);
      return {
        ...prev,
        interests: exists
          ? prev.interests.filter((i) => i !== interest)
          : [...prev.interests, interest],
      };
    });
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      ...draftProfile,
      displayName: draftProfile.displayName.trim() || 'Scholar',
      username: draftProfile.username.trim().replace(/\s+/g, '_').toLowerCase() || 'scholar',
    });
    showToast(
      isCloudSynced
        ? 'Profile saved and synchronized to your account.'
        : 'Profile saved locally in your browser.'
    );
  };

  const handleRequestBrowserPermission = async () => {
    setBrowserPermissionMsg(null);
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setBrowserPermissionMsg('Browser notifications are not supported on this browser.');
      return;
    }

    if (Notification.permission === 'denied') {
      setBrowserPermissionMsg(
        'Browser notifications are blocked in site settings. Re-enable permission in your browser settings to allow alerts.'
      );
      onUpdateNotifPrefs({ ...notifPrefs, browserNotificationsEnabled: false });
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        onUpdateNotifPrefs({ ...notifPrefs, browserNotificationsEnabled: true });
        setBrowserPermissionMsg('Browser notifications enabled.');
      } else {
        onUpdateNotifPrefs({ ...notifPrefs, browserNotificationsEnabled: false });
        setBrowserPermissionMsg('Notification permission was not granted.');
      }
    } catch {
      setBrowserPermissionMsg('Could not request browser notification permission.');
    }
  };

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const g = newGoalInput.trim();
    if (!g) return;
    if (!learningPrefs.learningGoals.includes(g)) {
      onUpdateLearningPrefs({
        ...learningPrefs,
        learningGoals: [...learningPrefs.learningGoals, g],
      });
    }
    setNewGoalInput('');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/60 border border-white/10 rounded-3xl p-6 backdrop-blur-xl shadow-xl">
        <div className="flex items-center gap-4">
          <AvatarBadge profile={draftProfile} size="md" />
          <div>
            <h1 className="text-2xl font-bold text-white">Profile, Settings & Personalization</h1>
            <p className="text-sm text-slate-400">
              Customize your avatar, theme, AI teaching style, reminders, and privacy controls.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono px-3 py-1.5 rounded-xl bg-slate-950 border border-white/10 self-start sm:self-center">
          {isCloudSynced ? (
            <>
              <Cloud className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-300">Cloud Synced</span>
            </>
          ) : (
            <>
              <HardDrive className="w-3.5 h-3.5 text-blue-400" />
              <span className="text-blue-300">Local Storage Mode</span>
            </>
          )}
        </div>
      </div>

      {statusBanner && (
        <div
          role="status"
          className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs sm:text-sm flex items-center gap-2.5"
        >
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{statusBanner}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 bg-slate-900/80 border border-white/10 rounded-2xl p-1.5 overflow-x-auto">
        {[
          { id: 'profile' as const, label: 'User Profile & Avatar', icon: User },
          { id: 'appearance' as const, label: 'Appearance & Access', icon: Palette },
          { id: 'ai' as const, label: 'AI Personalization', icon: Brain },
          { id: 'notifications' as const, label: 'Notifications', icon: Bell },
          { id: 'account' as const, label: 'Account & Privacy', icon: Shield },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSection(tab.id)}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition flex items-center gap-2 whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/25'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SECTION 1: USER PROFILE & AVATAR CUSTOMIZATION */}
      {activeSection === 'profile' && (
        <form onSubmit={handleSaveProfile} className="space-y-8">
          {/* Stats Overview Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-4">
              <p className="text-[11px] font-mono text-slate-400">Learning Level</p>
              <p className="text-xl font-bold text-white font-mono mt-1">
                Lvl {levelInfo.level}
              </p>
              <p className="text-[11px] text-blue-400 truncate">{levelInfo.rankTitle}</p>
            </div>
            <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-4">
              <p className="text-[11px] font-mono text-slate-400">Verified XP</p>
              <p className="text-xl font-bold text-blue-400 font-mono mt-1">{progress.xp} XP</p>
              <p className="text-[11px] text-slate-400">{levelInfo.xpForNextLevel} XP to next</p>
            </div>
            <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-4">
              <p className="text-[11px] font-mono text-slate-400">Badges Unlocked</p>
              <p className="text-xl font-bold text-amber-400 font-mono mt-1">
                {unlockedBadgesCount}
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('missions')}
                className="text-[11px] text-amber-300 hover:underline"
              >
                View badges
              </button>
            </div>
            <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-4">
              <p className="text-[11px] font-mono text-slate-400">Completed Activities</p>
              <p className="text-xl font-bold text-emerald-400 font-mono mt-1">
                {progress.totals.aiTutorSessions +
                  progress.totals.quizzesCompleted +
                  progress.totals.studyTasksCompleted +
                  progress.totals.articlesRead}
              </p>
              <p className="text-[11px] text-slate-400">Across all modules</p>
            </div>
          </div>

          {/* Avatar Live Preview & Customization */}
          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 sm:p-8 backdrop-blur-xl space-y-6 shadow-xl">
            <h2 className="text-lg font-bold text-white">Avatar Customization & Preview</h2>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 p-5 rounded-2xl bg-slate-950/70 border border-white/10">
              <AvatarBadge profile={draftProfile} size="lg" />
              <div className="space-y-2 flex-1">
                <p className="text-base font-bold text-white">{draftProfile.displayName || 'Scholar'}</p>
                <p className="text-xs font-mono text-blue-400">@{draftProfile.username || 'scholar'}</p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <label className="cursor-pointer px-3.5 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-xs font-semibold text-blue-300 flex items-center gap-1.5 transition">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                  </label>
                  {draftProfile.customAvatarDataUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraftProfile((prev) => ({ ...prev, customAvatarDataUrl: undefined }))
                      }
                      className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-slate-300 transition"
                    >
                      Use Built-in Avatar
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="block text-xs font-mono uppercase text-slate-400">
                  Built-in Futuristic Avatars
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {AVATAR_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const selected =
                      !draftProfile.customAvatarDataUrl && draftProfile.avatarId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setDraftProfile((prev) => ({
                            ...prev,
                            avatarId: opt.id,
                            customAvatarDataUrl: undefined,
                          }))
                        }
                        className={`p-3 rounded-xl border text-xs font-medium flex flex-col items-center gap-1.5 transition ${
                          selected
                            ? 'bg-blue-600/25 border-blue-500 text-white'
                            : 'bg-slate-950 border-white/10 text-slate-400 hover:text-white'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-mono uppercase text-slate-400">
                  Avatar Glow Color
                </label>
                <div className="grid grid-cols-1 gap-2">
                  {AVATAR_COLORS.map((c) => {
                    const selected = draftProfile.avatarColor === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() =>
                          setDraftProfile((prev) => ({ ...prev, avatarColor: c.id }))
                        }
                        className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between transition ${
                          selected
                            ? 'bg-white/10 border-blue-500 text-white'
                            : 'bg-slate-950 border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <span className={`w-4 h-4 rounded-full ${c.swatch}`} />
                          <span>{c.label}</span>
                        </span>
                        {selected && <CheckCircle2 className="w-4 h-4 text-blue-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Profile Details & Interests */}
          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 sm:p-8 backdrop-blur-xl space-y-6 shadow-xl">
            <h2 className="text-lg font-bold text-white">Profile Details & Learning Interests</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="profile-display-name"
                  className="block text-xs font-mono uppercase text-slate-400 mb-1.5"
                >
                  Display Name
                </label>
                <input
                  id="profile-display-name"
                  type="text"
                  value={draftProfile.displayName}
                  onChange={(e) =>
                    setDraftProfile((prev) => ({ ...prev, displayName: e.target.value }))
                  }
                  className="w-full bg-slate-950 border border-white/15 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-username"
                  className="block text-xs font-mono uppercase text-slate-400 mb-1.5"
                >
                  Username
                </label>
                <input
                  id="profile-username"
                  type="text"
                  value={draftProfile.username}
                  onChange={(e) =>
                    setDraftProfile((prev) => ({ ...prev, username: e.target.value }))
                  }
                  className="w-full bg-slate-950 border border-white/15 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="profile-email"
                  className="block text-xs font-mono uppercase text-slate-400 mb-1.5"
                >
                  Email {user ? '(Registered Account)' : '(Guest Label)'}
                </label>
                <input
                  id="profile-email"
                  type="email"
                  value={user?.email || draftProfile.email}
                  disabled={Boolean(user)}
                  onChange={(e) =>
                    setDraftProfile((prev) => ({ ...prev, email: e.target.value }))
                  }
                  className="w-full bg-slate-950 border border-white/15 rounded-xl px-4 py-3 text-sm text-white disabled:opacity-60 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="profile-bio"
                  className="block text-xs font-mono uppercase text-slate-400 mb-1.5"
                >
                  Short Bio
                </label>
                <textarea
                  id="profile-bio"
                  rows={3}
                  value={draftProfile.bio}
                  onChange={(e) =>
                    setDraftProfile((prev) => ({ ...prev, bio: e.target.value }))
                  }
                  placeholder="Share your study goals or topics you love..."
                  className="w-full bg-slate-950 border border-white/15 rounded-xl p-4 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <label className="block text-xs font-mono uppercase text-slate-400">
                Learning Interests (used to tailor recommendations when personalization is on)
              </label>
              <div className="flex flex-wrap gap-2">
                {AVAILABLE_INTERESTS.map((interest) => {
                  const selected = draftProfile.interests.includes(interest);
                  return (
                    <button
                      key={interest}
                      type="button"
                      onClick={() => handleToggleInterest(interest)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition ${
                        selected
                          ? 'bg-blue-600 text-white border-blue-500 shadow'
                          : 'bg-slate-950 border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {interest}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="px-7 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold rounded-2xl text-sm transition shadow-lg shadow-blue-600/30 flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>Save Profile Changes</span>
            </button>
          </div>
        </form>
      )}

      {/* SECTION 2: APPEARANCE, LANGUAGE & ACCESSIBILITY */}
      {activeSection === 'appearance' && (
        <div className="space-y-6">
          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 sm:p-8 backdrop-blur-xl space-y-6 shadow-xl">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Palette className="w-5 h-5 text-blue-400" /> Theme & Visual Preferences
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Theme Switch */}
              <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-white">Interface Theme</h3>
                  <p className="text-xs text-slate-400">Switch between Midnight Dark and Clean Light mode.</p>
                </div>
                <div className="flex items-center gap-1 bg-slate-900 border border-white/10 rounded-xl p-1">
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateAppPrefs({ ...appPrefs, theme: 'dark' });
                      showToast('Dark theme applied.');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                      appPrefs.theme === 'dark' ? 'bg-blue-600 text-white' : 'text-slate-400'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" /> Dark
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateAppPrefs({ ...appPrefs, theme: 'light' });
                      showToast('Light theme applied.');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                      appPrefs.theme === 'light' ? 'bg-blue-600 text-white' : 'text-slate-400'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" /> Light
                  </button>
                </div>
              </div>

              {/* Language */}
              <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 space-y-2">
                <label
                  htmlFor="pref-language"
                  className="text-sm font-semibold text-white flex items-center gap-2"
                >
                  <Globe className="w-4 h-4 text-indigo-400" /> Primary Language
                </label>
                <select
                  id="pref-language"
                  value={appPrefs.language}
                  onChange={(e) => {
                    onUpdateAppPrefs({
                      ...appPrefs,
                      language: e.target.value as AppPreferences['language'],
                    });
                    showToast(`Primary language set to ${e.target.value}.`);
                  }}
                  className="w-full bg-slate-900 border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="English">English</option>
                  <option value="Hindi">Hindi (हिंदी)</option>
                  <option value="Bengali">Bengali (বাংলা)</option>
                </select>
              </div>

              {/* Accent Color */}
              <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 space-y-2.5">
                <h3 className="text-sm font-semibold text-white">Accent Color</h3>
                <div className="grid grid-cols-4 gap-2">
                  {(['blue', 'violet', 'cyan', 'emerald'] as const).map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => {
                        onUpdateAppPrefs({ ...appPrefs, accentColor: color });
                        showToast(`Accent color updated to ${color}.`);
                      }}
                      className={`py-2 rounded-xl text-xs font-semibold capitalize border transition ${
                        appPrefs.accentColor === color
                          ? 'bg-blue-600/25 border-blue-500 text-white'
                          : 'bg-slate-900 border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dashboard Layout */}
              <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 space-y-2.5">
                <h3 className="text-sm font-semibold text-white">Dashboard Density</h3>
                <div className="grid grid-cols-2 gap-2">
                  {(['comfortable', 'compact'] as const).map((layout) => (
                    <button
                      key={layout}
                      type="button"
                      onClick={() => {
                        onUpdateAppPrefs({ ...appPrefs, dashboardLayout: layout });
                        showToast(`Dashboard layout set to ${layout}.`);
                      }}
                      className={`py-2 rounded-xl text-xs font-semibold capitalize border transition ${
                        appPrefs.dashboardLayout === layout
                          ? 'bg-blue-600/25 border-blue-500 text-white'
                          : 'bg-slate-900 border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      {layout}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Accessibility Controls */}
          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 sm:p-8 backdrop-blur-xl space-y-6 shadow-xl">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Accessibility className="w-5 h-5 text-violet-400" /> Accessibility & Motion
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 space-y-2.5">
                <h3 className="text-sm font-semibold text-white">Text Size</h3>
                <div className="grid grid-cols-3 gap-2">
                  {(['small', 'medium', 'large'] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => {
                        onUpdateAppPrefs({ ...appPrefs, textSize: sz });
                        showToast(`Text size set to ${sz}.`);
                      }}
                      className={`py-2 rounded-xl text-xs font-semibold capitalize border transition ${
                        appPrefs.textSize === sz
                          ? 'bg-violet-600/25 border-violet-500 text-white'
                          : 'bg-slate-900 border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-white">Reduced Motion</h3>
                  <p className="text-xs text-slate-400">
                    Minimize animations and transitions across the interface.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={appPrefs.reducedMotion}
                  aria-label="Toggle reduced motion"
                  onClick={() => {
                    onUpdateAppPrefs({ ...appPrefs, reducedMotion: !appPrefs.reducedMotion });
                    showToast(
                      !appPrefs.reducedMotion ? 'Reduced motion enabled.' : 'Animations restored.'
                    );
                  }}
                  className={`w-14 h-8 rounded-full transition p-1 shrink-0 ${
                    appPrefs.reducedMotion ? 'bg-violet-600' : 'bg-slate-700'
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-full bg-white transition transform ${
                      appPrefs.reducedMotion ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: AI PERSONALIZATION ENGINE SETTINGS */}
      {activeSection === 'ai' && (
        <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 sm:p-8 backdrop-blur-xl space-y-6 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-blue-400" /> Adaptive AI Personalization
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Customize how NEXORA AI Tutor, Voice Assistant, and Recommendations teach you.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={learningPrefs.enabled}
              onClick={() => {
                onUpdateLearningPrefs({ ...learningPrefs, enabled: !learningPrefs.enabled });
                showToast(
                  !learningPrefs.enabled
                    ? 'AI Personalization enabled.'
                    : 'AI Personalization paused.'
                );
              }}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                learningPrefs.enabled
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-slate-950 border-white/10 text-slate-400'
              }`}
            >
              {learningPrefs.enabled ? 'Personalization: Enabled' : 'Personalization: Disabled'}
            </button>
          </div>

          {/* Learning Style Selector */}
          <div className="space-y-3">
            <label className="block text-xs font-mono uppercase text-slate-400">
              Preferred Teaching & Explanation Style
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {LEARNING_STYLES.map((style) => {
                const selected = learningPrefs.learningStyle === style.id;
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => {
                      onUpdateLearningPrefs({ ...learningPrefs, learningStyle: style.id });
                      showToast(`Explanation style set to ${style.label}.`);
                    }}
                    className={`p-4 rounded-2xl border text-left transition space-y-1 ${
                      selected
                        ? 'bg-blue-600/20 border-blue-500 text-white shadow-lg'
                        : 'bg-slate-950 border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <p className="text-sm font-bold">{style.label}</p>
                    <p className="text-xs text-slate-400">{style.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Difficulty Level */}
          <div className="space-y-3">
            <label className="block text-xs font-mono uppercase text-slate-400">
              Target Explanation Difficulty
            </label>
            <div className="grid grid-cols-3 gap-3 max-w-lg">
              {(['Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => {
                    onUpdateLearningPrefs({ ...learningPrefs, difficultyLevel: lvl });
                    showToast(`Difficulty level set to ${lvl}.`);
                  }}
                  className={`py-2.5 rounded-xl text-xs font-semibold border transition ${
                    learningPrefs.difficultyLevel === lvl
                      ? 'bg-violet-600 text-white border-violet-500'
                      : 'bg-slate-950 border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          {/* Personal Learning Goals */}
          <div className="space-y-3 pt-2">
            <label className="block text-xs font-mono uppercase text-slate-400">
              Your Explicit Learning Goals
            </label>
            <form onSubmit={handleAddGoal} className="flex gap-2">
              <input
                type="text"
                value={newGoalInput}
                onChange={(e) => setNewGoalInput(e.target.value)}
                placeholder="e.g. Master calculus derivatives before exams"
                className="flex-1 bg-slate-950 border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Add
              </button>
            </form>

            <div className="flex flex-wrap gap-2">
              {learningPrefs.learningGoals.map((goal, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-slate-200"
                >
                  <span>{goal}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateLearningPrefs({
                        ...learningPrefs,
                        learningGoals: learningPrefs.learningGoals.filter((_, i) => i !== idx),
                      })
                    }
                    aria-label={`Remove goal ${goal}`}
                    className="text-slate-500 hover:text-rose-400"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 text-xs text-slate-300 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <span>
              Only your selected teaching style, difficulty, language, and academic interests are shared with Gemini AI when personalization is active. Personal identifiers like email or account credentials are never sent.
            </span>
          </div>
        </div>
      )}

      {/* SECTION 4: NOTIFICATION PREFERENCES */}
      {activeSection === 'notifications' && (
        <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 sm:p-8 backdrop-blur-xl space-y-6 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
            <div>
              <h2 className="text-lg font-bold text-white">Notification & Reminder Settings</h2>
              <p className="text-xs text-slate-400 mt-1">
                Choose which categories alert you, set quiet hours, and control browser alerts.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateNotifPrefs({ ...notifPrefs, enabled: !notifPrefs.enabled })
              }
              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                notifPrefs.enabled
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-slate-950 border-white/10 text-slate-400'
              }`}
            >
              {notifPrefs.enabled ? 'Notifications: On' : 'Notifications: Off'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Browser Push Permission */}
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-white">Browser Pop-up Alerts</h3>
                  <p className="text-xs text-slate-400">
                    Requests permission only when you click below.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRequestBrowserPermission}
                  className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition shrink-0"
                >
                  {notifPrefs.browserNotificationsEnabled ? 'Enabled' : 'Enable Alerts'}
                </button>
              </div>
              {browserPermissionMsg && (
                <p className="text-xs text-amber-300">{browserPermissionMsg}</p>
              )}
            </div>

            {/* Reminder Sound */}
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-white/10 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-white">Reminder Sound Chime</h3>
                <p className="text-xs text-slate-400">Play subtle chime for due reminders.</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateNotifPrefs({ ...notifPrefs, soundEnabled: !notifPrefs.soundEnabled })
                }
                className={`w-12 h-7 rounded-full transition p-1 ${
                  notifPrefs.soundEnabled ? 'bg-blue-600' : 'bg-slate-700'
                }`}
                aria-label="Toggle reminder sound"
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition transform ${
                    notifPrefs.soundEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Quiet Hours */}
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-white">Quiet Hours</h3>
                  <p className="text-xs text-slate-400">Mute sounds and browser alerts during rest.</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateNotifPrefs({
                      ...notifPrefs,
                      quietHoursEnabled: !notifPrefs.quietHoursEnabled,
                    })
                  }
                  className={`w-12 h-7 rounded-full transition p-1 ${
                    notifPrefs.quietHoursEnabled ? 'bg-violet-600' : 'bg-slate-700'
                  }`}
                  aria-label="Toggle quiet hours"
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition transform ${
                      notifPrefs.quietHoursEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
              {notifPrefs.quietHoursEnabled && (
                <div className="flex items-center gap-3 text-xs">
                  <input
                    type="time"
                    value={notifPrefs.quietStart}
                    onChange={(e) =>
                      onUpdateNotifPrefs({ ...notifPrefs, quietStart: e.target.value })
                    }
                    className="bg-slate-900 border border-white/15 rounded-lg px-2.5 py-1.5 text-white"
                  />
                  <span className="text-slate-400">to</span>
                  <input
                    type="time"
                    value={notifPrefs.quietEnd}
                    onChange={(e) =>
                      onUpdateNotifPrefs({ ...notifPrefs, quietEnd: e.target.value })
                    }
                    className="bg-slate-900 border border-white/15 rounded-lg px-2.5 py-1.5 text-white"
                  />
                </div>
              )}
            </div>

            {/* Daily Notification Summary */}
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-white/10 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-white">Daily Learning Summary</h3>
                <p className="text-xs text-slate-400">
                  Receive one daily digest of active missions and tasks.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateNotifPrefs({
                    ...notifPrefs,
                    dailySummaryEnabled: !notifPrefs.dailySummaryEnabled,
                  })
                }
                className={`w-12 h-7 rounded-full transition p-1 ${
                  notifPrefs.dailySummaryEnabled ? 'bg-blue-600' : 'bg-slate-700'
                }`}
                aria-label="Toggle daily notification summary"
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition transform ${
                    notifPrefs.dailySummaryEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Category Toggles */}
          <div className="space-y-3 pt-2">
            <h3 className="text-xs font-mono uppercase text-slate-400">
              Active Notification Categories
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {(Object.keys(NOTIFICATION_CATEGORY_LABELS) as NotificationCategory[]).map((cat) => {
                const active = notifPrefs.categories[cat];
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() =>
                      onUpdateNotifPrefs({
                        ...notifPrefs,
                        categories: { ...notifPrefs.categories, [cat]: !active },
                      })
                    }
                    className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between transition ${
                      active
                        ? 'bg-blue-600/15 border-blue-500/40 text-white'
                        : 'bg-slate-950 border-white/10 text-slate-400'
                    }`}
                  >
                    <span>{NOTIFICATION_CATEGORY_LABELS[cat]}</span>
                    <span className={active ? 'text-emerald-400' : 'text-slate-500'}>
                      {active ? 'On' : 'Off'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 5: ACCOUNT, PRIVACY, PWA & LEGAL */}
      {activeSection === 'account' && (
        <div className="space-y-6">
          {/* Account Mode Box */}
          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 sm:p-8 backdrop-blur-xl space-y-5 shadow-xl">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Lock className="w-5 h-5 text-blue-400" /> Account Status & Security
            </h2>

            {user ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-emerald-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-white">Signed In: {user.email}</p>
                    <p className="text-xs text-slate-400">
                      {isCloudSynced
                        ? 'Your notes, profile, XP, and preferences synchronize securely with Supabase Row Level Security.'
                        : 'Authenticated session active.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="px-4 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-2 transition self-start"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 text-xs text-slate-300 space-y-1.5">
                  <p className="font-semibold text-white">Account Deletion Guidance</p>
                  <p>
                    To permanently remove your cloud account and all Supabase rows protected by Row Level Security, clear your local session data below and submit an account deletion request through your configured Supabase project authentication dashboard or support contact.
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-5 rounded-2xl bg-slate-950/80 border border-blue-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-white">
                    {isGuest ? 'Guest Mode Active' : 'Using Local Browser Storage'}
                  </p>
                  <p className="text-xs text-slate-400">
                    Your profile, notes, XP, and preferences are saved locally in this browser. Creating an account lets you migrate local notes and synchronize across devices when Supabase is configured.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-2 transition shrink-0"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Sign In / Upgrade</span>
                </button>
              </div>
            )}
          </div>

          {/* Privacy Explanation & Clear Local Data */}
          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 sm:p-8 backdrop-blur-xl space-y-5 shadow-xl">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Shield className="w-5 h-5 text-violet-400" /> Privacy & Data Controls
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-white/10 space-y-2">
                <p className="font-bold text-blue-400 uppercase font-mono">Stored Locally (Browser)</p>
                <p className="text-slate-300 leading-relaxed">
                  Study notes, tasks, habits, goals, XP history, reminders, notification preferences, search history, and UI settings are saved in <code className="text-white">localStorage</code> for instant access and offline reading.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-white/10 space-y-2">
                <p className="font-bold text-emerald-400 uppercase font-mono">Cloud Sync (Supabase RLS)</p>
                <p className="text-slate-300 leading-relaxed">
                  When signed in with Supabase configured, your profile, notes, tasks, quiz scores, XP, search history, and reminders sync under Row Level Security policies so only your authenticated user ID can access them.
                </p>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-white/10">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-white">Clear Local Application Data</p>
                <p className="text-xs text-slate-400">
                  Removes locally cached notes, tasks, XP, reminders, and search history from this browser.
                </p>
              </div>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="px-4 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-2 transition"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Clear Local Data</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      clearAllLocalNexoraData();
                      onClearLocalData();
                      setConfirmReset(false);
                      showToast('All local NEXORA browser data cleared.');
                    }}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" /> Confirm Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3 py-2 rounded-xl bg-white/5 text-xs text-slate-300"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* PWA App & Legal Links */}
          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 sm:p-8 backdrop-blur-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-400" /> NEXORA Platform & Legal
              </h3>
              <p className="text-xs text-slate-400">
                Install NEXORA as a Progressive Web App or review platform policies.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <PWAInstallButton />
              <button
                type="button"
                onClick={() => onOpenLegal('about')}
                className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-slate-200 transition"
              >
                About NEXORA
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal('privacy')}
                className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-slate-200 transition"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal('terms')}
                className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-slate-200 transition"
              >
                Terms of Use
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
