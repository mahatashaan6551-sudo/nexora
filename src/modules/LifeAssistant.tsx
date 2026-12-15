import React, { useState, useEffect } from 'react';
import { ActivityPayload, NavigationIntent } from '../types';
import { getTodayDateStr } from '../lib/progressTracker';
import { getApiUrl } from '../lib/api';
import { Zap, Sparkles, Send, Loader2, Play, Pause, RotateCcw, CheckCircle2, Calendar, Target, CheckSquare, BookOpen, Plus, Trash2, Edit3, Pin, Flame, Award } from 'lucide-react';

interface LifeAssistantProps {
  recordActivity: (payload: ActivityPayload) => void;
  navigationIntent?: NavigationIntent | null;
  onConsumeIntent?: () => void;
}

interface PlannerTask {
  id: string;
  title: string;
  date: string;
  priority: 'Low' | 'Medium' | 'High';
  completed: boolean;
}

interface Habit {
  id: string;
  title: string;
  streak: number;
  completedToday: boolean;
}

interface Goal {
  id: string;
  title: string;
  targetDate: string;
  progress: number; // 0 - 100
  type: 'Short-term' | 'Long-term';
}

interface NotebookItem {
  id: string;
  title: string;
  content: string;
  category: string;
  pinned: boolean;
  updatedAt: string;
}

export function LifeAssistant({ recordActivity, navigationIntent, onConsumeIntent }: LifeAssistantProps) {
  const [subTab, setSubTab] = useState<'dashboard' | 'planner' | 'habits' | 'goals' | 'writing' | 'notebook'>('dashboard');

  useEffect(() => {
    if (navigationIntent?.tab === 'assistant') {
      if (navigationIntent.assistantSubTab) {
        setSubTab(navigationIntent.assistantSubTab);
      }
      onConsumeIntent?.();
    }
  }, [navigationIntent, onConsumeIntent]);

  // Planner state
  const [tasks, setTasks] = useState<PlannerTask[]>(() => {
    try {
      const saved = localStorage.getItem('nexora_planner_tasks');
      return saved ? JSON.parse(saved) : [
        { id: '1', title: 'Review Physics quantum equations', date: 'Today', priority: 'High', completed: false },
        { id: '2', title: 'Complete AI Tutor prompt exercises', date: 'Today', priority: 'Medium', completed: true },
        { id: '3', title: 'Read Chapter 4 of Knowledge Universe', date: 'Tomorrow', priority: 'Low', completed: false }
      ];
    } catch (e) { return []; }
  });
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<'Low' | 'Medium' | 'High'>('Medium');

  // Habits state
  const [habits, setHabits] = useState<Habit[]>(() => {
    try {
      const saved = localStorage.getItem('nexora_habits');
      return saved ? JSON.parse(saved) : [
        { id: 'h1', title: 'Daily Coding Practice (30m)', streak: 5, completedToday: true },
        { id: 'h2', title: 'Read Scientific Article', streak: 3, completedToday: false },
        { id: 'h3', title: 'Mindfulness & Meditation', streak: 7, completedToday: true }
      ];
    } catch (e) { return []; }
  });
  const [newHabitTitle, setNewHabitTitle] = useState('');

  // Goals state
  const [goals, setGoals] = useState<Goal[]>(() => {
    try {
      const saved = localStorage.getItem('nexora_goals');
      return saved ? JSON.parse(saved) : [
        { id: 'g1', title: 'Master Python & PyTorch fundamentals', targetDate: '2026-06-30', progress: 65, type: 'Long-term' },
        { id: 'g2', title: 'Build autonomous robot prototype', targetDate: '2026-03-15', progress: 30, type: 'Short-term' }
      ];
    } catch (e) { return []; }
  });
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalType, setNewGoalType] = useState<'Short-term' | 'Long-term'>('Short-term');

  // AI Writing state
  const [writingType, setWritingType] = useState<'Email' | 'Application' | 'Essay' | 'Summarize' | 'Grammar' | 'Brainstorm' | 'Professional'>('Email');
  const [writingInput, setWritingInput] = useState('');
  const [aiOutput, setAiOutput] = useState('');
  const [writingLoading, setWritingLoading] = useState(false);
  const [copiedOutput, setCopiedOutput] = useState(false);

  // Notebook state
  const [notes, setNotes] = useState<NotebookItem[]>(() => {
    try {
      const saved = localStorage.getItem('nexora_notebook');
      return saved ? JSON.parse(saved) : [
        { id: 'n1', title: 'Project Ideas for AI Tutor', content: 'Explore integration of voice transcription and real-time reasoning.', category: 'AI', pinned: true, updatedAt: '2026-12-14' },
        { id: 'n2', title: 'Calculus Formulas', content: 'Integration by parts: \\int u dv = uv - \\int v du', category: 'Math', pinned: false, updatedAt: '2026-12-13' }
      ];
    } catch (e) { return []; }
  });
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteCategory, setNoteCategory] = useState('General');

  useEffect(() => {
    localStorage.setItem('nexora_planner_tasks', JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem('nexora_habits', JSON.stringify(habits));
  }, [habits]);

  useEffect(() => {
    localStorage.setItem('nexora_goals', JSON.stringify(goals));
  }, [goals]);

  useEffect(() => {
    localStorage.setItem('nexora_notebook', JSON.stringify(notes));
  }, [notes]);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const task: PlannerTask = {
      id: Date.now().toString(),
      title: newTaskTitle,
      date: 'Today',
      priority: newTaskPriority,
      completed: false
    };
    setTasks([task, ...tasks]);
    setNewTaskTitle('');
  };

  const toggleTask = (id: string) => {
    setTasks(tasks.map(t => {
      if (t.id === id) {
        const next = !t.completed;
        if (next) {
          recordActivity({
            type: 'study_task_completed',
            title: `Completed Task: ${t.title}`,
            module: 'Life Assistant',
            xpAmount: 15,
            dedupKey: `planner-task:${t.id}`,
          });
        }
        return { ...t, completed: next };
      }
      return t;
    }));
  };

  const deleteTask = (id: string) => {
    setTasks(tasks.filter(t => t.id !== id));
  };

  const handleAddHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabitTitle.trim()) return;
    setHabits([...habits, { id: Date.now().toString(), title: newHabitTitle, streak: 0, completedToday: false }]);
    setNewHabitTitle('');
  };

  const toggleHabit = (id: string) => {
    const today = getTodayDateStr();
    setHabits(habits.map(h => {
      if (h.id === id) {
        const next = !h.completedToday;
        if (next) {
          recordActivity({
            type: 'life_habit',
            title: `Habit Completed: ${h.title}`,
            module: 'Life Assistant',
            xpAmount: 20,
            dedupKey: `habit:${h.id}:${today}`,
          });
        }
        return { ...h, completedToday: next, streak: next ? h.streak + 1 : Math.max(0, h.streak - 1) };
      }
      return h;
    }));
  };

  const deleteHabit = (id: string) => {
    setHabits(habits.filter(h => h.id !== id));
  };

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoalTitle.trim()) return;
    const newGoalId = Date.now().toString();
    setGoals([...goals, { id: newGoalId, title: newGoalTitle, targetDate: '2026-12-31', progress: 0, type: newGoalType }]);
    recordActivity({
      type: 'life_goal',
      title: `Goal Set: ${newGoalTitle}`,
      module: 'Life Assistant',
      xpAmount: 20,
      dedupKey: `goal:${newGoalId}`,
    });
    setNewGoalTitle('');
  };

  const updateGoalProgress = (id: string, progress: number) => {
    setGoals(goals.map(g => g.id === id ? { ...g, progress } : g));
  };

  const deleteGoal = (id: string) => {
    setGoals(goals.filter(g => g.id !== id));
  };

  const handleGenerateWriting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!writingInput.trim() || writingLoading) return;

    setWritingLoading(true);
    setAiOutput('');

    try {
      const res = await fetch(getApiUrl('/api/gemini'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `Perform ${writingType} writing task based on this input: "${writingInput}". Make it professional, articulate, and well-structured.`,
          systemInstruction: 'You are an elite AI writing assistant and editor.'
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setAiOutput(data.text);
      recordActivity({
        type: 'life_writing',
        title: `AI Writing (${writingType})`,
        module: 'Life Assistant',
        xpAmount: 20,
      });
    } catch (err: any) {
      setAiOutput(`⚠️ Error: ${err.message || 'Writing generation failed.'}`);
    } finally {
      setWritingLoading(false);
    }
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;

    const newNote: NotebookItem = {
      id: Date.now().toString(),
      title: noteTitle,
      content: noteContent,
      category: noteCategory,
      pinned: false,
      updatedAt: new Date().toISOString().split('T')[0]
    };
    setNotes([newNote, ...notes]);
    setNoteTitle('');
    setNoteContent('');
    recordActivity({
      type: 'study_note_created',
      title: `Notebook Entry: ${newNote.title}`,
      module: 'Life Assistant',
      xpAmount: 20,
      dedupKey: `notebook:${newNote.id}`,
    });
  };

  const togglePinNote = (id: string) => {
    setNotes(notes.map(n => n.id === id ? { ...n, pinned: !n.pinned } : n));
  };

  const deleteNote = (id: string) => {
    setNotes(notes.filter(n => n.id !== id));
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900/60 border border-white/10 rounded-2xl p-6 backdrop-blur-xl">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-600 via-teal-600 to-blue-600 flex items-center justify-center text-white shadow-lg">
            <Zap className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Life Assistant</h1>
            <p className="text-sm text-slate-400">Smart Planner, Habit Tracker, Goal Manager, AI Writing & Personal Notebook.</p>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="flex items-center gap-1 bg-slate-950 border border-white/10 rounded-xl p-1.5 flex-wrap">
          <button onClick={() => setSubTab('dashboard')} className={`px-3 py-2 text-xs font-medium rounded-lg transition ${subTab === 'dashboard' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'}`}>Dashboard</button>
          <button onClick={() => setSubTab('planner')} className={`px-3 py-2 text-xs font-medium rounded-lg transition ${subTab === 'planner' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'}`}>Planner</button>
          <button onClick={() => setSubTab('habits')} className={`px-3 py-2 text-xs font-medium rounded-lg transition ${subTab === 'habits' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'}`}>Habits</button>
          <button onClick={() => setSubTab('goals')} className={`px-3 py-2 text-xs font-medium rounded-lg transition ${subTab === 'goals' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'}`}>Goals</button>
          <button onClick={() => setSubTab('writing')} className={`px-3 py-2 text-xs font-medium rounded-lg transition ${subTab === 'writing' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'}`}>AI Writing</button>
          <button onClick={() => setSubTab('notebook')} className={`px-3 py-2 text-xs font-medium rounded-lg transition ${subTab === 'notebook' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'}`}>Notebook</button>
        </div>
      </div>

      {/* 1. PERSONAL DASHBOARD */}
      {subTab === 'dashboard' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 backdrop-blur-xl space-y-4 shadow-xl">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-cyan-400" /> Today's Tasks
            </h3>
            <div className="space-y-2">
              {tasks.slice(0, 3).map(t => (
                <div key={t.id} className="p-3 rounded-xl bg-slate-950 border border-white/5 flex items-center justify-between text-xs">
                  <span className={t.completed ? 'line-through text-slate-500' : 'text-white'}>{t.title}</span>
                  <span className={`px-2 py-0.5 rounded font-mono ${t.completed ? 'bg-emerald-500/10 text-emerald-400' : 'bg-blue-500/10 text-blue-400'}`}>
                    {t.completed ? 'Done' : 'Pending'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 backdrop-blur-xl space-y-4 shadow-xl">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Flame className="w-4 h-4 text-orange-400" /> Habit Streaks
            </h3>
            <div className="space-y-2">
              {habits.map(h => (
                <div key={h.id} className="p-3 rounded-xl bg-slate-950 border border-white/5 flex items-center justify-between text-xs">
                  <span className="text-white">{h.title}</span>
                  <span className="text-orange-400 font-mono font-bold">🔥 {h.streak} Days</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 backdrop-blur-xl space-y-4 shadow-xl">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Target className="w-4 h-4 text-teal-400" /> Active Goals
            </h3>
            <div className="space-y-3">
              {goals.map(g => (
                <div key={g.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-white">{g.title}</span>
                    <span className="text-teal-400 font-mono">{g.progress}%</span>
                  </div>
                  <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-teal-500 h-full" style={{ width: `${g.progress}%` }}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. SMART DAILY PLANNER */}
      {subTab === 'planner' && (
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-8 backdrop-blur-xl space-y-6 shadow-xl">
            <h2 className="text-lg font-bold text-white">Add New Task</h2>
            <form onSubmit={handleAddTask} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                required
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Task description..."
                className="flex-1 bg-slate-950 border border-white/15 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500"
              />
              <select
                value={newTaskPriority}
                onChange={(e: any) => setNewTaskPriority(e.target.value)}
                className="bg-slate-950 border border-white/15 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="Low">Low Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="High">High Priority</option>
              </select>
              <button type="submit" className="px-6 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold rounded-xl text-sm transition shadow-lg shadow-cyan-600/30 whitespace-nowrap">
                Add Task
              </button>
            </form>
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400">Scheduled Tasks</h3>
            {tasks.map(t => (
              <div key={t.id} className={`bg-slate-900/60 border rounded-2xl p-5 flex items-center justify-between transition ${t.completed ? 'border-emerald-500/30 bg-emerald-950/10' : 'border-white/10'}`}>
                <div className="flex items-center gap-4">
                  <button onClick={() => toggleTask(t.id)} className={`w-6 h-6 rounded-lg flex items-center justify-center border transition ${t.completed ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-500 bg-slate-950'}`}>
                    {t.completed && <CheckCircle2 className="w-4 h-4" />}
                  </button>
                  <div>
                    <h4 className={`text-sm font-semibold ${t.completed ? 'line-through text-slate-500' : 'text-white'}`}>{t.title}</h4>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">Priority: <span className={t.priority === 'High' ? 'text-rose-400' : 'text-cyan-400'}>{t.priority}</span> &middot; {t.date}</p>
                  </div>
                </div>
                <button onClick={() => deleteTask(t.id)} className="p-2 text-slate-500 hover:text-rose-400 transition" title="Delete">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. HABIT TRACKER */}
      {subTab === 'habits' && (
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-8 backdrop-blur-xl space-y-6 shadow-xl">
            <h2 className="text-lg font-bold text-white">Create New Habit</h2>
            <form onSubmit={handleAddHabit} className="flex gap-3">
              <input
                type="text"
                required
                value={newHabitTitle}
                onChange={(e) => setNewHabitTitle(e.target.value)}
                placeholder="Habit title (e.g. Read 20 pages daily)..."
                className="flex-1 bg-slate-950 border border-white/15 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500"
              />
              <button type="submit" className="px-6 py-3 bg-teal-600 hover:bg-teal-500 text-white font-semibold rounded-xl text-sm transition shadow-lg shadow-teal-600/30">
                Add Habit
              </button>
            </form>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {habits.map(h => (
              <div key={h.id} className="bg-slate-900/60 border border-white/10 rounded-2xl p-6 space-y-4 shadow-xl">
                <div className="flex items-start justify-between">
                  <h3 className="text-base font-bold text-white">{h.title}</h3>
                  <button onClick={() => deleteHabit(h.id)} className="text-slate-500 hover:text-rose-400"><Trash2 className="w-4 h-4" /></button>
                </div>
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-orange-400">🔥 {h.streak} Day Streak</span>
                  <span className={h.completedToday ? 'text-emerald-400' : 'text-slate-500'}>{h.completedToday ? 'Completed Today' : 'Pending Today'}</span>
                </div>
                <button
                  onClick={() => toggleHabit(h.id)}
                  className={`w-full py-2.5 rounded-xl text-xs font-semibold transition ${h.completedToday ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-teal-600 hover:bg-teal-500 text-white'}`}
                >
                  {h.completedToday ? 'Completed Today ✓' : 'Mark Complete'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. GOAL MANAGER */}
      {subTab === 'goals' && (
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-8 backdrop-blur-xl space-y-6 shadow-xl">
            <h2 className="text-lg font-bold text-white">Create New Goal</h2>
            <form onSubmit={handleAddGoal} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                required
                value={newGoalTitle}
                onChange={(e) => setNewGoalTitle(e.target.value)}
                placeholder="Goal objective..."
                className="flex-1 bg-slate-950 border border-white/15 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500"
              />
              <select
                value={newGoalType}
                onChange={(e: any) => setNewGoalType(e.target.value)}
                className="bg-slate-950 border border-white/15 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="Short-term">Short-term</option>
                <option value="Long-term">Long-term</option>
              </select>
              <button type="submit" className="px-6 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold rounded-xl text-sm transition">
                Add Goal
              </button>
            </form>
          </div>

          <div className="space-y-4">
            {goals.map(g => (
              <div key={g.id} className="bg-slate-900/60 border border-white/10 rounded-2xl p-6 space-y-4 shadow-xl">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-mono text-cyan-400">{g.type} Goal &middot; Target: {g.targetDate}</span>
                    <h3 className="text-lg font-bold text-white mt-1">{g.title}</h3>
                  </div>
                  <button onClick={() => deleteGoal(g.id)} className="text-slate-500 hover:text-rose-400"><Trash2 className="w-4 h-4" /></button>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                    <span>Progress Completion</span>
                    <span className="text-cyan-400 font-bold">{g.progress}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={g.progress}
                    onChange={(e) => updateGoalProgress(g.id, Number(e.target.value))}
                    className="w-full accent-cyan-500 cursor-pointer"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. AI WRITING ASSISTANT */}
      {subTab === 'writing' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-8 backdrop-blur-xl space-y-6 shadow-xl">
            <h2 className="text-lg font-bold text-white">AI Writing Studio</h2>
            <form onSubmit={handleGenerateWriting} className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1.5">Writing Task</label>
                <select
                  value={writingType}
                  onChange={(e: any) => setWritingType(e.target.value)}
                  className="w-full bg-slate-950 border border-white/15 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="Email">Email Drafting</option>
                  <option value="Application">Job/University Application</option>
                  <option value="Essay">Essay Assistance</option>
                  <option value="Summarize">Text Summarization</option>
                  <option value="Grammar">Grammar Improvement</option>
                  <option value="Brainstorm">Creative Brainstorming</option>
                  <option value="Professional">Professional Writing</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1.5">Context & Prompt</label>
                <textarea
                  required
                  rows={5}
                  value={writingInput}
                  onChange={(e) => setWritingInput(e.target.value)}
                  placeholder="Provide context or raw notes..."
                  className="w-full bg-slate-950 border border-white/15 rounded-xl p-4 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <button
                type="submit"
                disabled={writingLoading}
                className="w-full py-3.5 bg-gradient-to-r from-cyan-600 to-teal-600 text-white font-semibold rounded-xl text-xs hover:from-cyan-500 hover:to-teal-500 transition shadow-lg shadow-cyan-600/30 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {writingLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>Generate AI Writing (+20 XP)</span>
              </button>
            </form>
          </div>

          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-8 backdrop-blur-xl space-y-6 shadow-xl flex flex-col justify-between">
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-white">Generated Output</h2>
              <div className="bg-slate-950 border border-white/10 rounded-2xl p-6 min-h-[250px] max-h-[400px] overflow-y-auto text-sm text-slate-200 leading-relaxed font-sans whitespace-pre-wrap">
                {aiOutput || 'Your generated writing output will appear here...'}
              </div>
            </div>

            {aiOutput && (
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(aiOutput);
                  setCopiedOutput(true);
                  setTimeout(() => setCopiedOutput(false), 2000);
                }}
                className="py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl text-xs font-semibold transition"
              >
                {copiedOutput ? 'Copied to Clipboard ✓' : 'Copy to Clipboard'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* 6. PERSONAL NOTEBOOK */}
      {subTab === 'notebook' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 backdrop-blur-xl h-fit space-y-6 shadow-xl">
            <h2 className="text-base font-bold text-white">Create Personal Note</h2>
            <form onSubmit={handleSaveNote} className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1.5">Note Title</label>
                <input
                  type="text"
                  required
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="Note title..."
                  className="w-full bg-slate-950 border border-white/15 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1.5">Category</label>
                <input
                  type="text"
                  value={noteCategory}
                  onChange={(e) => setNoteCategory(e.target.value)}
                  placeholder="General, Ideas, Math..."
                  className="w-full bg-slate-950 border border-white/15 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1.5">Content</label>
                <textarea
                  required
                  rows={4}
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="Note content..."
                  className="w-full bg-slate-950 border border-white/15 rounded-xl p-4 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <button type="submit" className="w-full py-3.5 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold rounded-xl text-sm transition shadow-lg shadow-cyan-600/30">
                Save Note (+20 XP)
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-lg font-bold text-white">Saved Notes</h2>
            <div className="grid grid-cols-1 gap-4">
              {notes.map(n => (
                <div key={n.id} className="bg-slate-900/60 border border-white/10 rounded-2xl p-6 space-y-3 shadow-xl">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-xs font-mono text-cyan-400">{n.category} &middot; {n.updatedAt}</span>
                      <h3 className="text-lg font-bold text-white mt-0.5">{n.title}</h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => togglePinNote(n.id)} className={`p-2 rounded-lg ${n.pinned ? 'bg-cyan-500/20 text-cyan-400' : 'bg-white/5 text-slate-400'}`} title="Pin">
                        <Pin className="w-4 h-4" />
                      </button>
                      <button onClick={() => deleteNote(n.id)} className="p-2 rounded-lg bg-red-500/10 text-red-400"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed font-sans">{n.content}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
