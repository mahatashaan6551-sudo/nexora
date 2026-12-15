import {
  AppPreferences,
  LearningPersonalization,
  NavigationIntent,
  Note,
  ProgressState,
  RecommendedItem,
  UserProfile,
} from '../types';
import { getApiUrl } from './api';

export interface QuizHistoryEntry {
  title: string;
  score: number;
  total: number;
  date: string;
  subject?: string;
}

export interface LearningInsights {
  frequentlyStudiedSubjects: { subject: string; count: number }[];
  completedTopicsCount: number;
  quizPerformance: {
    totalQuizzes: number;
    averageScorePct: number | null;
    recentTrend: 'Improving' | 'Steady' | 'Needs Review' | 'No quizzes yet';
    weakSubjects: string[];
  };
  learningGoals: string[];
  suggestedRevisionAreas: string[];
  hasPersonalData: boolean;
}

const RECS_STORAGE_KEY = 'nexora_recommendations_v1';
const DISMISSED_RECS_KEY = 'nexora_dismissed_recs_v1';

function safeReadArray<T>(key: string): T[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function extractSubjectFromTitle(title: string): string {
  const lower = title.toLowerCase();
  if (lower.includes('physics') || lower.includes('quantum')) return 'Physics';
  if (lower.includes('chem')) return 'Chemistry';
  if (lower.includes('bio') || lower.includes('dna') || lower.includes('crispr')) return 'Biology';
  if (lower.includes('math') || lower.includes('calculus') || lower.includes('algebra')) return 'Mathematics';
  if (lower.includes('robot')) return 'Robotics';
  if (lower.includes('python') || lower.includes('javascript') || lower.includes('code') || lower.includes('html')) return 'Coding & CS';
  if (lower.includes('ai') || lower.includes('neural') || lower.includes('machine')) return 'AI & ML';
  if (lower.includes('space') || lower.includes('planet') || lower.includes('black hole')) return 'Space';
  return 'General Knowledge';
}

export function computeLearningInsights(
  progress: ProgressState,
  learningPrefs: LearningPersonalization
): LearningInsights {
  const quizHistory = safeReadArray<QuizHistoryEntry>('nexora_quiz_history');
  const notes = safeReadArray<Note>('nexora_notes');

  const subjectCounts: Record<string, number> = {};
  const addCount = (subj: string) => {
    const clean = subj.trim() || 'General Knowledge';
    subjectCounts[clean] = (subjectCounts[clean] || 0) + 1;
  };

  quizHistory.forEach((q) => addCount(q.subject || extractSubjectFromTitle(q.title)));
  notes.forEach((n) => addCount(n.subject || extractSubjectFromTitle(n.title)));
  progress.xpHistory.forEach((act) => {
    const inferred = extractSubjectFromTitle(act.title);
    if (inferred !== 'General Knowledge') addCount(inferred);
  });

  const frequentlyStudiedSubjects = Object.entries(subjectCounts)
    .map(([subject, count]) => ({ subject, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);

  let averageScorePct: number | null = null;
  let recentTrend: LearningInsights['quizPerformance']['recentTrend'] = 'No quizzes yet';
  const weakSubjectsSet = new Set<string>();

  if (quizHistory.length > 0) {
    const pcts = quizHistory
      .filter((q) => q.total > 0)
      .map((q) => Math.round((q.score / q.total) * 100));

    if (pcts.length > 0) {
      averageScorePct = Math.round(pcts.reduce((acc, p) => acc + p, 0) / pcts.length);
      if (pcts.length >= 2) {
        const latest = pcts[0];
        const prevAvg = pcts.slice(1).reduce((a, b) => a + b, 0) / (pcts.length - 1);
        if (latest >= prevAvg + 5) recentTrend = 'Improving';
        else if (latest + 8 < prevAvg || averageScorePct < 60) recentTrend = 'Needs Review';
        else recentTrend = 'Steady';
      } else {
        recentTrend = pcts[0] < 60 ? 'Needs Review' : 'Steady';
      }

      quizHistory.forEach((q) => {
        if (q.total > 0 && q.score / q.total < 0.7) {
          weakSubjectsSet.add(q.subject || extractSubjectFromTitle(q.title));
        }
      });
    }
  }

  const weakSubjects = Array.from(weakSubjectsSet);
  const completedTopicsCount =
    progress.totals.quizzesCompleted +
    progress.totals.articlesRead +
    progress.totals.codingPractices +
    progress.totals.aiTutorSessions;

  const hasPersonalData =
    quizHistory.length > 0 || progress.xp >= 30 || learningPrefs.learningGoals.length > 0;

  return {
    frequentlyStudiedSubjects,
    completedTopicsCount,
    quizPerformance: {
      totalQuizzes: quizHistory.length,
      averageScorePct,
      recentTrend,
      weakSubjects,
    },
    learningGoals: learningPrefs.learningGoals,
    suggestedRevisionAreas: weakSubjects,
    hasPersonalData,
  };
}

export function loadDismissedRecIds(): string[] {
  return safeReadArray<string>(DISMISSED_RECS_KEY);
}

export function dismissRecId(id: string): string[] {
  const current = loadDismissedRecIds();
  const next = Array.from(new Set([...current, id])).slice(-50);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(DISMISSED_RECS_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore
  }
  return next;
}

export function clearDismissedRecIds(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(DISMISSED_RECS_KEY);
    }
  } catch {
    // ignore
  }
}

export function loadCachedRecommendations(): RecommendedItem[] {
  return safeReadArray<RecommendedItem>(RECS_STORAGE_KEY);
}

export function saveCachedRecommendations(items: RecommendedItem[]): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(RECS_STORAGE_KEY, JSON.stringify(items));
    }
  } catch {
    // ignore
  }
}

export function clearRecommendationsHistory(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(RECS_STORAGE_KEY);
      localStorage.removeItem(DISMISSED_RECS_KEY);
    }
  } catch {
    // ignore
  }
}

export function buildStarterRecommendations(
  profile: UserProfile,
  learningPrefs: LearningPersonalization,
  insights: LearningInsights,
  dismissedIds: string[]
): RecommendedItem[] {
  const items: RecommendedItem[] = [];

  if (learningPrefs.enabled && insights.quizPerformance.weakSubjects.length > 0) {
    const weakSubj = insights.quizPerformance.weakSubjects[0];
    items.push({
      id: `starter-revise-${weakSubj.toLowerCase()}`,
      title: `Revise ${weakSubj} Core Concepts`,
      description: `Your recent ${weakSubj} quiz scores indicate a good opportunity to review fundamentals with AI Tutor.`,
      category: weakSubj,
      reason: 'Based on recent quiz performance',
      isPersonalized: true,
      intent: {
        tab: 'tutor',
        tutorSubject: ['Physics', 'Chemistry', 'Biology', 'Mathematics', 'Computer Science'].includes(weakSubj)
          ? weakSubj
          : 'General',
        tutorPrompt: `Help me revise key concepts in ${weakSubj} step by step.`,
      },
    });
  }

  if (learningPrefs.enabled && profile.interests.length > 0) {
    const primaryInterest = profile.interests[0];
    items.push({
      id: `starter-interest-${primaryInterest.toLowerCase()}`,
      title: `${primaryInterest} Practice Quiz`,
      description: `Test your ${learningPrefs.difficultyLevel.toLowerCase()} understanding in ${primaryInterest}.`,
      category: primaryInterest,
      reason: `Matches your selected interest (${primaryInterest})`,
      isPersonalized: true,
      intent: {
        tab: 'study',
        studySubTab: 'ai-generator',
        aiQuizTopic: primaryInterest,
      },
    });
  }

  const starterPool: RecommendedItem[] = [
    {
      id: 'starter-quantum',
      title: 'Explore Quantum Entanglement & Space',
      description: 'Read an interactive breakdown of black holes and quantum physics in Knowledge Universe.',
      category: 'Science & Space',
      reason: 'Popular NEXORA starter guide',
      isPersonalized: false,
      intent: { tab: 'universe', universeTopicId: 'sci-1' },
    },
    {
      id: 'starter-python',
      title: 'Interactive Python & AI Coding Lab',
      description: 'Run code examples in Code Academy and get AI-assisted explanations line by line.',
      category: 'Technology',
      reason: 'General starter recommendation',
      isPersonalized: false,
      intent: { tab: 'lab', labSubTab: 'code', labLanguage: 'Python' },
    },
    {
      id: 'starter-voice-ai',
      title: 'Try Hands-Free Voice AI Tutor',
      description: 'Ask a study question aloud using the integrated Voice AI mode and listen to spoken explanations.',
      category: 'AI Learning',
      reason: 'General starter recommendation',
      isPersonalized: false,
      intent: { tab: 'tutor', tutorMode: 'voice' },
    },
    {
      id: 'starter-visual-ai',
      title: 'Analyze a Diagram or Note Photo',
      description: 'Upload a textbook page, chemistry equation, or physics diagram for step-by-step explanations.',
      category: 'Visual AI',
      reason: 'General starter recommendation',
      isPersonalized: false,
      intent: { tab: 'tutor', tutorMode: 'visual' },
    },
  ];

  const merged = [...items, ...starterPool].filter((r) => !dismissedIds.includes(r.id));
  return merged.slice(0, 4);
}

function mapActionToIntent(actionTarget: string, subject: string, topic: string): NavigationIntent {
  const cleanSubj = ['Physics', 'Chemistry', 'Biology', 'Mathematics', 'Computer Science'].includes(subject)
    ? subject
    : 'General';

  switch (actionTarget) {
    case 'quiz':
      return {
        tab: 'study',
        studySubTab: 'ai-generator',
        aiQuizSubject: cleanSubj === 'General' ? 'General Knowledge' : cleanSubj,
        aiQuizTopic: topic,
      };
    case 'universe':
      return { tab: 'universe' };
    case 'lab':
      return { tab: 'lab', labSubTab: 'code' };
    case 'voice':
      return { tab: 'tutor', tutorMode: 'voice', tutorSubject: cleanSubj };
    case 'visual':
      return { tab: 'tutor', tutorMode: 'visual', tutorSubject: cleanSubj };
    case 'tutor':
    default:
      return {
        tab: 'tutor',
        tutorSubject: cleanSubj,
        tutorPrompt: `Teach me about ${topic} using a ${cleanSubj} approach.`,
      };
  }
}

export async function fetchGeminiRecommendations(
  profile: UserProfile,
  learningPrefs: LearningPersonalization,
  appPrefs: AppPreferences,
  insights: LearningInsights,
  dismissedIds: string[]
): Promise<RecommendedItem[]> {
  // Sanitized non-PII educational context only (never send email, account IDs, or private notes)
  const educationalContext = {
    language: appPrefs.language,
    interests: profile.interests.slice(0, 6),
    learningStyle: learningPrefs.learningStyle,
    difficultyLevel: learningPrefs.difficultyLevel,
    learningGoals: learningPrefs.learningGoals.slice(0, 4),
    frequentlyStudiedSubjects: insights.frequentlyStudiedSubjects,
    weakSubjects: insights.quizPerformance.weakSubjects,
    completedTopicsCount: insights.completedTopicsCount,
  };

  const prompt = `Generate exactly 4 concise learning recommendations for a student on NEXORA using only this educational context:
${JSON.stringify(educationalContext)}

Return a JSON array of 4 objects with keys:
- "id": short kebab-case unique id
- "title": crisp title (max 55 chars)
- "description": helpful 1-sentence reason & preview (max 120 chars)
- "category": short subject label (e.g. "Physics", "Coding", "AI Quiz")
- "reason": short explanation why this fits (e.g. "Supports your Physics interest" or "Builds on completed quizzes")
- "actionTarget": one of "tutor" | "quiz" | "universe" | "lab" | "voice" | "visual"
- "subject": one of "Physics" | "Chemistry" | "Biology" | "Mathematics" | "Computer Science" | "General"
- "topic": concise 2-5 word topic name

Keep all recommendations safe, accurate, and in ${appPrefs.language}. Do not invent fake user statistics.`;

  const res = await fetch(getApiUrl('/api/gemini'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt,
      language: appPrefs.language,
      responseMimeType: 'application/json',
      systemInstruction:
        'You are an educational curriculum recommender. Output strictly a valid JSON array with no markdown wrappers.',
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to generate recommendations.');
  }

  let rawText = String(data.text || '').trim();
  if (rawText.startsWith('```')) {
    rawText = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }

  const parsed = JSON.parse(rawText);
  if (!Array.isArray(parsed)) {
    throw new Error('Unexpected response format from AI recommendation service.');
  }

  const mapped: RecommendedItem[] = parsed
    .slice(0, 6)
    .map((entry: any, idx: number): RecommendedItem => {
      const id = String(entry.id || `ai-rec-${Date.now()}-${idx}`);
      const subject = String(entry.subject || 'General');
      const topic = String(entry.topic || entry.title || 'Core Concepts');
      const actionTarget = String(entry.actionTarget || 'tutor');
      return {
        id,
        title: String(entry.title || 'Recommended Topic').slice(0, 70),
        description: String(entry.description || '').slice(0, 150),
        category: String(entry.category || subject),
        reason: String(entry.reason || 'Tailored to your learning profile'),
        isPersonalized: Boolean(learningPrefs.enabled && (insights.hasPersonalData || profile.interests.length > 0)),
        intent: mapActionToIntent(actionTarget, subject, topic),
      };
    })
    .filter((item) => !dismissedIds.includes(item.id))
    .slice(0, 4);

  saveCachedRecommendations(mapped);
  return mapped;
}
