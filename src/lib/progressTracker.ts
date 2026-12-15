import {
  AchievementDefinition,
  ActivityPayload,
  MissionDefinition,
  ProgressState,
  XpHistoryEntry,
} from '../types';
import { isSupabaseConfigured, supabase } from './supabase';

export const XP_PER_LEVEL = 200;
const STORAGE_KEY = 'nexora_progress_v2';
const LEGACY_XP_KEY = 'nexora_xp';

export const DAILY_MISSIONS: MissionDefinition[] = [
  {
    id: 'daily-tutor',
    title: 'AI Tutor Learning Session',
    description: 'Ask NEXORA AI Tutor a concept question and receive a guided explanation.',
    instructions: [
      'Open the AI Tutor module from the sidebar.',
      'Select your subject and preferred explanation depth.',
      'Send a question and wait for the Gemini explanation to complete.',
    ],
    targetModule: 'tutor',
    targetModuleLabel: 'Open AI Tutor',
    type: 'daily',
    xpReward: 40,
    targetCount: 1,
    trackedTypes: ['ai_tutor_session'],
    icon: 'Brain',
  },
  {
    id: 'daily-quiz',
    title: 'Complete a Knowledge Quiz',
    description: 'Finish any subject quiz in Study Hub or generate and complete an AI Quiz.',
    instructions: [
      'Navigate to Study Hub -> Quizzes or AI Quiz Generator.',
      'Answer all multiple-choice questions and submit the quiz.',
      'Review your explanations to complete the mission.',
    ],
    targetModule: 'study',
    targetModuleLabel: 'Go to Study Hub',
    type: 'daily',
    xpReward: 50,
    targetCount: 1,
    trackedTypes: ['quiz_completed'],
    icon: 'Award',
  },
  {
    id: 'daily-universe',
    title: 'Explore Knowledge Universe',
    description: 'Read a topic article or ask the AI Expert inside Knowledge Universe.',
    instructions: [
      'Open Knowledge Universe from the sidebar.',
      'Select any Science, Space, Technology, History, or World topic.',
      'Read the verified facts or generate an AI explanation.',
    ],
    targetModule: 'universe',
    targetModuleLabel: 'Explore Universe',
    type: 'daily',
    xpReward: 35,
    targetCount: 1,
    trackedTypes: ['knowledge_article_read', 'knowledge_ai_explain'],
    icon: 'Globe',
  },
  {
    id: 'daily-task',
    title: 'Complete a Study Task',
    description: 'Check off a study task or daily habit in Study Hub or Life Assistant.',
    instructions: [
      'Go to Study Hub -> Study Planner or Life Assistant -> Planner.',
      'Mark a scheduled task or daily habit as completed.',
    ],
    targetModule: 'study',
    targetModuleLabel: 'Open Planner',
    type: 'daily',
    xpReward: 30,
    targetCount: 1,
    trackedTypes: ['study_task_completed', 'life_habit'],
    icon: 'CheckSquare',
  },
  {
    id: 'daily-coding',
    title: 'Practice Coding in Innovation Lab',
    description: 'Analyze a Python, JavaScript, or HTML/CSS snippet with Gemini AI.',
    instructions: [
      'Open Innovation Lab -> Code Academy.',
      'Write or select a code snippet and click "Explain Code with Gemini AI".',
    ],
    targetModule: 'lab',
    targetModuleLabel: 'Open Code Academy',
    type: 'daily',
    xpReward: 40,
    targetCount: 1,
    trackedTypes: ['coding_practice'],
    icon: 'Code',
  },
  {
    id: 'daily-innovation',
    title: 'Work on an Innovation Project',
    description: 'Brainstorm a project blueprint or finish an Innovation Lab challenge.',
    instructions: [
      'Open Innovation Lab -> Project Builder or Challenges.',
      'Generate an AI project blueprint or complete an active engineering challenge.',
    ],
    targetModule: 'lab',
    targetModuleLabel: 'Open Innovation Lab',
    type: 'daily',
    xpReward: 45,
    targetCount: 1,
    trackedTypes: ['innovation_project', 'innovation_challenge'],
    icon: 'Wrench',
  },
];

export const WEEKLY_MISSIONS: MissionDefinition[] = [
  {
    id: 'weekly-quizzes',
    title: 'Weekly Quiz Marathon',
    description: 'Complete 3 quizzes across any subject or AI Quiz Generator this week.',
    instructions: [
      'Complete 3 quizzes in Study Hub or AI Quiz Generator within the current week.',
      'Each unique quiz submission counts toward your weekly goal.',
    ],
    targetModule: 'study',
    targetModuleLabel: 'Go to Quizzes',
    type: 'weekly',
    xpReward: 150,
    targetCount: 3,
    trackedTypes: ['quiz_completed'],
    icon: 'Award',
  },
  {
    id: 'weekly-tasks',
    title: 'Scholarly Consistency',
    description: 'Complete 5 study tasks, notes, or daily habits during the week.',
    instructions: [
      'Create study notes in Study Hub or complete tasks/habits in Study Planner & Life Assistant.',
      'Reach 5 completed items before the week resets.',
    ],
    targetModule: 'assistant',
    targetModuleLabel: 'Open Life Assistant',
    type: 'weekly',
    xpReward: 140,
    targetCount: 5,
    trackedTypes: ['study_task_completed', 'study_note_created', 'life_habit'],
    icon: 'BookOpen',
  },
  {
    id: 'weekly-innovation',
    title: 'Builder & Innovator',
    description: 'Complete 2 coding practices or innovation projects this week.',
    instructions: [
      'Use Code Academy AI Explainer, Project Builder, or Weekly Challenges in Innovation Lab.',
      'Complete at least 2 hands-on engineering activities.',
    ],
    targetModule: 'lab',
    targetModuleLabel: 'Visit Innovation Lab',
    type: 'weekly',
    xpReward: 160,
    targetCount: 2,
    trackedTypes: ['coding_practice', 'innovation_project', 'innovation_challenge'],
    icon: 'Sparkles',
  },
  {
    id: 'weekly-explorer',
    title: 'Cosmic Explorer',
    description: 'Read 3 different Knowledge Universe articles or AI explanations this week.',
    instructions: [
      'Explore topics across Science, Space, Technology, History, and World.',
      'Open at least 3 articles to deepen your knowledge.',
    ],
    targetModule: 'universe',
    targetModuleLabel: 'Explore Universe',
    type: 'weekly',
    xpReward: 120,
    targetCount: 3,
    trackedTypes: ['knowledge_article_read', 'knowledge_ai_explain'],
    icon: 'Globe',
  },
];

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first-discovery',
    title: 'First Discovery',
    description: 'Explored your first topic inside Knowledge Universe.',
    criteria: 'Read 1 Knowledge Universe article',
    xpBonus: 50,
    icon: 'Compass',
  },
  {
    id: 'quiz-master',
    title: 'Quiz Master',
    description: 'Achieved 80% or higher on a quiz in Study Hub or AI Quiz Generator.',
    criteria: 'Score >= 80% on any quiz',
    xpBonus: 100,
    icon: 'Award',
  },
  {
    id: 'knowledge-explorer',
    title: 'Knowledge Explorer',
    description: 'Read 3 or more articles across the Knowledge Universe.',
    criteria: 'Read 3 Knowledge Universe articles',
    xpBonus: 90,
    icon: 'Globe',
  },
  {
    id: 'coding-beginner',
    title: 'Coding Beginner',
    description: 'Analyzed and practiced code in the Innovation Lab Code Academy.',
    criteria: 'Complete 1 coding session in Innovation Lab',
    xpBonus: 75,
    icon: 'Code',
  },
  {
    id: 'innovation-starter',
    title: 'Innovation Starter',
    description: 'Designed a project blueprint or completed an innovation challenge.',
    criteria: 'Complete 1 project or challenge in Innovation Lab',
    xpBonus: 80,
    icon: 'Rocket',
  },
  {
    id: 'seven-day-learner',
    title: 'Seven-Day Learner',
    description: 'Maintained a 7-day consecutive learning streak.',
    criteria: 'Reach a 7-day learning streak',
    xpBonus: 200,
    icon: 'Flame',
  },
  {
    id: 'consistent-student',
    title: 'Consistent Student',
    description: 'Completed 5 study tasks or notes across NEXORA.',
    criteria: 'Complete 5 study tasks or notes',
    xpBonus: 100,
    icon: 'BookOpen',
  },
];

export function getTodayDateStr(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getOffsetDateStr(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return getTodayDateStr(d);
}

export function getCurrentWeekKey(date = new Date()): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getCurrentWeekDates(): string[] {
  const now = new Date();
  const day = now.getDay(); // 0 = Sun, 1 = Mon...
  const diffToMon = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMon);

  const dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    dates.push(getTodayDateStr(d));
  }
  return dates;
}

export function getDefaultProgressState(): ProgressState {
  // Preserve genuine existing XP only if user had previous XP stored, otherwise start cleanly at 0
  let initialXp = 0;
  try {
    const legacy = localStorage.getItem(LEGACY_XP_KEY);
    if (legacy && !isNaN(Number(legacy))) {
      initialXp = Math.max(0, Number(legacy));
    }
  } catch {
    initialXp = 0;
  }

  return {
    xp: initialXp,
    xpHistory: [],
    rewardedKeys: [],
    claimedMissionPeriods: [],
    unlockedAchievements: {},
    activeDates: [],
    dailyActivityCounts: {},
    totals: {
      aiTutorSessions: 0,
      quizzesCompleted: 0,
      highScoreQuizzes: 0,
      articlesRead: 0,
      studyTasksCompleted: 0,
      notesCreated: 0,
      codingPractices: 0,
      innovationProjects: 0,
      trackedMinutes: 0,
    },
  };
}

export function loadProgressState(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return getDefaultProgressState();
    }
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    const defaults = getDefaultProgressState();
    return {
      ...defaults,
      ...parsed,
      totals: {
        ...defaults.totals,
        ...(parsed.totals || {}),
      },
    };
  } catch {
    return getDefaultProgressState();
  }
}

export function saveProgressState(state: ProgressState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    localStorage.setItem(LEGACY_XP_KEY, state.xp.toString());
  } catch (err) {
    console.warn('Could not persist progress to localStorage:', err);
  }
}

export function calculateLevel(xp: number): {
  level: number;
  currentLevelXp: number;
  xpForNextLevel: number;
  progressPercent: number;
  rankTitle: string;
} {
  const safeXp = Math.max(0, xp);
  const level = Math.floor(safeXp / XP_PER_LEVEL) + 1;
  const currentLevelXp = safeXp % XP_PER_LEVEL;
  const xpForNextLevel = XP_PER_LEVEL - currentLevelXp;
  const progressPercent = Math.round((currentLevelXp / XP_PER_LEVEL) * 100);

  let rankTitle = 'Novice Seeker';
  if (level >= 10) rankTitle = 'NEXORA Luminary';
  else if (level >= 7) rankTitle = 'Grand Scholar';
  else if (level >= 5) rankTitle = 'NEXORA Master Scholar';
  else if (level >= 3) rankTitle = 'Quantum Research Specialist';
  else if (level >= 2) rankTitle = 'Dedicated Explorer';

  return { level, currentLevelXp, xpForNextLevel, progressPercent, rankTitle };
}

export function calculateStreakInfo(activeDates: string[]): {
  currentStreak: number;
  longestStreak: number;
  isActiveToday: boolean;
  wasResetDueToMissedDay: boolean;
} {
  if (!activeDates || activeDates.length === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      isActiveToday: false,
      wasResetDueToMissedDay: false,
    };
  }

  const uniqueSorted = Array.from(new Set(activeDates)).sort();
  const today = getTodayDateStr();
  const yesterday = getOffsetDateStr(-1);

  const dateSet = new Set(uniqueSorted);
  const isActiveToday = dateSet.has(today);

  // Calculate longest streak
  let longestStreak = 1;
  let running = 1;
  for (let i = 1; i < uniqueSorted.length; i++) {
    const prev = new Date(uniqueSorted[i - 1] + 'T00:00:00');
    const curr = new Date(uniqueSorted[i] + 'T00:00:00');
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86400000);
    if (diffDays === 1) {
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else if (diffDays > 1) {
      running = 1;
    }
  }

  // Calculate current streak ending today or yesterday
  let currentStreak = 0;
  let checkOffset = isActiveToday ? 0 : dateSet.has(yesterday) ? -1 : null;

  if (checkOffset !== null) {
    while (dateSet.has(getOffsetDateStr(checkOffset))) {
      currentStreak += 1;
      checkOffset -= 1;
    }
  }

  const wasResetDueToMissedDay = !isActiveToday && !dateSet.has(yesterday) && uniqueSorted.length > 0;

  return {
    currentStreak,
    longestStreak,
    isActiveToday,
    wasResetDueToMissedDay,
  };
}

export function getMissionProgressCount(mission: MissionDefinition, state: ProgressState): number {
  if (mission.type === 'daily') {
    const today = getTodayDateStr();
    const todayMap = state.dailyActivityCounts[today] || {};
    return mission.trackedTypes.reduce((sum, type) => sum + (todayMap[type] || 0), 0);
  } else {
    const weekDates = getCurrentWeekDates();
    return weekDates.reduce((weekSum, dateStr) => {
      const dayMap = state.dailyActivityCounts[dateStr] || {};
      const dayCount = mission.trackedTypes.reduce((sum, type) => sum + (dayMap[type] || 0), 0);
      return weekSum + dayCount;
    }, 0);
  }
}

export function getMissionPeriodKey(mission: MissionDefinition): string {
  const period = mission.type === 'daily' ? getTodayDateStr() : getCurrentWeekKey();
  return `${mission.id}:${period}`;
}

export function applyActivityToProgress(
  prevState: ProgressState,
  payload: ActivityPayload
): {
  nextState: ProgressState;
  xpAwarded: number;
  newlyUnlockedAchievements: AchievementDefinition[];
  newlyCompletedMissions: MissionDefinition[];
} {
  // Check deduplication key to prevent duplicate XP rewards
  if (payload.dedupKey && prevState.rewardedKeys.includes(payload.dedupKey)) {
    return {
      nextState: prevState,
      xpAwarded: 0,
      newlyUnlockedAchievements: [],
      newlyCompletedMissions: [],
    };
  }

  const today = getTodayDateStr();
  const nowIso = new Date().toISOString();
  let totalXpAdded = Math.max(0, payload.xpAmount);

  const nextRewardedKeys = payload.dedupKey
    ? [...prevState.rewardedKeys, payload.dedupKey]
    : [...prevState.rewardedKeys];

  const nextActiveDates = prevState.activeDates.includes(today)
    ? [...prevState.activeDates]
    : [...prevState.activeDates, today].sort();

  const todayCounts = { ...(prevState.dailyActivityCounts[today] || {}) };
  todayCounts[payload.type] = (todayCounts[payload.type] || 0) + 1;

  const nextDailyActivityCounts = {
    ...prevState.dailyActivityCounts,
    [today]: todayCounts,
  };

  const nextTotals = { ...prevState.totals };
  if (payload.type === 'ai_tutor_session') nextTotals.aiTutorSessions += 1;
  if (payload.type === 'quiz_completed') {
    nextTotals.quizzesCompleted += 1;
    const score = payload.metadata?.score ?? 0;
    const total = payload.metadata?.total ?? 0;
    if (total > 0 && score / total >= 0.8) {
      nextTotals.highScoreQuizzes += 1;
    }
  }
  if (payload.type === 'knowledge_article_read' || payload.type === 'knowledge_ai_explain') {
    nextTotals.articlesRead += 1;
  }
  if (payload.type === 'study_task_completed' || payload.type === 'life_habit') {
    nextTotals.studyTasksCompleted += 1;
  }
  if (payload.type === 'study_note_created') {
    nextTotals.notesCreated += 1;
  }
  if (payload.type === 'coding_practice') {
    nextTotals.codingPractices += 1;
  }
  if (payload.type === 'innovation_project' || payload.type === 'innovation_challenge') {
    nextTotals.innovationProjects += 1;
  }
  if (payload.metadata?.minutes && payload.metadata.minutes > 0) {
    nextTotals.trackedMinutes += payload.metadata.minutes;
  }

  const newEntries: XpHistoryEntry[] = [];
  if (payload.xpAmount > 0) {
    newEntries.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: payload.title,
      module: payload.module,
      activityType: payload.type,
      xp: payload.xpAmount,
      date: today,
      timestamp: nowIso,
    });
  }

  let workingState: ProgressState = {
    ...prevState,
    xp: prevState.xp + totalXpAdded,
    xpHistory: [...newEntries, ...prevState.xpHistory].slice(0, 100),
    rewardedKeys: nextRewardedKeys,
    activeDates: nextActiveDates,
    dailyActivityCounts: nextDailyActivityCounts,
    totals: nextTotals,
  };

  // Automatically evaluate and award missions completed by this genuine activity (once per period!)
  const newlyCompletedMissions: MissionDefinition[] = [];
  const allMissions = [...DAILY_MISSIONS, ...WEEKLY_MISSIONS];
  const nextClaimedMissions = [...workingState.claimedMissionPeriods];

  for (const mission of allMissions) {
    const periodKey = getMissionPeriodKey(mission);
    if (!nextClaimedMissions.includes(periodKey)) {
      const count = getMissionProgressCount(mission, workingState);
      if (count >= mission.targetCount) {
        nextClaimedMissions.push(periodKey);
        newlyCompletedMissions.push(mission);
        totalXpAdded += mission.xpReward;
        workingState = {
          ...workingState,
          xp: workingState.xp + mission.xpReward,
          xpHistory: [
            {
              id: `mission-${mission.id}-${Date.now()}`,
              title: `Mission Completed: ${mission.title}`,
              module: 'Mission Center',
              activityType: 'mission_bonus' as const,
              xp: mission.xpReward,
              date: today,
              timestamp: nowIso,
            },
            ...workingState.xpHistory,
          ].slice(0, 100),
        };
      }
    }
  }
  workingState.claimedMissionPeriods = nextClaimedMissions;

  // Evaluate achievements
  const streak = calculateStreakInfo(workingState.activeDates);
  const newlyUnlockedAchievements: AchievementDefinition[] = [];
  const nextUnlocked = { ...workingState.unlockedAchievements };

  const achievementChecks: Record<string, boolean> = {
    'first-discovery': workingState.totals.articlesRead >= 1,
    'quiz-master': workingState.totals.highScoreQuizzes >= 1,
    'knowledge-explorer': workingState.totals.articlesRead >= 3,
    'coding-beginner': workingState.totals.codingPractices >= 1,
    'innovation-starter': workingState.totals.innovationProjects >= 1,
    'seven-day-learner': streak.longestStreak >= 7,
    'consistent-student': (workingState.totals.studyTasksCompleted + workingState.totals.notesCreated) >= 5,
  };

  for (const ach of ACHIEVEMENTS) {
    if (!nextUnlocked[ach.id] && achievementChecks[ach.id]) {
      nextUnlocked[ach.id] = nowIso;
      newlyUnlockedAchievements.push(ach);
      totalXpAdded += ach.xpBonus;
      workingState = {
        ...workingState,
        xp: workingState.xp + ach.xpBonus,
        xpHistory: [
          {
            id: `ach-${ach.id}-${Date.now()}`,
            title: `Achievement Unlocked: ${ach.title}`,
            module: 'Mission Center',
            activityType: 'achievement_bonus' as const,
            xp: ach.xpBonus,
            date: today,
            timestamp: nowIso,
          },
          ...workingState.xpHistory,
        ].slice(0, 100),
      };
    }
  }
  workingState.unlockedAchievements = nextUnlocked;

  return {
    nextState: workingState,
    xpAwarded: totalXpAdded,
    newlyUnlockedAchievements,
    newlyCompletedMissions,
  };
}

export async function syncProgressToSupabase(
  userId: string,
  state: ProgressState,
  newlyUnlockedAchievements: AchievementDefinition[]
): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !userId) return;

  try {
    const { level } = calculateLevel(state.xp);

    // Sync profile XP & level
    await supabase.from('profiles').upsert({
      id: userId,
      xp: state.xp,
      level,
    }, { onConflict: 'id' });

    // Sync newly unlocked achievements
    for (const ach of newlyUnlockedAchievements) {
      const { data: existing } = await supabase
        .from('achievements')
        .select('id')
        .eq('user_id', userId)
        .eq('title', ach.title)
        .maybeSingle();

      if (!existing) {
        await supabase.from('achievements').insert({
          user_id: userId,
          title: ach.title,
          description: ach.description,
          earned_at: new Date().toISOString(),
        });
      }
    }

    // Sync Mission Center progress summary in learning_progress
    const missionCount = DAILY_MISSIONS.filter((m) =>
      state.claimedMissionPeriods.includes(getMissionPeriodKey(m))
    ).length;

    const { data: existingProgress } = await supabase
      .from('learning_progress')
      .select('id')
      .eq('user_id', userId)
      .eq('category', 'Mission Center')
      .maybeSingle();

    if (existingProgress) {
      await supabase
        .from('learning_progress')
        .update({
          completed_items: missionCount,
          total_items: DAILY_MISSIONS.length,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existingProgress.id);
    } else {
      await supabase.from('learning_progress').insert({
        user_id: userId,
        category: 'Mission Center',
        completed_items: missionCount,
        total_items: DAILY_MISSIONS.length,
      });
    }
  } catch (err) {
    console.warn('Supabase progress sync skipped or failed:', err);
  }
}

export async function fetchCloudProgressSnapshot(userId: string): Promise<{
  xp?: number;
  achievements?: string[];
} | null> {
  if (!isSupabaseConfigured || !supabase || !userId) return null;
  try {
    const { data: profile } = await supabase
      .from('profiles')
      .select('xp')
      .eq('id', userId)
      .maybeSingle();

    const { data: achRows } = await supabase
      .from('achievements')
      .select('title')
      .eq('user_id', userId);

    return {
      xp: typeof profile?.xp === 'number' ? profile.xp : undefined,
      achievements: Array.isArray(achRows) ? achRows.map((r) => r.title) : [],
    };
  } catch {
    return null;
  }
}
