import React, { useState, useEffect } from 'react';
import { ActivityPayload, NavigationIntent, Quiz, QuizQuestion } from '../types';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { AI_QUIZ_SUBJECTS } from '../lib/searchCatalog';
import { getApiUrl } from '../lib/api';
import { Brain, Sparkles, Loader2, Award, CheckCircle, XCircle, RotateCcw, ArrowRight, Play, CheckSquare, History } from 'lucide-react';

interface AIQuizGeneratorProps {
  recordActivity: (payload: ActivityPayload) => void;
  navigationIntent?: NavigationIntent | null;
  onConsumeIntent?: () => void;
}

export function AIQuizGenerator({ recordActivity, navigationIntent, onConsumeIntent }: AIQuizGeneratorProps) {
  // Setup state
  const [subject, setSubject] = useState('Physics');
  const [topic, setTopic] = useState('Quantum Mechanics');
  const [educationLevel, setEducationLevel] = useState('Undergraduate');
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [numQuestions, setNumQuestions] = useState<number>(5);

  useEffect(() => {
    if (navigationIntent?.tab === 'study' && navigationIntent.studySubTab === 'ai-generator') {
      if (navigationIntent.aiQuizSubject) {
        setSubject(navigationIntent.aiQuizSubject);
        setActiveQuiz(null);
      }
      if (navigationIntent.aiQuizTopic) {
        setTopic(navigationIntent.aiQuizTopic);
        setActiveQuiz(null);
      }
      onConsumeIntent?.();
    }
  }, [navigationIntent, onConsumeIntent]);

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Quiz play state
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);

  // History state
  const [quizHistory, setQuizHistory] = useState<{ title: string; score: number; total: number; date: string }[]>(() => {
    try {
      const saved = localStorage.getItem('nexora_quiz_history');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('nexora_quiz_history', JSON.stringify(quizHistory));
  }, [quizHistory]);

  const subjects = [...AI_QUIZ_SUBJECTS];

  const handleGenerateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;

    setGenerating(true);
    setError(null);

    const prompt = `Generate a multiple choice quiz on the topic "${topic}" for ${educationLevel} students studying ${subject}. 
Difficulty: ${difficulty}. 
Number of questions: ${numQuestions}.
You must return ONLY a valid JSON array of objects with this exact structure:
[
  {
    "id": 1,
    "question": "Question text here",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": 0,
    "explanation": "Explanation of why this answer is correct."
  }
]
Ensure correctAnswer is the 0-indexed integer of the correct option (0, 1, 2, or 3). Do not include markdown code blocks or extra text, return raw JSON array.`;

    try {
      const res = await fetch(getApiUrl('/api/gemini'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          systemInstruction: 'You are an expert AI quiz generator. Output strictly valid JSON array matching the requested schema.'
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate quiz.');

      let rawText = data.text.trim();
      // Strip markdown code block if present
      if (rawText.startsWith('```json')) {
        rawText = rawText.replace(/^```json\s*/, '').replace(/\s*```$/, '');
      } else if (rawText.startsWith('```')) {
        rawText = rawText.replace(/^```\s*/, '').replace(/\s*```$/, '');
      }

      const parsedQuestions: QuizQuestion[] = JSON.parse(rawText);
      if (!Array.isArray(parsedQuestions) || parsedQuestions.length === 0) {
        throw new Error('Invalid quiz format received from AI.');
      }

      const newQuiz: Quiz = {
        id: Date.now().toString(),
        title: `${topic} (${subject})`,
        subject: subject,
        difficulty: difficulty,
        questions: parsedQuestions
      };

      setActiveQuiz(newQuiz);
      setCurrentIdx(0);
      setSelectedAnswers({});
      setSubmitted(false);
    } catch (err: any) {
      setError(err.message || 'Failed to parse AI quiz response. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;
    let finalScore = 0;
    activeQuiz.questions.forEach(q => {
      if (selectedAnswers[q.id] === q.correctAnswer) {
        finalScore += 1;
      }
    });

    setScore(finalScore);
    setSubmitted(true);

    const xpEarned = finalScore * 25;
    recordActivity({
      type: 'quiz_completed',
      title: `AI Quiz: ${activeQuiz.title} (${finalScore}/${activeQuiz.questions.length})`,
      module: 'AI Quiz Generator',
      xpAmount: xpEarned,
      dedupKey: `ai-quiz:${activeQuiz.id}`,
      metadata: { score: finalScore, total: activeQuiz.questions.length },
    });

    const historyItem = {
      title: activeQuiz.title,
      score: finalScore,
      total: activeQuiz.questions.length,
      date: new Date().toLocaleDateString()
    };

    setQuizHistory(prev => [historyItem, ...prev]);

    // Save to Supabase if configured & user logged in
    if (isSupabaseConfigured && supabase) {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          await supabase.from('quiz_results').insert({
            user_id: session.user.id,
            quiz_title: activeQuiz.title,
            score: finalScore,
            total_questions: activeQuiz.questions.length
          });
        }
      } catch (err) {
        console.error('Failed to sync quiz result to Supabase:', err);
      }
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 space-y-8">
      
      {/* Header */}
      <div className="flex items-center gap-4 bg-slate-900/60 border border-white/10 rounded-2xl p-6 backdrop-blur-xl">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center text-white shadow-lg">
          <Brain className="w-6 h-6" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-white">AI Quiz Generator</h1>
            <span className="px-2.5 py-0.5 rounded-full bg-violet-500/10 text-violet-400 text-xs font-mono border border-violet-500/20">
              Gemini AI Powered
            </span>
          </div>
          <p className="text-sm text-slate-400">Generate custom multiple-choice quizzes on any topic instantly.</p>
        </div>
      </div>

      {!activeQuiz ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Quiz Setup Form */}
          <div className="lg:col-span-2 bg-slate-900/60 border border-white/10 rounded-3xl p-8 backdrop-blur-xl space-y-6 shadow-xl">
            <h2 className="text-lg font-bold text-white">Configure Quiz Parameters</h2>

            {error && (
              <div className="p-3 rounded-xl bg-red-500/20 border border-red-500/40 text-red-300 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleGenerateQuiz} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono uppercase text-slate-400 mb-1.5">Subject</label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full bg-slate-950 border border-white/15 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-violet-500"
                  >
                    {subjects.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-slate-400 mb-1.5">Difficulty</label>
                  <select
                    value={difficulty}
                    onChange={(e: any) => setDifficulty(e.target.value)}
                    className="w-full bg-slate-950 border border-white/15 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-violet-500"
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1.5">Topic / Specific Concept</label>
                <input
                  type="text"
                  required
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Black Holes, Photosynthesis, Derivatives, Sorting Algorithms..."
                  className="w-full bg-slate-950 border border-white/15 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono uppercase text-slate-400 mb-1.5">Education / Class Level</label>
                  <input
                    type="text"
                    value={educationLevel}
                    onChange={(e) => setEducationLevel(e.target.value)}
                    placeholder="e.g. High School, Undergraduate"
                    className="w-full bg-slate-950 border border-white/15 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-violet-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-slate-400 mb-1.5">Number of Questions</label>
                  <select
                    value={numQuestions}
                    onChange={(e) => setNumQuestions(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-white/15 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-violet-500"
                  >
                    <option value={5}>5 Questions</option>
                    <option value={10}>10 Questions</option>
                    <option value={15}>15 Questions</option>
                    <option value={20}>20 Questions</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={generating}
                className="w-full py-4 bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-semibold rounded-2xl text-sm hover:from-violet-500 hover:to-indigo-500 transition shadow-lg shadow-violet-600/30 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>{generating ? 'AI is generating quiz questions...' : 'Generate AI Quiz'}</span>
              </button>
            </form>
          </div>

          {/* Quiz History Sidebar */}
          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 backdrop-blur-xl space-y-4 shadow-xl">
            <div className="flex items-center gap-2 pb-3 border-b border-white/10">
              <History className="w-4 h-4 text-violet-400" />
              <h3 className="text-sm font-bold text-white">Recent Quiz Results</h3>
            </div>

            <div className="space-y-3 max-h-[350px] overflow-y-auto">
              {quizHistory.map((item, idx) => (
                <div key={idx} className="p-3.5 rounded-xl bg-slate-950 border border-white/5 space-y-1">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-400">{item.date}</span>
                    <span className="text-violet-400 font-bold">{item.score} / {item.total}</span>
                  </div>
                  <p className="text-xs font-semibold text-white truncate">{item.title}</p>
                </div>
              ))}

              {quizHistory.length === 0 && (
                <p className="text-xs text-slate-500 text-center py-8">No quiz history yet. Generate your first quiz!</p>
              )}
            </div>
          </div>

        </div>
      ) : (
        /* QUIZ PLAYER */
        <div className="max-w-3xl mx-auto bg-slate-900/80 border border-white/10 rounded-3xl p-8 backdrop-blur-xl space-y-8 shadow-2xl">
          <div className="flex items-center justify-between pb-6 border-b border-white/10">
            <div>
              <span className="text-xs font-mono text-violet-400">{activeQuiz.subject} &middot; {activeQuiz.difficulty}</span>
              <h2 className="text-2xl font-bold text-white mt-1">{activeQuiz.title}</h2>
            </div>
            {!submitted && (
              <button
                onClick={() => setActiveQuiz(null)}
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-300 transition"
              >
                Quit Quiz
              </button>
            )}
          </div>

          {!submitted ? (
            <div className="space-y-6">
              {/* Progress bar */}
              <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                <span>Question {currentIdx + 1} of {activeQuiz.questions.length}</span>
                <span>{Math.round(((currentIdx + 1) / activeQuiz.questions.length) * 100)}%</span>
              </div>
              <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
                <div 
                  className="bg-violet-500 h-full transition-all duration-300" 
                  style={{ width: `${((currentIdx + 1) / activeQuiz.questions.length) * 100}%` }}
                ></div>
              </div>

              <div className="space-y-4 pt-2">
                <h3 className="text-lg font-bold text-white leading-relaxed">
                  {activeQuiz.questions[currentIdx].question}
                </h3>

                <div className="grid grid-cols-1 gap-3">
                  {activeQuiz.questions[currentIdx].options.map((opt, optIdx) => {
                    const qId = activeQuiz.questions[currentIdx].id;
                    const isSelected = selectedAnswers[qId] === optIdx;
                    return (
                      <button
                        key={optIdx}
                        onClick={() => setSelectedAnswers({ ...selectedAnswers, [qId]: optIdx })}
                        className={`w-full text-left p-4 rounded-xl border text-sm font-medium transition flex items-center justify-between ${
                          isSelected
                            ? 'bg-violet-600/20 border-violet-500 text-white shadow-lg'
                            : 'bg-slate-950 border-white/10 text-slate-300 hover:bg-slate-900 hover:border-white/20'
                        }`}
                      >
                        <span>{opt}</span>
                        <span className={`w-5 h-5 rounded-full border flex items-center justify-center text-xs ${
                          isSelected ? 'bg-violet-500 border-violet-400 text-white' : 'border-slate-600'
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
                  onClick={() => setCurrentIdx(prev => Math.max(0, prev - 1))}
                  disabled={currentIdx === 0}
                  className="px-5 py-2.5 rounded-xl bg-white/5 text-xs font-semibold text-slate-300 hover:bg-white/10 disabled:opacity-40 transition"
                >
                  Previous
                </button>

                {currentIdx < activeQuiz.questions.length - 1 ? (
                  <button
                    onClick={() => setCurrentIdx(prev => prev + 1)}
                    className="px-6 py-2.5 rounded-xl bg-violet-600 text-xs font-semibold text-white hover:bg-violet-500 transition shadow-lg shadow-violet-600/30"
                  >
                    Next Question
                  </button>
                ) : (
                  <button
                    onClick={handleSubmitQuiz}
                    className="px-8 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-xs font-semibold text-white hover:from-emerald-500 hover:to-teal-500 transition shadow-lg shadow-emerald-600/30 flex items-center gap-2"
                  >
                    <Award className="w-4 h-4" />
                    <span>Submit Quiz</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* RESULTS VIEW */
            <div className="text-center space-y-6 py-6">
              <div className="w-20 h-20 rounded-3xl bg-violet-500/20 border border-violet-500/40 text-violet-400 flex items-center justify-center mx-auto shadow-2xl">
                <Award className="w-10 h-10" />
              </div>
              
              <div className="space-y-2">
                <h3 className="text-2xl font-bold text-white">AI Quiz Completed!</h3>
                <p className="text-lg text-slate-300 font-mono">
                  Your Score: <span className="text-violet-400 font-bold">{score} / {activeQuiz.questions.length}</span>
                </p>
                <p className="text-xs text-emerald-400 font-mono">+{score * 25} XP Earned!</p>
              </div>

              <div className="space-y-4 max-w-xl mx-auto text-left pt-4">
                <h4 className="text-xs font-mono uppercase tracking-wider text-slate-400">Answer Review & Explanations</h4>
                {activeQuiz.questions.map(q => {
                  const userAns = selectedAnswers[q.id];
                  const isCorrect = userAns === q.correctAnswer;
                  return (
                    <div key={q.id} className="p-4 rounded-xl bg-slate-950 border border-white/10 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-semibold">
                        {isCorrect ? <CheckCircle className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-rose-400" />}
                        <span className="text-white">{q.question}</span>
                      </div>
                      <p className="text-xs text-slate-400 pl-6">
                        <strong>Correct Answer:</strong> {q.options[q.correctAnswer]}
                      </p>
                      <p className="text-xs text-slate-300 pl-6 italic">{q.explanation}</p>
                    </div>
                  );
                })}
              </div>

              <button
                onClick={() => setActiveQuiz(null)}
                className="px-8 py-3 bg-violet-600 text-white font-semibold rounded-xl text-sm hover:bg-violet-500 transition shadow-lg shadow-violet-600/30 flex items-center gap-2 mx-auto"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Generate Another Quiz</span>
              </button>
            </div>
          )}
        </div>
      )}

    </div>
  );
}
