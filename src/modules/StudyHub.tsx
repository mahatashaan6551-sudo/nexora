import React, { useState, useEffect } from 'react';
import { ActivityPayload, NavigationIntent, Note, StudyTask, Quiz } from '../types';
import { INITIAL_QUIZZES } from '../data';
import { AIQuizGenerator } from './AIQuizGenerator';
import { BookOpen, CheckSquare, Brain, Plus, Trash2, Edit3, Search, CheckCircle, XCircle, Award, Clock, Sparkles } from 'lucide-react';

interface StudyHubProps {
  recordActivity: (payload: ActivityPayload) => void;
  navigationIntent?: NavigationIntent | null;
  onConsumeIntent?: () => void;
}

export function StudyHub({ recordActivity, navigationIntent, onConsumeIntent }: StudyHubProps) {
  const [subTab, setSubTab] = useState<'notes' | 'planner' | 'quizzes' | 'ai-generator'>('notes');

  // Notes state with localStorage persistence
  const [notes, setNotes] = useState<Note[]>(() => {
    const saved = localStorage.getItem('nexora_notes');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { /* fallback */ }
    }
    return [
      {
        id: 'n1',
        title: 'Quantum Mechanics Summary',
        subject: 'Science',
        content: 'Wave-particle duality, Schrödinger equation, and quantization of energy levels in hydrogen atoms.',
        updatedAt: '2026-12-14',
        tags: ['Physics', 'Quantum']
      },
      {
        id: 'n2',
        title: 'Neural Network Architecture',
        subject: 'Technology',
        content: 'Feedforward networks, backpropagation calculus, activation functions (ReLU, Sigmoid), and optimizer algorithms.',
        updatedAt: '2026-12-13',
        tags: ['AI', 'Deep Learning']
      }
    ];
  });

  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteSubject, setNoteSubject] = useState('Science');
  const [noteTags, setNoteTags] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteSearch, setNoteSearch] = useState('');

  useEffect(() => {
    localStorage.setItem('nexora_notes', JSON.stringify(notes));
  }, [notes]);

  // Tasks state with localStorage persistence
  const [tasks, setTasks] = useState<StudyTask[]>(() => {
    try {
      const saved = localStorage.getItem('nexora_tasks');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { id: 't1', title: 'Complete Quantum Physics Quiz', subject: 'Science', dueDate: 'Today', completed: false, priority: 'high' },
      { id: 't2', title: 'Review Calculus derivatives formulas', subject: 'Mathematics', dueDate: 'Tomorrow', completed: true, priority: 'medium' },
      { id: 't3', title: 'Read AI ethics and safety guidelines', subject: 'Technology', dueDate: 'Dec 18', completed: false, priority: 'low' }
    ];
  });
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskSubject, setNewTaskSubject] = useState('Science');

  useEffect(() => {
    try {
      localStorage.setItem('nexora_tasks', JSON.stringify(tasks));
    } catch {}
  }, [tasks]);

  // Quiz state
  const [selectedQuiz, setSelectedQuiz] = useState<Quiz | null>(null);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(0);

  useEffect(() => {
    if (navigationIntent?.tab === 'study') {
      if (navigationIntent.studySubTab) {
        setSubTab(navigationIntent.studySubTab);
      }
      if (navigationIntent.noteId) {
        const targetNote = notes.find(n => n.id === navigationIntent.noteId);
        if (targetNote) {
          setNoteSearch(targetNote.title);
          setEditingNoteId(targetNote.id);
          setNoteTitle(targetNote.title);
          setNoteContent(targetNote.content);
          setNoteSubject(targetNote.subject);
          setNoteTags(targetNote.tags.join(', '));
        }
      }
      if (navigationIntent.quizId) {
        const targetQuiz = INITIAL_QUIZZES.find(q => q.id === navigationIntent.quizId);
        if (targetQuiz) {
          setSubTab('quizzes');
          setSelectedQuiz(targetQuiz);
          setCurrentQuestionIdx(0);
          setSelectedAnswers({});
          setQuizSubmitted(false);
        }
      }
      if (navigationIntent.studySubTab !== 'ai-generator') {
        onConsumeIntent?.();
      }
    }
  }, [navigationIntent]);

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;

    if (editingNoteId) {
      setNotes(notes.map(n => n.id === editingNoteId ? {
        ...n,
        title: noteTitle,
        content: noteContent,
        subject: noteSubject,
        tags: noteTags ? noteTags.split(',').map(t => t.trim()) : n.tags,
        updatedAt: new Date().toISOString().split('T')[0]
      } : n));
      setEditingNoteId(null);
    } else {
      const newNote: Note = {
        id: Date.now().toString(),
        title: noteTitle,
        content: noteContent,
        subject: noteSubject,
        updatedAt: new Date().toISOString().split('T')[0],
        tags: noteTags ? noteTags.split(',').map(t => t.trim()) : ['General']
      };
      setNotes([newNote, ...notes]);
      recordActivity({
        type: 'study_note_created',
        title: `Created Note: ${newNote.title}`,
        module: 'Study Hub',
        xpAmount: 25,
        dedupKey: `study-note:${newNote.id}`,
      });
    }

    setNoteTitle('');
    setNoteContent('');
    setNoteTags('');
  };

  const handleEditNote = (note: Note) => {
    setEditingNoteId(note.id);
    setNoteTitle(note.title);
    setNoteContent(note.content);
    setNoteSubject(note.subject);
    setNoteTags(note.tags.join(', '));
  };

  const handleDeleteNote = (id: string) => {
    setNotes(notes.filter(n => n.id !== id));
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const task: StudyTask = {
      id: Date.now().toString(),
      title: newTaskTitle,
      subject: newTaskSubject,
      dueDate: 'Upcoming',
      completed: false,
      priority: 'medium'
    };
    setTasks([task, ...tasks]);
    setNewTaskTitle('');
  };

  const toggleTask = (id: string) => {
    setTasks(tasks.map(t => {
      if (t.id === id) {
        const nextState = !t.completed;
        if (nextState) {
          recordActivity({
            type: 'study_task_completed',
            title: `Completed Task: ${t.title}`,
            module: 'Study Hub',
            xpAmount: 15,
            dedupKey: `study-task:${t.id}`,
          });
        }
        return { ...t, completed: nextState };
      }
      return t;
    }));
  };

  const submitQuiz = () => {
    if (!selectedQuiz) return;
    let score = 0;
    selectedQuiz.questions.forEach(q => {
      if (selectedAnswers[q.id] === q.correctAnswer) {
        score += 1;
      }
    });
    setQuizScore(score);
    setQuizSubmitted(true);
    recordActivity({
      type: 'quiz_completed',
      title: `Completed Quiz: ${selectedQuiz.title} (${score}/${selectedQuiz.questions.length})`,
      module: 'Study Hub',
      xpAmount: score * 30,
      dedupKey: `hub-quiz:${selectedQuiz.id}:${Date.now()}`,
      metadata: { score, total: selectedQuiz.questions.length },
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900/60 border border-white/10 rounded-2xl p-6 backdrop-blur-xl">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-lg">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Study Hub</h1>
            <p className="text-sm text-slate-400">Manage notes, plan your schedule, and test knowledge with AI quizzes.</p>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="flex items-center gap-1 bg-slate-950 border border-white/10 rounded-xl p-1.5 flex-wrap">
          <button
            onClick={() => { setSubTab('notes'); setSelectedQuiz(null); }}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition flex items-center gap-2 ${
              subTab === 'notes' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Notes Manager</span>
          </button>
          <button
            onClick={() => { setSubTab('planner'); setSelectedQuiz(null); }}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition flex items-center gap-2 ${
              subTab === 'planner' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5" />
            <span>Study Planner</span>
          </button>
          <button
            onClick={() => { setSubTab('quizzes'); setSelectedQuiz(null); }}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition flex items-center gap-2 ${
              subTab === 'quizzes' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Brain className="w-3.5 h-3.5" />
            <span>Quizzes</span>
          </button>
          <button
            onClick={() => { setSubTab('ai-generator'); setSelectedQuiz(null); }}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition flex items-center gap-2 ${
              subTab === 'ai-generator' ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>AI Quiz Generator</span>
          </button>
        </div>
      </div>

      {/* SUBTAB 1: NOTES MANAGER */}
      {subTab === 'notes' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Notes Editor Form */}
          <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-6 backdrop-blur-xl h-fit space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">
                {editingNoteId ? 'Edit Study Note' : 'Create New Note'}
              </h2>
              {editingNoteId && (
                <button
                  onClick={() => {
                    setEditingNoteId(null);
                    setNoteTitle('');
                    setNoteContent('');
                    setNoteTags('');
                  }}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
              )}
            </div>

            <form onSubmit={handleSaveNote} className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1.5">Note Title</label>
                <input
                  type="text"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="e.g. Quantum Optics Principles"
                  className="w-full bg-slate-950 border border-white/15 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1.5">Subject</label>
                <select
                  value={noteSubject}
                  onChange={(e) => setNoteSubject(e.target.value)}
                  className="w-full bg-slate-950 border border-white/15 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="Science">Science</option>
                  <option value="Mathematics">Mathematics</option>
                  <option value="Technology">Technology</option>
                  <option value="History">History</option>
                  <option value="Space">Space & Astronomy</option>
                  <option value="General">General Knowledge</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1.5">Content & Key Takeaways</label>
                <textarea
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  rows={5}
                  placeholder="Summarize concepts, formulas, or bullet points..."
                  className="w-full bg-slate-950 border border-white/15 rounded-xl p-4 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1.5">Tags (comma separated)</label>
                <input
                  type="text"
                  value={noteTags}
                  onChange={(e) => setNoteTags(e.target.value)}
                  placeholder="Physics, Exam Prep, Formulas"
                  className="w-full bg-slate-950 border border-white/15 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-semibold rounded-xl text-sm hover:from-indigo-500 hover:to-violet-500 transition shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>{editingNoteId ? 'Update Note' : 'Save Note (+25 XP)'}</span>
              </button>
            </form>
          </div>

          {/* Notes List & Search */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={noteSearch}
                  onChange={(e) => setNoteSearch(e.target.value)}
                  placeholder="Search notes by title, subject or tags..."
                  className="w-full bg-slate-900/80 border border-white/10 rounded-xl pl-11 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                {notes.length} Notes Saved
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {notes
                .filter(n => 
                  n.title.toLowerCase().includes(noteSearch.toLowerCase()) ||
                  n.content.toLowerCase().includes(noteSearch.toLowerCase()) ||
                  n.subject.toLowerCase().includes(noteSearch.toLowerCase()) ||
                  n.tags.some(t => t.toLowerCase().includes(noteSearch.toLowerCase()))
                )
                .map((note) => (
                  <div
                    key={note.id}
                    className="bg-slate-900/50 border border-white/10 rounded-2xl p-6 hover:border-indigo-500/40 transition space-y-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 text-xs font-mono text-indigo-400 mb-1">
                          <span>{note.subject}</span>
                          <span aria-hidden="true">·</span>
                          <span>{note.updatedAt}</span>
                        </div>
                        <h3 className="text-lg font-bold text-white">{note.title}</h3>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEditNote(note)}
                          className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 transition"
                          title="Edit note"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteNote(note.id)}
                          className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition"
                          title="Delete note"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p className="text-sm text-slate-300 leading-relaxed font-sans">
                      {note.content}
                    </p>

                    <div className="flex flex-wrap gap-2 pt-2 border-t border-white/5">
                      {note.tags.map((tag, idx) => (
                        <span key={idx} className="text-[11px] font-mono px-2.5 py-1 rounded-md bg-white/5 text-slate-400 border border-white/5">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}

              {notes.length === 0 && (
                <div className="text-center py-16 bg-slate-900/30 border border-white/10 rounded-2xl">
                  <BookOpen className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                  <p className="text-slate-400 font-medium text-sm">No notes found. Create your first note on the left.</p>
                </div>
              )}
            </div>
          </div>

        </div>
      )}

      {/* SUBTAB 2: STUDY PLANNER */}
      {subTab === 'planner' && (
        <div className="max-w-3xl mx-auto space-y-8">
          <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-6 backdrop-blur-xl">
            <h2 className="text-lg font-bold text-white mb-4">Add Study Task</h2>
            <form onSubmit={handleAddTask} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Task title (e.g. Revise quantum states chapter 4)..."
                className="flex-1 bg-slate-950 border border-white/15 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
              <select
                value={newTaskSubject}
                onChange={(e) => setNewTaskSubject(e.target.value)}
                className="bg-slate-950 border border-white/15 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="Science">Science</option>
                <option value="Mathematics">Mathematics</option>
                <option value="Technology">Technology</option>
                <option value="History">History</option>
              </select>
              <button
                type="submit"
                className="px-6 py-3 bg-indigo-600 text-white font-semibold rounded-xl text-sm hover:bg-indigo-500 transition shadow-lg shadow-indigo-600/30 whitespace-nowrap"
              >
                Add Task
              </button>
            </form>
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400">Scheduled Study Tasks</h3>
            {tasks.map(task => (
              <div
                key={task.id}
                onClick={() => toggleTask(task.id)}
                className={`bg-slate-900/50 border rounded-2xl p-5 flex items-center justify-between cursor-pointer transition ${
                  task.completed ? 'border-emerald-500/30 bg-emerald-950/10' : 'border-white/10 hover:border-indigo-500/40'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className={`w-6 h-6 rounded-lg flex items-center justify-center border transition ${
                    task.completed ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-500 bg-slate-950'
                  }`}>
                    {task.completed && <CheckSquare className="w-4 h-4" />}
                  </div>
                  <div>
                    <h4 className={`text-base font-semibold ${task.completed ? 'line-through text-slate-500' : 'text-white'}`}>
                      {task.title}
                    </h4>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">
                      {task.subject} &middot; Due {task.dueDate}
                    </p>
                  </div>
                </div>

                <span className={`text-xs font-mono px-3 py-1 rounded-full ${
                  task.completed ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-slate-800 text-slate-300'
                }`}>
                  {task.completed ? 'Completed' : 'Pending'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 3: QUIZZES */}
      {subTab === 'quizzes' && (
        <div>
          {!selectedQuiz ? (
            <div className="space-y-6">
              <div className="text-center max-w-xl mx-auto space-y-2">
                <h2 className="text-2xl font-bold text-white">Interactive Subject Quizzes</h2>
                <p className="text-sm text-slate-400">Test your comprehension, earn XP points, and master core academic concepts.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
                {INITIAL_QUIZZES.map(quiz => (
                  <div
                    key={quiz.id}
                    className="bg-slate-900/60 border border-white/10 rounded-2xl p-6 hover:border-indigo-500/40 transition flex flex-col justify-between space-y-6 shadow-xl"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-indigo-400">{quiz.subject}</span>
                        <span className="px-2 py-0.5 rounded bg-white/5 text-slate-300">{quiz.difficulty}</span>
                      </div>
                      <h3 className="text-xl font-bold text-white">{quiz.title}</h3>
                      <p className="text-xs text-slate-400">{quiz.questions.length} Multi-Choice Questions</p>
                    </div>

                    <button
                      onClick={() => {
                        setSelectedQuiz(quiz);
                        setCurrentQuestionIdx(0);
                        setSelectedAnswers({});
                        setQuizSubmitted(false);
                      }}
                      className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-xs transition shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2"
                    >
                      <Brain className="w-4 h-4" />
                      <span>Start Quiz</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto bg-slate-900/80 border border-white/10 rounded-3xl p-8 backdrop-blur-xl space-y-8">
              <div className="flex items-center justify-between pb-6 border-b border-white/10">
                <div>
                  <span className="text-xs font-mono text-indigo-400">{selectedQuiz.subject} &middot; {selectedQuiz.difficulty}</span>
                  <h2 className="text-2xl font-bold text-white mt-1">{selectedQuiz.title}</h2>
                </div>
                <button
                  onClick={() => setSelectedQuiz(null)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-300 transition"
                >
                  Exit Quiz
                </button>
              </div>

              {!quizSubmitted ? (
                <div className="space-y-6">
                  {/* Progress bar */}
                  <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                    <span>Question {currentQuestionIdx + 1} of {selectedQuiz.questions.length}</span>
                    <span>{Math.round(((currentQuestionIdx + 1) / selectedQuiz.questions.length) * 100)}%</span>
                  </div>
                  <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
                    <div 
                      className="bg-indigo-500 h-full transition-all duration-300" 
                      style={{ width: `${((currentQuestionIdx + 1) / selectedQuiz.questions.length) * 100}%` }}
                    ></div>
                  </div>

                  <div className="space-y-4 pt-2">
                    <h3 className="text-lg font-bold text-white leading-relaxed">
                      {selectedQuiz.questions[currentQuestionIdx].question}
                    </h3>

                    <div className="grid grid-cols-1 gap-3">
                      {selectedQuiz.questions[currentQuestionIdx].options.map((opt, optIdx) => {
                        const qId = selectedQuiz.questions[currentQuestionIdx].id;
                        const isSelected = selectedAnswers[qId] === optIdx;
                        return (
                          <button
                            key={optIdx}
                            onClick={() => setSelectedAnswers({ ...selectedAnswers, [qId]: optIdx })}
                            className={`w-full text-left p-4 rounded-xl border text-sm font-medium transition flex items-center justify-between ${
                              isSelected
                                ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-lg'
                                : 'bg-slate-950 border-white/10 text-slate-300 hover:bg-slate-900 hover:border-white/20'
                            }`}
                          >
                            <span>{opt}</span>
                            <span className={`w-5 h-5 rounded-full border flex items-center justify-center text-xs ${
                              isSelected ? 'bg-indigo-500 border-indigo-400 text-white' : 'border-slate-600'
                            }`}>
                              {isSelected ? '✓' : ''}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-6 border-t border-white/10">
                    <button
                      onClick={() => setCurrentQuestionIdx(prev => Math.max(0, prev - 1))}
                      disabled={currentQuestionIdx === 0}
                      className="px-5 py-2.5 rounded-xl bg-white/5 text-xs font-semibold text-slate-300 hover:bg-white/10 disabled:opacity-40 transition"
                    >
                      Previous
                    </button>

                    {currentQuestionIdx < selectedQuiz.questions.length - 1 ? (
                      <button
                        onClick={() => setCurrentQuestionIdx(prev => prev + 1)}
                        className="px-6 py-2.5 rounded-xl bg-indigo-600 text-xs font-semibold text-white hover:bg-indigo-500 transition shadow-lg shadow-indigo-600/30"
                      >
                        Next Question
                      </button>
                    ) : (
                      <button
                        onClick={submitQuiz}
                        className="px-8 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-xs font-semibold text-white hover:from-emerald-500 hover:to-teal-500 transition shadow-lg shadow-emerald-600/30 flex items-center gap-2"
                      >
                        <Award className="w-4 h-4" />
                        <span>Submit Quiz</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-center space-y-6 py-8">
                  <div className="w-20 h-20 rounded-3xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto shadow-2xl">
                    <Award className="w-10 h-10" />
                  </div>
                  
                  <div className="space-y-2">
                    <h3 className="text-2xl font-bold text-white">Quiz Completed Successfully!</h3>
                    <p className="text-lg text-slate-300 font-mono">
                      Your Score: <span className="text-emerald-400 font-bold">{quizScore} / {selectedQuiz.questions.length}</span>
                    </p>
                    <p className="text-xs text-blue-400 font-mono">+{quizScore * 30} XP Earned!</p>
                  </div>

                  <div className="space-y-4 max-w-xl mx-auto text-left pt-4">
                    <h4 className="text-xs font-mono uppercase tracking-wider text-slate-400">Review Explanations</h4>
                    {selectedQuiz.questions.map(q => {
                      const userAns = selectedAnswers[q.id];
                      const isCorrect = userAns === q.correctAnswer;
                      return (
                        <div key={q.id} className="p-4 rounded-xl bg-slate-950 border border-white/10 space-y-1">
                          <div className="flex items-center gap-2 text-xs font-semibold">
                            {isCorrect ? <CheckCircle className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-rose-400" />}
                            <span className="text-white">{q.question}</span>
                          </div>
                          <p className="text-xs text-slate-400 pl-6">{q.explanation}</p>
                        </div>
                      );
                    })}
                  </div>

                  <button
                    onClick={() => setSelectedQuiz(null)}
                    className="px-8 py-3 bg-indigo-600 text-white font-semibold rounded-xl text-sm hover:bg-indigo-500 transition shadow-lg shadow-indigo-600/30"
                  >
                    Back to Quizzes
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 4: AI QUIZ GENERATOR */}
      {subTab === 'ai-generator' && (
        <AIQuizGenerator
          recordActivity={recordActivity}
          navigationIntent={navigationIntent}
          onConsumeIntent={onConsumeIntent}
        />
      )}

    </div>
  );
}
