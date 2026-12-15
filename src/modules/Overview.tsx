import React, { useEffect, useMemo, useState } from 'react';
import {
  ActiveTab,
  AppNotification,
  AppPreferences,
  LearningPersonalization,
  NavigationIntent,
  ProgressState,
  RecommendedItem,
  SmartReminder,
  UserProfile,
} from '../types';
import {
  calculateStreakInfo,
  DAILY_MISSIONS,
  getMissionPeriodKey,
  getTodayDateStr,
} from '../lib/progressTracker';
import {
  buildStarterRecommendations,
  clearRecommendationsHistory,
  computeLearningInsights,
  dismissRecId,
  fetchGeminiRecommendations,
  loadCachedRecommendations,
  loadDismissedRecIds,
} from '../lib/personalization';
import { AvatarBadge } from '../components/AvatarBadge';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Bell,
  BookOpen,
  Brain,
  CheckCircle2,
  Clock,
  Code,
  Flame,
  Globe,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingUp,
  X,
} from 'lucide-react';

interface OverviewProps {
  setActiveTab: (tab: ActiveTab) => void;
  onNavigate: (intent: NavigationIntent) => void;
  userXp: number;
  userLevel: number;
  notesCount: number;
  progress: ProgressState;
  userProfile: UserProfile;
  appPrefs: AppPreferences;
  learningPrefs: LearningPersonalization;
  notifications: AppNotification[];
  reminders: SmartReminder[];
  onOpenNotifications: () => void;
  onOpenSettingsSection: (section: 'profile' | 'appearance' | 'ai' | 'notifications' | 'account') => void;
}

export function Overview({
  setActiveTab,
  onNavigate,
  userXp,
  userLevel,
  notesCount,
  progress,
  userProfile,
  appPrefs,
  learningPrefs,
  notifications,
  reminders,
  onOpenNotifications,
  onOpenSettingsSection,
}: OverviewProps) {
  const streakInfo = calculateStreakInfo(progress.activeDates);
  const today = getTodayDateStr();
  const todayCounts = progress.dailyActivityCounts[today] || {};
  const todayTutorCount = todayCounts.ai_tutor_session || 0;

  const dailyMissionsDone = DAILY_MISSIONS.filter((m) =>
    progress.claimedMissionPeriods.includes(getMissionPeriodKey(m))
  ).length;

  const insights = useMemo(
    () => computeLearningInsights(progress, learningPrefs),
    [progress, learningPrefs]
  );

  const [dismissedIds, setDismissedIds] = useState<string[]>(() => loadDismissedRecIds());
  const [aiRecs, setAiRecs] = useState<RecommendedItem[]>(() => loadCachedRecommendations());
  const [recsLoading, setRecsLoading] = useState(false);
  const [recsError, setRecsError] = useState<string | null>(null);

  // Use cached Gemini recs when personalization is enabled and they aren't all dismissed, otherwise honest starter suggestions
  const visibleRecommendations = useMemo(() => {
    const starter = buildStarterRecommendations(profileOrFallback(userProfile), learningPrefs, insights, dismissedIds);
    if (!learningPrefs.enabled) {
      return starter.map((s) => ({ ...s, isPersonalized: false }));
    }
    const activeAi = aiRecs.filter((r) => !dismissedIds.includes(r.id));
    if (activeAi.length > 0) {
      return activeAi.slice(0, 4);
    }
    return starter;
  }, [aiRecs, userProfile, learningPrefs, insights, dismissedIds]);

  useEffect(() => {
    // Keep cached recs trimmed if user turns personalization off
    if (!learningPrefs.enabled) {
      setRecsError(null);
    }
  }, [learningPrefs.enabled]);

  const handleRefreshRecommendations = async () => {
    if (!learningPrefs.enabled) {
      setRecsError('Personalization is currently paused. Enable it in Settings to request tailored AI picks.');
      return;
    }
    setRecsLoading(true);
    setRecsError(null);
    try {
      const generated = await fetchGeminiRecommendations(
        userProfile,
        learningPrefs,
        appPrefs,
        insights,
        dismissedIds
      );
      setAiRecs(generated);
    } catch (err: any) {
      setRecsError(err?.message || 'Could not reach Gemini AI right now.');
    } finally {
      setRecsLoading(false);
    }
  };

  const handleDismissRecommendation = (id: string) => {
    const updated = dismissRecId(id);
    setDismissedIds(updated);
  };

  const handleResetRecommendations = () => {
    clearRecommendationsHistory();
    setDismissedIds([]);
    setAiRecs([]);
    setRecsError(null);
  };

  const activeReminders = reminders.filter((r) => r.enabled).slice(0, 3);
  const recentUnread = notifications.filter((n) => !n.read).slice(0, 3);

  const quickActions = [
    {
      title: 'Ask AI Tutor',
      desc: 'Chat, Voice AI & Visual Document helper',
      tab: 'tutor' as ActiveTab,
      icon: Brain,
      color: 'from-blue-600 to-indigo-600',
    },
    {
      title: 'Study Hub & Quizzes',
      desc: 'Notes, tasks & custom AI quiz generator',
      tab: 'study' as ActiveTab,
      icon: BookOpen,
      color: 'from-indigo-600 to-violet-600',
    },
    {
      title: 'Explore Knowledge',
      desc: 'Science, Space, Tech, Math & History guides',
      tab: 'universe' as ActiveTab,
      icon: Globe,
      color: 'from-violet-600 to-purple-600',
    },
    {
      title: 'Innovation Lab',
      desc: 'Coding lessons, robotics & AI projects',
      tab: 'lab' as ActiveTab,
      icon: Code,
      color: 'from-blue-500 to-cyan-600',
    },
  ];

  const recentActivities = progress.xpHistory.slice(0, 5);
  const isCompact = appPrefs.dashboardLayout === 'compact';

  return (
    <div className={`max-w-7xl mx-auto px-4 sm:px-6 ${isCompact ? 'py-6 space-y-6' : 'py-8 sm:py-10 space-y-8 sm:space-y-10'}`}>
      {/* Welcome Banner */}
      <div className={`bg-gradient-to-r from-blue-950/50 via-indigo-950/50 to-slate-900 border border-white/10 rounded-3xl ${isCompact ? 'p-6' : 'p-7 sm:p-10'} flex flex-col md:flex-row items-start md:items-center justify-between gap-6 backdrop-blur-xl shadow-2xl relative overflow-hidden`}>
        <div className="absolute right-0 top-0 w-80 h-80 bg-blue-600/10 blur-[90px] pointer-events-none" />

        <div className="space-y-3 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-mono">
            <Sparkles className="w-3.5 h-3.5" />
            <span>NEXORA Control Center</span>
          </div>
          <div className="flex items-center gap-4">
            <AvatarBadge profile={userProfile} size="md" />
            <div>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
                Welcome back,{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-violet-400">
                  {userProfile.displayName}
                </span>
                !
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 max-w-xl mt-1">
                You have completed {dailyMissionsDone} of {DAILY_MISSIONS.length} daily missions today and unlocked{' '}
                {Object.keys(progress.unlockedAchievements).length} scholar badges.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 bg-slate-950/80 border border-white/10 rounded-2xl p-4 sm:p-5 shrink-0 relative z-10 w-full md:w-auto">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-violet-600 flex items-center justify-center text-white font-bold text-lg shadow-lg tabular-nums">
            {userLevel}
          </div>
          <div>
            <p className="text-xs font-mono text-slate-400">Scholar Level {userLevel}</p>
            <p className="text-lg font-bold text-blue-400 font-mono tabular-nums">{userXp} XP</p>
            <p className="text-[11px] text-emerald-400 flex items-center gap-1 mt-0.5 tabular-nums">
              <Flame className="w-3 h-3" /> {streakInfo.currentStreak} Day Streak
            </p>
          </div>
        </div>
      </div>

      {/* Daily Learning Goals & Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-5 sm:p-6 backdrop-blur-xl space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Daily AI Tutor Goal</h3>
            <span className="text-xs font-mono text-blue-400 tabular-nums">
              {Math.min(5, todayTutorCount)} / 5 Questions
            </span>
          </div>
          <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
            <div
              className="bg-blue-500 h-full transition-all"
              style={{ width: `${Math.min(100, (todayTutorCount / 5) * 100)}%` }}
            />
          </div>
          <p className="text-xs text-slate-400">
            {todayTutorCount >= 5
              ? 'Daily AI Tutor goal reached!'
              : `Ask ${5 - todayTutorCount} more questions today to reach your goal.`}
          </p>
        </div>

        <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-5 sm:p-6 backdrop-blur-xl space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Study Notes Library</h3>
            <span className="text-xs font-mono text-indigo-400 tabular-nums">{notesCount} / 10 Notes</span>
          </div>
          <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
            <div
              className="bg-indigo-500 h-full transition-all"
              style={{ width: `${Math.min(100, (notesCount / 10) * 100)}%` }}
            />
          </div>
          <p className="text-xs text-slate-400">Keep recording notes to build your digital library.</p>
        </div>

        <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-5 sm:p-6 backdrop-blur-xl space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Daily Missions Progress</h3>
            <span className="text-xs font-mono text-violet-400 tabular-nums">
              {dailyMissionsDone} / {DAILY_MISSIONS.length} Done
            </span>
          </div>
          <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
            <div
              className="bg-violet-500 h-full transition-all"
              style={{ width: `${Math.round((dailyMissionsDone / DAILY_MISSIONS.length) * 100)}%` }}
            />
          </div>
          <p className="text-xs text-slate-400">Visit Mission Center to track daily and weekly goals.</p>
        </div>
      </div>

      {/* RECOMMENDED FOR YOU SECTION */}
      <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 sm:p-8 backdrop-blur-xl space-y-5 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Sparkles className="w-5 h-5 text-blue-400" />
              <h2 className="text-lg font-bold text-white">Recommended for You</h2>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono border ${
                  learningPrefs.enabled && (insights.hasPersonalData || userProfile.interests.length > 0)
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-slate-800 border-white/10 text-slate-300'
                }`}
              >
                {!learningPrefs.enabled
                  ? 'Personalization Paused (Starter Picks)'
                  : insights.hasPersonalData || userProfile.interests.length > 0
                  ? `${learningPrefs.difficultyLevel} · Tailored`
                  : 'General Starter Picks'}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {learningPrefs.enabled
                ? 'Generated from your selected interests, learning style, and completed activities.'
                : 'General learning starters. Enable AI Personalization in Settings for tailored recommendations.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRefreshRecommendations}
              disabled={recsLoading}
              className="px-3.5 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-xs font-semibold text-blue-300 flex items-center gap-1.5 transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${recsLoading ? 'animate-spin' : ''}`} />
              <span>{recsLoading ? 'Generating...' : 'Refresh with Gemini AI'}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenSettingsSection('ai')}
              className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-300 flex items-center gap-1.5 transition"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>AI Preferences</span>
            </button>
          </div>
        </div>

        {recsError && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{recsError}</span>
          </div>
        )}

        {visibleRecommendations.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {visibleRecommendations.map((rec) => (
              <div
                key={rec.id}
                className="group relative bg-slate-950/85 border border-white/10 hover:border-blue-500/45 rounded-2xl p-5 flex flex-col justify-between gap-4 transition shadow-lg"
              >
                <button
                  type="button"
                  onClick={() => handleDismissRecommendation(rec.id)}
                  aria-label={`Dismiss ${rec.title}`}
                  title="Dismiss suggestion"
                  className="absolute top-3 right-3 p-1 rounded-lg bg-white/5 hover:bg-white/15 text-slate-400 hover:text-white transition"
                >
                  <X className="w-3.5 h-3.5" />
                </button>

                <div className="space-y-2 pr-6">
                  <span className="inline-block px-2 py-0.5 rounded-md bg-blue-600/15 border border-blue-500/25 text-[10px] font-mono text-blue-300">
                    {rec.category}
                  </span>
                  <h3 className="text-sm font-bold text-white leading-snug">{rec.title}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">{rec.description}</p>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-white/5">
                  <p className="text-[11px] font-mono text-slate-400">{rec.reason}</p>
                  <button
                    type="button"
                    onClick={() => onNavigate(rec.intent)}
                    className="w-full py-2 rounded-xl bg-blue-600/15 hover:bg-blue-600/30 border border-blue-500/25 text-xs font-semibold text-blue-300 hover:text-white flex items-center justify-center gap-1.5 transition"
                  >
                    <span>Start Now</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 rounded-2xl bg-slate-950/70 border border-white/10 text-center space-y-2">
            <p className="text-xs text-slate-300">All visible recommendations were dismissed.</p>
            <button
              type="button"
              onClick={handleResetRecommendations}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition"
            >
              Restore Recommendations
            </button>
          </div>
        )}
      </div>

      {/* LEARNING INSIGHTS + UPCOMING REMINDERS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Genuine Learning Insights Card */}
        <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 sm:p-7 backdrop-blur-xl space-y-5 shadow-xl">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-violet-400" /> Learning Insights
            </h2>
            <span className="text-[11px] font-mono text-slate-400">
              {learningPrefs.learningStyle} mode
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-white/10">
              <p className="text-[11px] font-mono text-slate-400">Completed Activities</p>
              <p className="text-xl font-bold text-white font-mono mt-1 tabular-nums">
                {insights.completedTopicsCount}
              </p>
              <p className="text-[11px] text-slate-400">Quizzes, articles & AI sessions</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-white/10">
              <p className="text-[11px] font-mono text-slate-400">Quiz Performance</p>
              <p className="text-xl font-bold text-blue-400 font-mono mt-1 tabular-nums">
                {insights.quizPerformance.averageScorePct !== null
                  ? `${insights.quizPerformance.averageScorePct}%`
                  : '—'}
              </p>
              <p className="text-[11px] text-slate-400 flex items-center gap-1">
                <TrendingUp className="w-3 h-3 text-emerald-400" />
                {insights.quizPerformance.recentTrend}
              </p>
            </div>
          </div>

          {/* Frequently Studied Subjects */}
          <div className="space-y-2">
            <p className="text-xs font-mono uppercase text-slate-400">Frequently Studied Subjects</p>
            {insights.frequentlyStudiedSubjects.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {insights.frequentlyStudiedSubjects.map((item) => (
                  <span
                    key={item.subject}
                    className="px-3 py-1 rounded-xl bg-slate-950 border border-white/10 text-xs text-slate-200"
                  >
                    {item.subject} <span className="text-blue-400 font-mono">({item.count})</span>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                Complete a quiz or add study notes to see your top subjects here.
              </p>
            )}
          </div>

          {/* Explicit Learning Goals & Revision Areas */}
          <div className="space-y-2">
            <p className="text-xs font-mono uppercase text-slate-400 flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-cyan-400" /> Learning Goals & Revision Focus
            </p>
            {insights.learningGoals.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {insights.learningGoals.slice(0, 3).map((g, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-xs text-cyan-200"
                  >
                    {g}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                No personal study goals added yet. Add goals in AI Preferences to guide your tutor.
              </p>
            )}

            {insights.suggestedRevisionAreas.length > 0 && (
              <p className="text-xs text-amber-300 pt-1">
                Suggested revision based on quizzes below 70%: {insights.suggestedRevisionAreas.join(', ')}.
              </p>
            )}
          </div>
        </div>

        {/* Upcoming Reminders & Alerts Card */}
        <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 sm:p-7 backdrop-blur-xl space-y-5 shadow-xl flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Bell className="w-5 h-5 text-blue-400" /> Reminders & Notifications
              </h2>
              <button
                type="button"
                onClick={onOpenNotifications}
                className="text-xs font-semibold text-blue-400 hover:text-blue-300 transition"
              >
                Manage All
              </button>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-mono uppercase text-slate-400">Active Study Reminders</p>
              {activeReminders.length > 0 ? (
                activeReminders.map((rem) => (
                  <div
                    key={rem.id}
                    className="p-3 rounded-xl bg-slate-950/80 border border-white/10 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">{rem.title}</p>
                      <p className="text-[11px] font-mono text-slate-400">
                        {new Date(rem.datetime).toLocaleString()} · {rem.repeat}
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-blue-600/15 text-blue-300 text-[10px] font-mono shrink-0">
                      Active
                    </span>
                  </div>
                ))
              ) : (
                <div className="p-3.5 rounded-xl bg-slate-950/60 border border-white/5 text-xs text-slate-400">
                  No scheduled reminders yet. Open Notification Center to create daily or one-time study reminders.
                </div>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-mono uppercase text-slate-400">Unread Alerts</p>
              {recentUnread.length > 0 ? (
                recentUnread.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={onOpenNotifications}
                    className="w-full text-left p-3 rounded-xl bg-blue-950/25 border border-blue-500/25 hover:border-blue-500/50 transition"
                  >
                    <p className="text-xs font-semibold text-white">{n.title}</p>
                    <p className="text-[11px] text-slate-300 truncate">{n.message}</p>
                  </button>
                ))
              ) : (
                <p className="text-xs text-slate-400">You are all caught up on notifications.</p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenNotifications}
            className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 flex items-center justify-center gap-2 transition"
          >
            <Bell className="w-3.5 h-3.5 text-blue-400" />
            <span>Open Notification Center & Create Reminder</span>
          </button>
        </div>
      </div>

      {/* Quick Actions Grid */}
      <div className="space-y-5">
        <h2 className="text-lg font-bold text-white">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {quickActions.map((action, idx) => {
            const Icon = action.icon;
            return (
              <div
                key={idx}
                onClick={() => setActiveTab(action.tab)}
                className="group bg-slate-900/60 border border-white/10 rounded-2xl p-6 hover:border-blue-500/40 transition cursor-pointer flex flex-col justify-between space-y-4 shadow-xl"
              >
                <div
                  className={`w-12 h-12 rounded-xl bg-gradient-to-tr ${action.color} flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform`}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-white group-hover:text-blue-400 transition-colors">
                    {action.title}
                  </h3>
                  <p className="text-xs text-slate-400">{action.desc}</p>
                </div>
                <div className="flex items-center gap-1 text-xs font-semibold text-blue-400 pt-2">
                  <span>Launch</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Activities */}
      <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 sm:p-8 backdrop-blur-xl space-y-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Recent Activities</h2>
          <button
            onClick={() => setActiveTab('missions')}
            className="text-xs text-blue-400 hover:text-blue-300 font-semibold"
          >
            Open Mission Center
          </button>
        </div>

        {recentActivities.length > 0 ? (
          <div className="space-y-3">
            {recentActivities.map((act) => (
              <div
                key={act.id}
                className="flex items-center justify-between p-4 rounded-2xl bg-slate-950 border border-white/5 gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-blue-600/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-semibold text-white truncate">{act.title}</h4>
                    <p className="text-xs text-slate-400 font-mono flex items-center gap-2 mt-0.5">
                      <Clock className="w-3 h-3" /> {new Date(act.timestamp).toLocaleString()} &middot;{' '}
                      {act.module}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20 whitespace-nowrap tabular-nums shrink-0">
                  +{act.xp} XP
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-10 text-center rounded-2xl bg-slate-950/60 border border-white/5 space-y-2">
            <p className="text-sm font-medium text-slate-300">No verified learning activity recorded yet.</p>
            <p className="text-xs text-slate-500">
              Use the AI Tutor, complete a quiz, or explore Knowledge Universe to record your first activity.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function profileOrFallback(p: UserProfile): UserProfile {
  return p || {
    displayName: 'Scholar',
    username: 'scholar',
    email: 'guest@nexora.ai',
    bio: '',
    interests: [],
    avatarId: 'nebula',
    avatarColor: 'blue-violet',
  };
}
