import React, { useState, useEffect } from 'react';
import {
  ActiveTab,
  MissionDefinition,
  NavigationIntent,
  ProgressState,
} from '../types';
import {
  ACHIEVEMENTS,
  calculateLevel,
  calculateStreakInfo,
  DAILY_MISSIONS,
  getCurrentWeekDates,
  getMissionPeriodKey,
  getMissionProgressCount,
  getOffsetDateStr,
  WEEKLY_MISSIONS,
  XP_PER_LEVEL,
} from '../lib/progressTracker';
import {
  Trophy,
  Sparkles,
  CheckCircle2,
  Award,
  Brain,
  BookOpen,
  Code,
  Flame,
  Globe,
  CheckSquare,
  Wrench,
  Compass,
  Rocket,
  Lock,
  Unlock,
  Calendar,
  BarChart3,
  Clock,
  ArrowRight,
  Info,
  ChevronDown,
  ChevronUp,
  History,
  Cloud,
  HardDrive,
} from 'lucide-react';

interface MissionCenterProps {
  progress: ProgressState;
  setActiveTab: (tab: ActiveTab) => void;
  isCloudSynced: boolean;
  navigationIntent?: NavigationIntent | null;
  onConsumeIntent?: () => void;
}

export function MissionCenter({
  progress,
  setActiveTab,
  isCloudSynced,
  navigationIntent,
  onConsumeIntent,
}: MissionCenterProps) {
  const [viewTab, setViewTab] = useState<'missions' | 'achievements' | 'analytics' | 'history'>('missions');
  const [missionFilter, setMissionFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [expandedMissionId, setExpandedMissionId] = useState<string | null>(null);

  useEffect(() => {
    if (navigationIntent?.tab === 'missions') {
      if (navigationIntent.missionSubTab) {
        setViewTab(navigationIntent.missionSubTab);
      }
      if (navigationIntent.missionId) {
        setViewTab('missions');
        setMissionFilter('all');
        setExpandedMissionId(navigationIntent.missionId);
      }
      onConsumeIntent?.();
    }
  }, [navigationIntent, onConsumeIntent]);

  const levelInfo = calculateLevel(progress.xp);
  const streakInfo = calculateStreakInfo(progress.activeDates);

  const dailyCompletedCount = DAILY_MISSIONS.filter((m) =>
    progress.claimedMissionPeriods.includes(getMissionPeriodKey(m))
  ).length;
  const weeklyCompletedCount = WEEKLY_MISSIONS.filter((m) =>
    progress.claimedMissionPeriods.includes(getMissionPeriodKey(m))
  ).length;

  const totalMissions = DAILY_MISSIONS.length + WEEKLY_MISSIONS.length;
  const completedMissionsCount = dailyCompletedCount + weeklyCompletedCount;
  const missionCompletionRate =
    totalMissions > 0 ? Math.round((completedMissionsCount / totalMissions) * 100) : 0;

  const unlockedCount = Object.keys(progress.unlockedAchievements).length;

  // Compute weekly XP & activity chart data (Mon - Sun)
  const weekDates = getCurrentWeekDates();
  const weeklyChartData = weekDates.map((dateStr) => {
    const d = new Date(dateStr + 'T00:00:00');
    const dayLabel = d.toLocaleDateString(undefined, { weekday: 'short' });
    const dayCounts = progress.dailyActivityCounts[dateStr] || {};
    const activityTotal = Object.values(dayCounts).reduce((sum, val) => sum + val, 0);
    const dayXp = progress.xpHistory
      .filter((entry) => entry.date === dateStr)
      .reduce((sum, entry) => sum + entry.xp, 0);
    return { dateStr, dayLabel, activityTotal, dayXp };
  });

  const weeklyXpEarned = weeklyChartData.reduce((sum, d) => sum + d.dayXp, 0);
  const maxDailyActivities = Math.max(1, ...weeklyChartData.map((d) => d.activityTotal));
  const hasAnyWeeklyActivity = weeklyChartData.some((d) => d.activityTotal > 0);

  // Build 28-day calendar grid (past 27 days + today)
  const activeDateSet = new Set(progress.activeDates);
  const calendarDays = Array.from({ length: 28 }, (_, idx) => {
    const offset = idx - 27;
    const dateStr = getOffsetDateStr(offset);
    const d = new Date(dateStr + 'T00:00:00');
    const dayNum = d.getDate();
    const monthShort = d.toLocaleDateString(undefined, { month: 'short' });
    const isToday = offset === 0;
    const isActive = activeDateSet.has(dateStr);
    const dayCounts = progress.dailyActivityCounts[dateStr] || {};
    const count = Object.values(dayCounts).reduce((s, v) => s + v, 0);
    return { dateStr, dayNum, monthShort, isToday, isActive, count };
  });

  const renderMissionIcon = (icon: MissionDefinition['icon'], completed: boolean) => {
    const cls = `w-5 h-5 ${completed ? 'text-emerald-400' : 'text-blue-400'}`;
    switch (icon) {
      case 'Brain':
        return <Brain className={cls} />;
      case 'Award':
        return <Award className={cls} />;
      case 'Globe':
        return <Globe className={cls} />;
      case 'CheckSquare':
        return <CheckSquare className={cls} />;
      case 'Code':
        return <Code className={cls} />;
      case 'Wrench':
        return <Wrench className={cls} />;
      case 'BookOpen':
        return <BookOpen className={cls} />;
      default:
        return <Sparkles className={cls} />;
    }
  };

  const renderAchievementIcon = (icon: string, unlocked: boolean) => {
    const cls = `w-6 h-6 ${unlocked ? 'text-amber-300' : 'text-slate-500'}`;
    switch (icon) {
      case 'Compass':
        return <Compass className={cls} />;
      case 'Award':
        return <Award className={cls} />;
      case 'Globe':
        return <Globe className={cls} />;
      case 'Code':
        return <Code className={cls} />;
      case 'Rocket':
        return <Rocket className={cls} />;
      case 'Flame':
        return <Flame className={cls} />;
      default:
        return <BookOpen className={cls} />;
    }
  };

  const filterMissionList = (list: MissionDefinition[]) => {
    return list.filter((m) => {
      const isDone = progress.claimedMissionPeriods.includes(getMissionPeriodKey(m));
      if (missionFilter === 'completed') return isDone;
      if (missionFilter === 'pending') return !isDone;
      return true;
    });
  };

  const filteredDaily = filterMissionList(DAILY_MISSIONS);
  const filteredWeekly = filterMissionList(WEEKLY_MISSIONS);

  const renderMissionCard = (mission: MissionDefinition) => {
    const periodKey = getMissionPeriodKey(mission);
    const isCompleted = progress.claimedMissionPeriods.includes(periodKey);
    const currentCount = Math.min(mission.targetCount, getMissionProgressCount(mission, progress));
    const pct = Math.round((currentCount / mission.targetCount) * 100);
    const isExpanded = expandedMissionId === mission.id;

    return (
      <div
        key={mission.id}
        className={`bg-slate-900/60 backdrop-blur-xl border rounded-2xl p-6 transition-all duration-200 flex flex-col justify-between space-y-5 shadow-xl ${
          isCompleted
            ? 'border-emerald-500/35 bg-emerald-950/10'
            : 'border-white/10 hover:border-blue-500/40'
        }`}
      >
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center border shrink-0 ${
                  isCompleted
                    ? 'bg-emerald-500/15 border-emerald-500/30'
                    : 'bg-blue-600/15 border-blue-500/30'
                }`}
              >
                {renderMissionIcon(mission.icon, isCompleted)}
              </div>
              <div>
                <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
                  <span className={mission.type === 'daily' ? 'text-blue-400' : 'text-violet-400'}>
                    {mission.type === 'daily' ? 'Daily Mission' : 'Weekly Mission'}
                  </span>
                  <span aria-hidden="true">&middot;</span>
                  <span className="tabular-nums text-amber-300 font-semibold">
                    +{mission.xpReward} XP
                  </span>
                </div>
                <h3 className="text-base font-bold text-white mt-0.5">{mission.title}</h3>
              </div>
            </div>

            <span
              className={`text-[11px] font-mono px-2.5 py-1 rounded-lg border whitespace-nowrap shrink-0 ${
                isCompleted
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-slate-950 text-slate-400 border-white/10'
              }`}
            >
              {isCompleted ? 'Completed' : 'Pending'}
            </span>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed">{mission.description}</p>

          {/* Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400">Progress</span>
              <span className="tabular-nums text-white font-semibold">
                {currentCount} / {mission.targetCount} ({pct}%)
              </span>
            </div>
            <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-white/5">
              <div
                className={`h-full transition-all duration-300 ${
                  isCompleted
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-400 shadow-[0_0_12px_rgba(16,185,129,0.5)]'
                    : 'bg-gradient-to-r from-blue-600 to-violet-500 shadow-[0_0_12px_rgba(59,130,246,0.45)]'
                }`}
                style={{ width: `${pct}%` }}
              ></div>
            </div>
          </div>

          {/* Expandable Instructions */}
          {isExpanded && (
            <div className="p-4 rounded-xl bg-slate-950/90 border border-white/10 space-y-2">
              <p className="text-[11px] font-mono uppercase tracking-wider text-blue-400">
                How to Complete
              </p>
              <ol className="space-y-1.5 text-xs text-slate-300 list-decimal list-inside">
                {mission.instructions.map((step, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setExpandedMissionId(isExpanded ? null : mission.id)}
            className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-slate-300 transition flex items-center gap-1.5 whitespace-nowrap"
          >
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{isExpanded ? 'Hide Steps' : 'Instructions'}</span>
          </button>

          {isCompleted ? (
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              <span>Reward Credited</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setActiveTab(mission.targetModule)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold transition shadow-lg shadow-blue-600/25 flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>{mission.targetModuleLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Top Scholar Hero Card */}
      <div className="relative bg-gradient-to-r from-blue-950/60 via-indigo-950/50 to-slate-900 border border-blue-500/25 rounded-3xl p-6 sm:p-8 backdrop-blur-xl shadow-2xl overflow-hidden">
        <div className="absolute -right-12 -top-12 w-72 h-72 bg-violet-600/15 blur-[90px] rounded-full pointer-events-none"></div>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-5">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-500 flex items-center justify-center text-white shadow-xl shadow-blue-600/30 shrink-0">
              <Trophy className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono text-slate-300">
                <span className="text-blue-400 font-semibold">Mission Center</span>
                <span aria-hidden="true">&middot;</span>
                <span className="flex items-center gap-1.5 text-slate-400">
                  {isCloudSynced ? (
                    <>
                      <Cloud className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Cloud Synced</span>
                    </>
                  ) : (
                    <>
                      <HardDrive className="w-3.5 h-3.5 text-blue-400" />
                      <span>Local Storage</span>
                    </>
                  )}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Level <span className="tabular-nums">{levelInfo.level}</span> &middot;{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-violet-400">
                  {levelInfo.rankTitle}
                </span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-300">
                Complete real learning activities across NEXORA modules to earn verified XP, unlock badges, and build your streak.
              </p>
            </div>
          </div>

          {/* Right Summary Metrics */}
          <div className="grid grid-cols-3 gap-3 sm:gap-4 bg-slate-950/80 border border-white/10 rounded-2xl p-4 shrink-0">
            <div className="text-center px-2">
              <p className="text-[11px] font-mono text-slate-400">Total XP</p>
              <p className="text-xl sm:text-2xl font-bold text-blue-400 font-mono tabular-nums">
                {progress.xp}
              </p>
            </div>
            <div className="text-center px-2 border-x border-white/10">
              <p className="text-[11px] font-mono text-slate-400">Streak</p>
              <p className="text-xl sm:text-2xl font-bold text-amber-400 font-mono tabular-nums">
                {streakInfo.currentStreak}d
              </p>
            </div>
            <div className="text-center px-2">
              <p className="text-[11px] font-mono text-slate-400">Badges</p>
              <p className="text-xl sm:text-2xl font-bold text-violet-400 font-mono tabular-nums">
                {unlockedCount}/{ACHIEVEMENTS.length}
              </p>
            </div>
          </div>
        </div>

        {/* Glowing XP Progress Bar to Next Level */}
        <div className="relative z-10 mt-6 pt-6 border-t border-white/10 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <span className="text-slate-300">
              Progress to Level <span className="tabular-nums">{levelInfo.level + 1}</span>
            </span>
            <span className="text-blue-300 tabular-nums font-semibold">
              {levelInfo.currentLevelXp} / {XP_PER_LEVEL} XP ({levelInfo.xpForNextLevel} XP needed)
            </span>
          </div>
          <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-white/10 p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 via-indigo-500 to-violet-500 shadow-[0_0_16px_rgba(99,102,241,0.7)] transition-all duration-500"
              style={{ width: `${Math.max(2, levelInfo.progressPercent)}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 bg-slate-900/80 border border-white/10 rounded-2xl p-1.5 overflow-x-auto max-w-full">
          {[
            { id: 'missions' as const, label: 'Missions & Streak', icon: Trophy },
            { id: 'achievements' as const, label: 'Achievements', icon: Award },
            { id: 'analytics' as const, label: 'Progress Analytics', icon: BarChart3 },
            { id: 'history' as const, label: 'XP & Activity Log', icon: History },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = viewTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewTab(tab.id)}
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

        <div className="text-xs font-mono text-slate-400 tabular-nums">
          Missions Completed: <span className="text-white font-semibold">{completedMissionsCount} / {totalMissions}</span> ({missionCompletionRate}%)
        </div>
      </div>

      {/* TAB 1: MISSIONS & LEARNING STREAK */}
      {viewTab === 'missions' && (
        <div className="space-y-10">
          {/* Streak Calendar & Status */}
          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 sm:p-8 backdrop-blur-xl space-y-6 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <Flame className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">Learning Streak Calendar</h2>
                  <p className="text-xs text-slate-400">
                    Last 28 days of verified study activity &middot; Longest streak:{' '}
                    <span className="text-amber-300 font-mono tabular-nums">{streakInfo.longestStreak} days</span>
                  </p>
                </div>
              </div>

              <div className="text-xs font-mono px-4 py-2 rounded-xl bg-slate-950 border border-white/10 text-slate-300">
                {streakInfo.isActiveToday
                  ? 'Today: Activity recorded'
                  : 'Today: Complete 1 learning activity to extend streak'}
              </div>
            </div>

            {streakInfo.wasResetDueToMissedDay && (
              <div className="p-4 rounded-2xl bg-slate-950/90 border border-blue-500/25 text-xs text-slate-300 flex items-start gap-3">
                <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  Your previous learning streak reset after a missed day. That is completely normal—complete any quiz, AI Tutor session, study task, or Knowledge Universe article today to start building a fresh streak.
                </p>
              </div>
            )}

            {/* 28-day Calendar Grid */}
            <div className="grid grid-cols-7 sm:grid-cols-14 gap-2">
              {calendarDays.map((day) => (
                <div
                  key={day.dateStr}
                  title={`${day.monthShort} ${day.dayNum}: ${day.count} learning activities`}
                  className={`p-2 rounded-xl border text-center transition ${
                    day.isActive
                      ? 'bg-gradient-to-b from-blue-600/30 to-violet-600/25 border-blue-400/50 text-white shadow-[0_0_10px_rgba(59,130,246,0.2)]'
                      : day.isToday
                      ? 'bg-slate-950 border-indigo-400/50 text-slate-200'
                      : 'bg-slate-950/60 border-white/5 text-slate-500'
                  }`}
                >
                  <span className="block text-[9px] font-mono uppercase opacity-75">
                    {day.monthShort}
                  </span>
                  <span className="block text-xs font-bold font-mono tabular-nums mt-0.5">
                    {day.dayNum}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Filter Bar for Missions */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-white">Active Learning Missions</h2>
            <div className="flex items-center gap-1 bg-slate-900 border border-white/10 rounded-xl p-1">
              {(['all', 'pending', 'completed'] as const).map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setMissionFilter(filter)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-lg capitalize transition ${
                    missionFilter === filter
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>

          {/* Daily Missions Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-mono uppercase tracking-wider text-blue-400">
                Daily Missions ({dailyCompletedCount} / {DAILY_MISSIONS.length})
              </h3>
              <span className="text-xs text-slate-400">Auto-verified when you learn</span>
            </div>

            {filteredDaily.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredDaily.map(renderMissionCard)}
              </div>
            ) : (
              <div className="p-8 text-center rounded-2xl bg-slate-900/40 border border-white/10 text-sm text-slate-400">
                No {missionFilter} daily missions right now.
              </div>
            )}
          </div>

          {/* Weekly Missions Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-mono uppercase tracking-wider text-violet-400">
                Weekly Missions ({weeklyCompletedCount} / {WEEKLY_MISSIONS.length})
              </h3>
              <span className="text-xs text-slate-400">Larger multi-step goals</span>
            </div>

            {filteredWeekly.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredWeekly.map(renderMissionCard)}
              </div>
            ) : (
              <div className="p-8 text-center rounded-2xl bg-slate-900/40 border border-white/10 text-sm text-slate-400">
                No {missionFilter} weekly missions right now.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: ACHIEVEMENTS & BADGES */}
      {viewTab === 'achievements' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-white">Achievements & Scholar Badges</h2>
              <p className="text-sm text-slate-400">
                Unlock permanent badges by reaching genuine milestones across NEXORA.
              </p>
            </div>
            <span className="text-xs font-mono px-3 py-1.5 rounded-xl bg-slate-900 border border-white/10 text-amber-300 tabular-nums">
              {unlockedCount} / {ACHIEVEMENTS.length} Unlocked
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {ACHIEVEMENTS.map((ach) => {
              const unlockedAt = progress.unlockedAchievements[ach.id];
              const isUnlocked = Boolean(unlockedAt);
              return (
                <div
                  key={ach.id}
                  className={`rounded-2xl p-6 border backdrop-blur-xl transition space-y-4 shadow-xl ${
                    isUnlocked
                      ? 'bg-gradient-to-br from-amber-950/30 via-slate-900/80 to-slate-900 border-amber-500/35'
                      : 'bg-slate-900/40 border-white/10 opacity-80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${
                        isUnlocked
                          ? 'bg-amber-500/20 border-amber-400/40 shadow-lg shadow-amber-500/15'
                          : 'bg-slate-950 border-white/10'
                      }`}
                    >
                      {renderAchievementIcon(ach.icon, isUnlocked)}
                    </div>

                    <span
                      className={`text-[11px] font-mono px-2.5 py-1 rounded-lg border flex items-center gap-1 ${
                        isUnlocked
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          : 'bg-slate-950 text-slate-400 border-white/10'
                      }`}
                    >
                      {isUnlocked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                      <span>{isUnlocked ? 'Unlocked' : 'Locked'}</span>
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-lg font-bold text-white">{ach.title}</h3>
                    <p className="text-xs text-slate-300 leading-relaxed">{ach.description}</p>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px] font-mono">
                    <span className="text-slate-400">{ach.criteria}</span>
                    <span className="text-amber-300 font-semibold tabular-nums">+{ach.xpBonus} XP</span>
                  </div>

                  {isUnlocked && (
                    <p className="text-[11px] font-mono text-emerald-400">
                      Earned on {new Date(unlockedAt).toLocaleDateString()}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: PROGRESS ANALYTICS */}
      {viewTab === 'analytics' && (
        <div className="space-y-8">
          {/* Genuine Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-6 backdrop-blur-xl space-y-2">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                <span>Weekly XP Earned</span>
                <Sparkles className="w-4 h-4 text-blue-400" />
              </div>
              <p className="text-3xl font-extrabold text-white font-mono tabular-nums">
                {weeklyXpEarned} XP
              </p>
              <p className="text-xs text-slate-400">Recorded across Mon–Sun this week</p>
            </div>

            <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-6 backdrop-blur-xl space-y-2">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                <span>Quizzes Completed</span>
                <Award className="w-4 h-4 text-violet-400" />
              </div>
              <p className="text-3xl font-extrabold text-white font-mono tabular-nums">
                {progress.totals.quizzesCompleted}
              </p>
              <p className="text-xs text-slate-400">
                {progress.totals.highScoreQuizzes} scored 80% or higher
              </p>
            </div>

            <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-6 backdrop-blur-xl space-y-2">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                <span>Study Tasks Completed</span>
                <CheckSquare className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-3xl font-extrabold text-white font-mono tabular-nums">
                {progress.totals.studyTasksCompleted}
              </p>
              <p className="text-xs text-slate-400">
                Plus {progress.totals.notesCreated} study notes created
              </p>
            </div>

            <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-6 backdrop-blur-xl space-y-2">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                <span>Tracked Focus Time</span>
                <Clock className="w-4 h-4 text-cyan-400" />
              </div>
              {progress.totals.trackedMinutes > 0 ? (
                <>
                  <p className="text-3xl font-extrabold text-white font-mono tabular-nums">
                    {progress.totals.trackedMinutes} mins
                  </p>
                  <p className="text-xs text-slate-400">Recorded from completed focus sessions</p>
                </>
              ) : (
                <>
                  <p className="text-xl font-bold text-slate-300 font-mono">No time tracked yet</p>
                  <p className="text-xs text-slate-400">
                    Learning time is only recorded from verified timer sessions.
                  </p>
                </>
              )}
            </div>

            <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-6 backdrop-blur-xl space-y-2">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                <span>Mission Completion Rate</span>
                <Trophy className="w-4 h-4 text-amber-400" />
              </div>
              <p className="text-3xl font-extrabold text-white font-mono tabular-nums">
                {missionCompletionRate}%
              </p>
              <p className="text-xs text-slate-400">
                {completedMissionsCount} of {totalMissions} active missions completed
              </p>
            </div>

            <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-6 backdrop-blur-xl space-y-2">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                <span>AI & Lab Activities</span>
                <Brain className="w-4 h-4 text-indigo-400" />
              </div>
              <p className="text-3xl font-extrabold text-white font-mono tabular-nums">
                {progress.totals.aiTutorSessions +
                  progress.totals.codingPractices +
                  progress.totals.innovationProjects}
              </p>
              <p className="text-xs text-slate-400">
                Tutor sessions, coding exercises & builds
              </p>
            </div>
          </div>

          {/* Weekly Activity Bar Chart */}
          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 sm:p-8 backdrop-blur-xl space-y-6 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold text-white">Weekly Learning Activity</h3>
                <p className="text-xs text-slate-400">
                  Real activity count per day across all NEXORA modules
                </p>
              </div>
              <span className="text-xs font-mono text-blue-400 tabular-nums">
                {weeklyXpEarned} XP this week
              </span>
            </div>

            {hasAnyWeeklyActivity ? (
              <div className="grid grid-cols-7 gap-3 sm:gap-4 items-end h-48 pt-4">
                {weeklyChartData.map((day) => {
                  const barHeight = Math.max(
                    day.activityTotal > 0 ? 18 : 6,
                    Math.round((day.activityTotal / maxDailyActivities) * 100)
                  );
                  return (
                    <div key={day.dateStr} className="flex flex-col items-center justify-end h-full gap-2">
                      <span className="text-[11px] font-mono text-slate-300 tabular-nums">
                        {day.activityTotal}
                      </span>
                      <div className="w-full max-w-[42px] bg-slate-950 rounded-xl h-full flex items-end p-1 border border-white/5">
                        <div
                          className={`w-full rounded-lg transition-all duration-300 ${
                            day.activityTotal > 0
                              ? 'bg-gradient-to-t from-blue-600 to-violet-500 shadow-[0_0_12px_rgba(99,102,241,0.4)]'
                              : 'bg-slate-800/60'
                          }`}
                          style={{ height: `${barHeight}%` }}
                        ></div>
                      </div>
                      <span className="text-xs font-mono text-slate-400">{day.dayLabel}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-12 text-center rounded-2xl bg-slate-950/60 border border-white/5 space-y-2">
                <Calendar className="w-10 h-10 text-slate-600 mx-auto" />
                <p className="text-sm font-medium text-slate-300">No learning activity recorded this week yet.</p>
                <p className="text-xs text-slate-500">
                  Ask the AI Tutor, finish a quiz, or explore Knowledge Universe to see real analytics appear here.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: XP & ACTIVITY LOG */}
      {viewTab === 'history' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Transparent Reward Rules */}
          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 backdrop-blur-xl space-y-4 h-fit shadow-xl">
            <h2 className="text-base font-bold text-white">Transparent XP Rules</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              XP is awarded exclusively for genuine completed learning activities. Duplicate actions and repeated clicks cannot farm rewards.
            </p>
            <div className="space-y-2.5 text-xs">
              {[
                { label: 'AI Tutor Session', xp: '+15 XP' },
                { label: 'Subject / AI Quiz', xp: '+25 to +30 XP / correct' },
                { label: 'Knowledge Universe Article', xp: '+10 XP (once/day/article)' },
                { label: 'Study Note Created', xp: '+25 XP' },
                { label: 'Study Task or Habit Done', xp: '+15 to +20 XP (once/item)' },
                { label: 'Coding / Project Lab', xp: '+15 to +30 XP' },
                { label: 'Daily & Weekly Missions', xp: '+30 to +160 XP bonus' },
              ].map((rule, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-white/5"
                >
                  <span className="text-slate-300">{rule.label}</span>
                  <span className="font-mono font-semibold text-blue-400 tabular-nums">{rule.xp}</span>
                </div>
              ))}
            </div>
          </div>

          {/* XP History Feed */}
          <div className="lg:col-span-2 bg-slate-900/60 border border-white/10 rounded-3xl p-6 sm:p-8 backdrop-blur-xl space-y-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Verified XP & Activity History</h2>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {progress.xpHistory.length} Records
              </span>
            </div>

            {progress.xpHistory.length > 0 ? (
              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                {progress.xpHistory.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-4 rounded-2xl bg-slate-950 border border-white/5 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
                        <span className="text-blue-400">{entry.module}</span>
                        <span aria-hidden="true">&middot;</span>
                        <span>{new Date(entry.timestamp).toLocaleString()}</span>
                      </div>
                      <p className="text-sm font-semibold text-white truncate mt-0.5">
                        {entry.title}
                      </p>
                    </div>
                    <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/20 whitespace-nowrap tabular-nums shrink-0">
                      +{entry.xp} XP
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-16 text-center rounded-2xl bg-slate-950/60 border border-white/5 space-y-2">
                <History className="w-10 h-10 text-slate-600 mx-auto" />
                <p className="text-sm font-medium text-slate-300">No XP history recorded yet.</p>
                <p className="text-xs text-slate-500">
                  Complete any mission or learning activity to see your verified XP ledger.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
