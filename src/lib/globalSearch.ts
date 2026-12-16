import {
  Note,
  ProgressState,
  SearchFilter,
  SearchResultGroup,
  SearchResultItem,
  StudyTask,
} from '../types';
import { INITIAL_QUIZZES, INNOVATION_PROJECTS, KNOWLEDGE_ARTICLES } from '../data';
import {
  AI_ACADEMY_MODULES,
  AI_QUIZ_SUBJECTS,
  AI_TUTOR_PROMPTS,
  AI_TUTOR_SUBJECTS,
  CODE_ACADEMY_LESSONS,
  ROBOTICS_MODULES,
  UNIVERSE_TOPICS,
} from './searchCatalog';
import { ACHIEVEMENTS, DAILY_MISSIONS, WEEKLY_MISSIONS } from './progressTracker';

export const SEARCH_FILTERS: SearchFilter[] = [
  'All',
  'Learning',
  'Science',
  'Technology',
  'Quizzes',
  'Projects',
  'Notes',
  'Tasks',
];

function safeReadArray<T>(key: string, fallback: T[] = []): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function classifySubjectFilters(subject: string): SearchFilter[] {
  const lower = subject.toLowerCase();
  const filters: SearchFilter[] = ['Learning'];
  if (
    lower.includes('science') ||
    lower.includes('physics') ||
    lower.includes('chem') ||
    lower.includes('bio') ||
    lower.includes('math') ||
    lower.includes('space')
  ) {
    filters.push('Science');
  }
  if (
    lower.includes('tech') ||
    lower.includes('computer') ||
    lower.includes('ai') ||
    lower.includes('code') ||
    lower.includes('robot') ||
    lower.includes('python') ||
    lower.includes('javascript')
  ) {
    filters.push('Technology');
  }
  return filters;
}

export function buildGlobalSearchIndex(progress?: ProgressState): SearchResultItem[] {
  const items: SearchResultItem[] = [];

  // 1. AI Tutor Subjects & Sample Topics
  AI_TUTOR_SUBJECTS.forEach((subject) => {
    items.push({
      id: `tutor-subj-${subject}`,
      title: `AI Tutor: ${subject} Guidance`,
      description: `Start an interactive Gemini-powered tutoring session focused on ${subject}.`,
      group: 'AI Tutor',
      filters: Array.from(new Set(['Learning', ...classifySubjectFilters(subject)])),
      keywords: ['ai tutor', 'gemini', 'chat', 'learn', subject],
      badge: subject,
      intent: {
        tab: 'tutor',
        tutorSubject: subject,
      },
    });
  });

  AI_TUTOR_PROMPTS.forEach((p, idx) => {
    items.push({
      id: `tutor-prompt-${idx}`,
      title: p.prompt,
      description: p.summary,
      group: 'AI Tutor',
      filters: Array.from(new Set(['Learning', ...classifySubjectFilters(p.subject)])),
      keywords: ['ai tutor', 'topic', p.subject, p.prompt, p.summary],
      badge: p.subject,
      intent: {
        tab: 'tutor',
        tutorSubject: p.subject,
        tutorPrompt: p.prompt,
      },
    });
  });

  items.push(
    {
      id: 'tutor-mode-voice',
      title: 'Voice AI & Conversational Tutor',
      description: 'Speak with NEXORA AI Tutor using speech-to-text microphone input and natural spoken responses.',
      group: 'AI Tutor',
      filters: ['Learning', 'Technology'],
      keywords: ['voice', 'microphone', 'speech', 'audio', 'speak', 'talk', 'hindi', 'bengali', 'assistant'],
      badge: 'Voice AI',
      intent: {
        tab: 'tutor',
        tutorMode: 'voice',
      },
    },
    {
      id: 'tutor-mode-visual',
      title: 'Visual & Document AI Intelligence',
      description: 'Upload images, study notes, PDFs, or capture photos with your camera for AI diagram and homework analysis.',
      group: 'AI Tutor',
      filters: ['Learning', 'Science', 'Technology'],
      keywords: ['camera', 'image', 'photo', 'diagram', 'pdf', 'document', 'scan', 'visual', 'homework'],
      badge: 'Visual AI',
      intent: {
        tab: 'tutor',
        tutorMode: 'visual',
      },
    }
  );

  // 2. Study Hub Notes (from actual localStorage or defaults)
  const defaultNotes: Note[] = [
    {
      id: 'n1',
      title: 'Quantum Mechanics Summary',
      subject: 'Science',
      content: 'Wave-particle duality, Schrödinger equation, and quantization of energy levels in hydrogen atoms.',
      updatedAt: '2026-12-14',
      tags: ['Physics', 'Quantum'],
    },
    {
      id: 'n2',
      title: 'Neural Network Architecture',
      subject: 'Technology',
      content: 'Feedforward networks, backpropagation calculus, activation functions (ReLU, Sigmoid), and optimizer algorithms.',
      updatedAt: '2026-12-13',
      tags: ['AI', 'Deep Learning'],
    },
  ];
  const studyNotes = safeReadArray<Note>('nexora_notes', defaultNotes);
  studyNotes.forEach((note) => {
    items.push({
      id: `study-note-${note.id}`,
      title: note.title,
      description: note.content.slice(0, 120) + (note.content.length > 120 ? '...' : ''),
      group: 'Study Notes',
      filters: Array.from(new Set<SearchFilter>(['Notes', ...classifySubjectFilters(note.subject), ...note.tags.flatMap(classifySubjectFilters)])),
      keywords: [note.subject, ...note.tags, note.content],
      badge: note.subject,
      intent: {
        tab: 'study',
        studySubTab: 'notes',
        noteId: note.id,
      },
    });
  });

  // Life Assistant Personal Notebook notes
  const defaultNotebook = [
    {
      id: 'n1',
      title: 'Project Ideas for AI Tutor',
      content: 'Explore integration of voice transcription and real-time reasoning.',
      category: 'AI',
      pinned: true,
      updatedAt: '2026-12-14',
    },
    {
      id: 'n2',
      title: 'Calculus Formulas',
      content: 'Integration by parts: ∫ u dv = uv - ∫ v du',
      category: 'Math',
      pinned: false,
      updatedAt: '2026-12-13',
    },
  ];
  const notebookNotes = safeReadArray<{ id: string; title: string; content: string; category: string }>(
    'nexora_notebook',
    defaultNotebook
  );
  notebookNotes.forEach((note) => {
    items.push({
      id: `notebook-${note.id}`,
      title: note.title,
      description: note.content.slice(0, 120) + (note.content.length > 120 ? '...' : ''),
      group: 'Study Notes',
      filters: Array.from(new Set<SearchFilter>(['Notes', ...classifySubjectFilters(note.category)])),
      keywords: ['notebook', note.category, note.content],
      badge: `Notebook · ${note.category}`,
      intent: {
        tab: 'assistant',
        assistantSubTab: 'notebook',
      },
    });
  });

  // 3. Quizzes (Study Hub Interactive Quizzes + AI Quiz Generator Subjects + History)
  INITIAL_QUIZZES.forEach((quiz) => {
    items.push({
      id: `quiz-${quiz.id}`,
      title: quiz.title,
      description: `${quiz.difficulty} interactive quiz in ${quiz.subject} (${quiz.questions.length} questions).`,
      group: 'Quizzes',
      filters: Array.from(new Set<SearchFilter>(['Quizzes', 'Learning', ...classifySubjectFilters(quiz.subject)])),
      keywords: ['quiz', quiz.subject, quiz.difficulty, ...quiz.questions.map((q) => q.question)],
      badge: quiz.subject,
      intent: {
        tab: 'study',
        studySubTab: 'quizzes',
        quizId: quiz.id,
      },
    });
  });

  AI_QUIZ_SUBJECTS.forEach((subj) => {
    items.push({
      id: `ai-quiz-subj-${subj}`,
      title: `AI Quiz Generator: ${subj}`,
      description: `Generate a custom multiple-choice ${subj} quiz at Easy, Medium, or Hard difficulty.`,
      group: 'Quizzes',
      filters: Array.from(new Set<SearchFilter>(['Quizzes', 'Learning', ...classifySubjectFilters(subj)])),
      keywords: ['quiz generator', 'ai quiz', 'mcq', 'test', subj],
      badge: 'AI Quiz',
      intent: {
        tab: 'study',
        studySubTab: 'ai-generator',
        aiQuizSubject: subj,
      },
    });
  });

  const quizHistory = safeReadArray<{ title: string; score: number; total: number; date: string }>(
    'nexora_quiz_history',
    []
  );
  quizHistory.forEach((item, idx) => {
    items.push({
      id: `quiz-hist-${idx}`,
      title: `Completed Quiz: ${item.title}`,
      description: `Scored ${item.score}/${item.total} on ${item.date}. Open AI Quiz Generator to practice again.`,
      group: 'Quizzes',
      filters: Array.from(new Set<SearchFilter>(['Quizzes', ...classifySubjectFilters(item.title)])),
      keywords: ['quiz result', 'history', item.title],
      badge: `${item.score}/${item.total}`,
      intent: {
        tab: 'study',
        studySubTab: 'ai-generator',
        aiQuizTopic: item.title.split('(')[0].trim(),
      },
    });
  });

  // 4. Knowledge Universe Topics + Study Articles
  UNIVERSE_TOPICS.forEach((topic) => {
    const extraFilter: SearchFilter[] = [];
    if (topic.category === 'Science' || topic.category === 'Space') extraFilter.push('Science');
    if (topic.category === 'Technology') extraFilter.push('Technology');

    items.push({
      id: `universe-${topic.id}`,
      title: topic.title,
      description: topic.summary,
      group: 'Knowledge Universe',
      filters: Array.from(new Set<SearchFilter>(['Learning', ...extraFilter])),
      keywords: [topic.category, topic.subcategoryId, topic.difficulty, topic.content, ...topic.verifiedFacts],
      badge: `${topic.category} · ${topic.subcategoryId}`,
      intent: {
        tab: 'universe',
        universeTopicId: topic.id,
      },
    });
  });

  // Include any additional articles from data.ts not already represented in UNIVERSE_TOPICS
  KNOWLEDGE_ARTICLES.forEach((art) => {
    items.push({
      id: `article-${art.id}`,
      title: art.title,
      description: art.summary,
      group: 'Knowledge Universe',
      filters: Array.from(new Set<SearchFilter>(['Learning', ...classifySubjectFilters(art.category)])),
      keywords: [art.category, art.imageKeyword, art.content],
      badge: art.category,
      intent: {
        tab: 'universe',
      },
    });
  });

  // 5. Coding Lessons, Robotics & AI Academy
  CODE_ACADEMY_LESSONS.forEach((lesson) => {
    items.push({
      id: lesson.id,
      title: lesson.title,
      description: lesson.description,
      group: 'Coding & Tech Lab',
      filters: ['Learning', 'Technology'],
      keywords: ['coding', 'code academy', 'programming', lesson.language, lesson.code],
      badge: lesson.language,
      intent: {
        tab: 'lab',
        labSubTab: 'code',
        labLanguage: lesson.language,
      },
    });
  });

  ROBOTICS_MODULES.forEach((mod) => {
    items.push({
      id: mod.id,
      title: mod.title,
      description: mod.desc,
      group: 'Coding & Tech Lab',
      filters: ['Learning', 'Technology', 'Science'],
      keywords: ['robotics', 'hardware', 'electronics', mod.title, mod.desc],
      badge: 'Robotics',
      intent: {
        tab: 'lab',
        labSubTab: 'robotics',
        roboticsModuleId: mod.id,
      },
    });
  });

  AI_ACADEMY_MODULES.forEach((mod) => {
    items.push({
      id: mod.id,
      title: mod.title,
      description: mod.desc,
      group: 'Coding & Tech Lab',
      filters: ['Learning', 'Technology'],
      keywords: ['ai academy', 'artificial intelligence', 'ml', mod.title, mod.desc],
      badge: 'AI Academy',
      intent: {
        tab: 'lab',
        labSubTab: 'ai',
      },
    });
  });

  // 6. Innovation Projects & Challenges
  INNOVATION_PROJECTS.forEach((proj) => {
    items.push({
      id: `innov-proj-${proj.id}`,
      title: proj.title,
      description: proj.description,
      group: 'Projects & Challenges',
      filters: Array.from(new Set<SearchFilter>(['Projects', 'Technology', ...classifySubjectFilters(proj.category)])),
      keywords: ['project', proj.category, proj.difficulty, ...proj.steps],
      badge: proj.category,
      intent: {
        tab: 'lab',
        labSubTab: 'projects',
        projectIdea: proj.title,
      },
    });
  });

  const defaultChallenges = [
    { id: 'c1', title: 'Smart Plant Watering Bot', category: 'Robotics & IoT', xp: 100, completed: false },
    { id: 'c2', title: 'Sentiment Analysis Python Script', category: 'AI & NLP', xp: 120, completed: false },
    { id: 'c3', title: 'Responsive CSS Glassmorphism Dashboard', category: 'Frontend', xp: 80, completed: false },
  ];
  const labChallenges = safeReadArray<{ id: string; title: string; category: string; xp: number; completed: boolean }>(
    'nexora_lab_challenges',
    defaultChallenges
  );
  labChallenges.forEach((c) => {
    items.push({
      id: `lab-challenge-${c.id}`,
      title: c.title,
      description: `${c.category} challenge (+${c.xp} XP) — ${c.completed ? 'Completed' : 'Active in Innovation Lab'}.`,
      group: 'Projects & Challenges',
      filters: ['Projects', 'Technology'],
      keywords: ['challenge', 'innovation lab', c.category, c.title],
      badge: c.completed ? 'Completed' : `+${c.xp} XP`,
      intent: {
        tab: 'lab',
        labSubTab: 'challenges',
      },
    });
  });

  // 7. Tasks, Habits & Goals (Study Hub Tasks + Life Assistant Tasks, Habits, Goals)
  const defaultStudyTasks: StudyTask[] = [
    { id: 't1', title: 'Complete Quantum Physics Quiz', subject: 'Science', dueDate: 'Today', completed: false, priority: 'high' },
    { id: 't2', title: 'Review Calculus derivatives formulas', subject: 'Mathematics', dueDate: 'Tomorrow', completed: true, priority: 'medium' },
    { id: 't3', title: 'Read AI ethics and safety guidelines', subject: 'Technology', dueDate: 'Dec 18', completed: false, priority: 'low' },
  ];
  const studyTasks = safeReadArray<StudyTask>('nexora_tasks', defaultStudyTasks);
  studyTasks.forEach((t) => {
    items.push({
      id: `study-task-${t.id}`,
      title: t.title,
      description: `Study task in ${t.subject} · Due ${t.dueDate} · ${t.completed ? 'Completed' : 'Pending'}.`,
      group: 'Tasks & Goals',
      filters: Array.from(new Set<SearchFilter>(['Tasks', ...classifySubjectFilters(t.subject)])),
      keywords: ['study task', 'planner', t.subject, t.priority],
      badge: t.completed ? 'Done' : 'Study Task',
      intent: {
        tab: 'study',
        studySubTab: 'planner',
      },
    });
  });

  const defaultPlannerTasks = [
    { id: '1', title: 'Review Physics quantum equations', date: 'Today', priority: 'High', completed: false },
    { id: '2', title: 'Complete AI Tutor prompt exercises', date: 'Today', priority: 'Medium', completed: true },
    { id: '3', title: 'Read Chapter 4 of Knowledge Universe', date: 'Tomorrow', priority: 'Low', completed: false },
  ];
  const plannerTasks = safeReadArray<{ id: string; title: string; date: string; priority: string; completed: boolean }>(
    'nexora_planner_tasks',
    defaultPlannerTasks
  );
  plannerTasks.forEach((t) => {
    items.push({
      id: `life-task-${t.id}`,
      title: t.title,
      description: `Life Assistant task (${t.priority} priority) · ${t.date} · ${t.completed ? 'Completed' : 'Pending'}.`,
      group: 'Tasks & Goals',
      filters: Array.from(new Set<SearchFilter>(['Tasks', ...classifySubjectFilters(t.title)])),
      keywords: ['task', 'daily planner', t.priority, t.date],
      badge: t.completed ? 'Done' : 'Planner',
      intent: {
        tab: 'assistant',
        assistantSubTab: 'planner',
      },
    });
  });

  const defaultHabits = [
    { id: 'h1', title: 'Daily Coding Practice (30m)', streak: 5, completedToday: true },
    { id: 'h2', title: 'Read Scientific Article', streak: 3, completedToday: false },
    { id: 'h3', title: 'Mindfulness & Meditation', streak: 7, completedToday: true },
  ];
  const habits = safeReadArray<{ id: string; title: string; streak: number; completedToday: boolean }>(
    'nexora_habits',
    defaultHabits
  );
  habits.forEach((h) => {
    items.push({
      id: `habit-${h.id}`,
      title: h.title,
      description: `Daily habit · ${h.streak} day streak · ${h.completedToday ? 'Completed today' : 'Pending today'}.`,
      group: 'Tasks & Goals',
      filters: Array.from(new Set<SearchFilter>(['Tasks', ...classifySubjectFilters(h.title)])),
      keywords: ['habit', 'streak', 'daily'],
      badge: 'Habit',
      intent: {
        tab: 'assistant',
        assistantSubTab: 'habits',
      },
    });
  });

  const defaultGoals = [
    { id: 'g1', title: 'Master Python & PyTorch fundamentals', targetDate: '2026-06-30', progress: 65, type: 'Long-term' },
    { id: 'g2', title: 'Build autonomous robot prototype', targetDate: '2026-03-15', progress: 30, type: 'Short-term' },
  ];
  const goals = safeReadArray<{ id: string; title: string; targetDate: string; progress: number; type: string }>(
    'nexora_goals',
    defaultGoals
  );
  goals.forEach((g) => {
    items.push({
      id: `goal-${g.id}`,
      title: g.title,
      description: `${g.type} goal · Target ${g.targetDate} · ${g.progress}% complete.`,
      group: 'Tasks & Goals',
      filters: Array.from(new Set<SearchFilter>(['Tasks', 'Projects', ...classifySubjectFilters(g.title)])),
      keywords: ['goal', g.type, g.targetDate],
      badge: `${g.progress}% Goal`,
      intent: {
        tab: 'assistant',
        assistantSubTab: 'goals',
      },
    });
  });

  // 8. Missions & Achievements
  [...DAILY_MISSIONS, ...WEEKLY_MISSIONS].forEach((m) => {
    items.push({
      id: `mission-${m.id}`,
      title: m.title,
      description: `${m.type === 'daily' ? 'Daily' : 'Weekly'} Mission (+${m.xpReward} XP): ${m.description}`,
      group: 'Missions & Achievements',
      filters: ['Tasks', 'Learning'],
      keywords: ['mission', m.type, m.targetModuleLabel, ...m.instructions],
      badge: `+${m.xpReward} XP`,
      intent: {
        tab: 'missions',
        missionSubTab: 'missions',
        missionId: m.id,
      },
    });
  });

  ACHIEVEMENTS.forEach((ach) => {
    const unlocked = Boolean(progress?.unlockedAchievements[ach.id]);
    items.push({
      id: `ach-${ach.id}`,
      title: ach.title,
      description: `${ach.description} (${ach.criteria} · +${ach.xpBonus} XP)`,
      group: 'Missions & Achievements',
      filters: ['Learning'],
      keywords: ['achievement', 'badge', ach.criteria, ach.description],
      badge: unlocked ? 'Unlocked' : 'Badge',
      intent: {
        tab: 'missions',
        missionSubTab: 'achievements',
      },
    });
  });

  return items;
}

export function searchGlobalItems(
  items: SearchResultItem[],
  query: string,
  activeFilter: SearchFilter
): Record<SearchResultGroup, SearchResultItem[]> {
  const q = query.trim().toLowerCase();
  const terms = q ? q.split(/\s+/).filter(Boolean) : [];

  const filtered = items.filter((item) => {
    if (activeFilter !== 'All' && !item.filters.includes(activeFilter)) {
      return false;
    }
    if (terms.length === 0) {
      return true;
    }

    const haystack = [
      item.title,
      item.description,
      item.group,
      item.badge || '',
      ...item.keywords,
    ]
      .join(' ')
      .toLowerCase();

    return terms.every((term) => haystack.includes(term));
  });

  // Sort by title relevance when query is present
  if (q) {
    filtered.sort((a, b) => {
      const aTitle = a.title.toLowerCase();
      const bTitle = b.title.toLowerCase();
      const aStarts = aTitle.startsWith(q) ? 2 : aTitle.includes(q) ? 1 : 0;
      const bStarts = bTitle.startsWith(q) ? 2 : bTitle.includes(q) ? 1 : 0;
      return bStarts - aStarts;
    });
  }

  const grouped: Record<SearchResultGroup, SearchResultItem[]> = {
    'AI Tutor': [],
    'Knowledge Universe': [],
    'Study Notes': [],
    Quizzes: [],
    'Coding & Tech Lab': [],
    'Projects & Challenges': [],
    'Tasks & Goals': [],
    'Missions & Achievements': [],
  };

  for (const item of filtered) {
    grouped[item.group].push(item);
  }

  return grouped;
}
