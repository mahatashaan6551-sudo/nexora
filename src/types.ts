export type ActiveTab = 
  | 'home' 
  | 'overview'
  | 'tutor' 
  | 'study' 
  | 'universe' 
  | 'lab' 
  | 'assistant' 
  | 'missions'
  | 'settings';

export interface Note {
  id: string;
  title: string;
  content: string;
  subject: string;
  updatedAt: string;
  tags: string[];
}

export interface StudyTask {
  id: string;
  title: string;
  subject: string;
  dueDate: string;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
}

export interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

export interface Quiz {
  id: string;
  title: string;
  subject: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Easy' | 'Medium' | 'Hard';
  questions: QuizQuestion[];
}

export interface Mission {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  completed: boolean;
  category: 'daily' | 'weekly' | 'achievement';
  icon: string;
}

export type ActivityType =
  | 'ai_tutor_session'
  | 'quiz_completed'
  | 'knowledge_article_read'
  | 'knowledge_ai_explain'
  | 'study_note_created'
  | 'study_task_completed'
  | 'coding_practice'
  | 'innovation_project'
  | 'innovation_challenge'
  | 'life_writing'
  | 'life_habit'
  | 'life_goal'
  | 'focus_session';

export interface ActivityPayload {
  type: ActivityType;
  title: string;
  module: 'AI Tutor' | 'Study Hub' | 'AI Quiz Generator' | 'Knowledge Universe' | 'Innovation Lab' | 'Life Assistant' | 'Mission Center';
  xpAmount: number;
  /** Unique key to prevent duplicate XP rewards (e.g., "note:n1", "task:t2", "article:sci-1:2026-12-14") */
  dedupKey?: string;
  metadata?: {
    score?: number;
    total?: number;
    minutes?: number;
  };
}

export interface XpHistoryEntry {
  id: string;
  title: string;
  module: string;
  activityType: ActivityType | 'mission_bonus' | 'achievement_bonus';
  xp: number;
  date: string; // YYYY-MM-DD
  timestamp: string; // ISO string
}

export interface MissionDefinition {
  id: string;
  title: string;
  description: string;
  instructions: string[];
  targetModule: ActiveTab;
  targetModuleLabel: string;
  type: 'daily' | 'weekly';
  xpReward: number;
  targetCount: number;
  trackedTypes: ActivityType[];
  icon: 'Brain' | 'Award' | 'Globe' | 'CheckSquare' | 'Code' | 'Wrench' | 'BookOpen' | 'Sparkles';
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  criteria: string;
  xpBonus: number;
  icon: 'Compass' | 'Award' | 'Globe' | 'Code' | 'Rocket' | 'Flame' | 'BookOpen';
}

export interface ProgressState {
  xp: number;
  xpHistory: XpHistoryEntry[];
  rewardedKeys: string[];
  claimedMissionPeriods: string[]; // e.g., "daily-tutor:2026-12-14", "weekly-quizzes:2026-W50"
  unlockedAchievements: Record<string, string>; // achievementId -> ISO timestamp
  activeDates: string[]; // YYYY-MM-DD sorted unique dates with genuine learning activity
  dailyActivityCounts: Record<string, Record<string, number>>; // YYYY-MM-DD -> { [ActivityType]: count }
  totals: {
    aiTutorSessions: number;
    quizzesCompleted: number;
    highScoreQuizzes: number;
    articlesRead: number;
    studyTasksCompleted: number;
    notesCreated: number;
    codingPractices: number;
    innovationProjects: number;
    trackedMinutes: number;
  };
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface KnowledgeArticle {
  id: string;
  title: string;
  category: 'Science' | 'Mathematics' | 'Technology' | 'History' | 'Space' | 'General Knowledge';
  summary: string;
  content: string;
  readTime: string;
  imageKeyword: string;
}

export interface InnovationProject {
  id: string;
  title: string;
  category: 'Programming' | 'AI Education' | 'Robotics' | 'Science Projects';
  difficulty: string;
  description: string;
  codeSnippet?: string;
  steps: string[];
}

export type SearchFilter =
  | 'All'
  | 'Learning'
  | 'Science'
  | 'Technology'
  | 'Quizzes'
  | 'Projects'
  | 'Notes'
  | 'Tasks';

export type SearchResultGroup =
  | 'AI Tutor'
  | 'Study Notes'
  | 'Quizzes'
  | 'Knowledge Universe'
  | 'Coding & Tech Lab'
  | 'Projects & Challenges'
  | 'Tasks & Goals'
  | 'Missions & Achievements';

export interface NavigationIntent {
  tab: ActiveTab;
  tutorMode?: 'chat' | 'voice' | 'visual';
  tutorPrompt?: string;
  tutorSubject?: string;
  autoSendTutor?: boolean;
  studySubTab?: 'notes' | 'planner' | 'quizzes' | 'ai-generator';
  noteId?: string;
  quizId?: string;
  aiQuizSubject?: string;
  aiQuizTopic?: string;
  universeTopicId?: string;
  labSubTab?: 'code' | 'robotics' | 'ai' | 'projects' | 'challenges';
  labLanguage?: 'Python' | 'JavaScript' | 'HTML/CSS';
  roboticsModuleId?: string;
  projectIdea?: string;
  assistantSubTab?: 'dashboard' | 'planner' | 'habits' | 'goals' | 'writing' | 'notebook';
  missionSubTab?: 'missions' | 'achievements' | 'analytics' | 'history';
  missionId?: string;
}

export interface SearchResultItem {
  id: string;
  title: string;
  description: string;
  group: SearchResultGroup;
  filters: SearchFilter[];
  keywords: string[];
  badge?: string;
  intent: NavigationIntent;
}

export interface SearchHistoryItem {
  id: string;
  query: string;
  filter: SearchFilter;
  createdAt: string;
}

export type NotificationCategory =
  | 'study'
  | 'deadline'
  | 'daily_mission'
  | 'weekly_challenge'
  | 'habit'
  | 'quiz'
  | 'achievement'
  | 'goal'
  | 'reminder';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  category: NotificationCategory;
  read: boolean;
  createdAt: string;
  dedupKey?: string;
  actionIntent?: NavigationIntent;
}

export interface SmartReminder {
  id: string;
  title: string;
  description: string;
  datetime: string; // YYYY-MM-DDTHH:mm local datetime string
  repeat: 'once' | 'daily' | 'weekly';
  enabled: boolean;
  lastTriggeredAt?: string;
  linkedModule?: ActiveTab;
}

export interface NotificationPreferences {
  enabled: boolean;
  browserNotificationsEnabled: boolean;
  soundEnabled: boolean;
  quietHoursEnabled: boolean;
  quietStart: string; // HH:mm
  quietEnd: string; // HH:mm
  dailySummaryEnabled: boolean;
  categories: Record<NotificationCategory, boolean>;
}

export interface UserProfile {
  displayName: string;
  username: string;
  email: string;
  bio: string;
  interests: string[];
  avatarId: 'shield' | 'atom' | 'cpu' | 'compass' | 'rocket' | 'sparkles';
  avatarColor: 'blue' | 'violet' | 'cyan' | 'emerald' | 'amber';
  customAvatarDataUrl?: string;
}

export interface AppPreferences {
  theme: 'dark' | 'light';
  accentColor: 'blue' | 'violet' | 'cyan' | 'emerald';
  language: 'English' | 'Hindi' | 'Bengali';
  textSize: 'small' | 'medium' | 'large';
  reducedMotion: boolean;
  dashboardLayout: 'comfortable' | 'compact';
}

export type LearningStyleOption =
  | 'simple'
  | 'detailed'
  | 'step-by-step'
  | 'examples-first'
  | 'visual'
  | 'practice';

export interface LearningPersonalization {
  enabled: boolean;
  learningStyle: LearningStyleOption;
  difficultyLevel: 'Beginner' | 'Intermediate' | 'Advanced';
  learningGoals: string[];
}

export interface RecommendedItem {
  id: string;
  title: string;
  description: string;
  category: string;
  reason: string;
  isPersonalized: boolean;
  intent: NavigationIntent;
}


