import React, { useState, useEffect } from 'react';
import { ActivityPayload, NavigationIntent } from '../types';
import { CODE_ACADEMY_LESSONS } from '../lib/searchCatalog';
import { getApiUrl } from '../lib/api';
import { Code, Terminal, Sparkles, Cpu, Bot, Wrench, Trophy, CheckCircle2, Copy, Play, ArrowRight, Loader2, BookOpen } from 'lucide-react';

interface InnovationLabProps {
  recordActivity: (payload: ActivityPayload) => void;
  navigationIntent?: NavigationIntent | null;
  onConsumeIntent?: () => void;
}

export function InnovationLab({ recordActivity, navigationIntent, onConsumeIntent }: InnovationLabProps) {
  const [subTab, setSubTab] = useState<'code' | 'robotics' | 'ai' | 'projects' | 'challenges'>('code');

  // Code Academy state
  const [selectedLanguage, setSelectedLanguage] = useState<'Python' | 'JavaScript' | 'HTML/CSS'>('Python');
  const [codeSnippet, setCodeSnippet] = useState<string>(`# Python Beginner Lesson: Functions and Loops
def calculate_factorial(n):
    if n == 0:
        return 1
    return n * calculate_factorial(n - 1)

result = calculate_factorial(5)
print(f"Factorial of 5 is: {result}")`);
  const [codeExplanation, setCodeExplanation] = useState<string | null>(null);
  const [explainingCode, setExplainingCode] = useState(false);

  // Project Builder state
  const [brainstormIdea, setBrainstormIdea] = useState('');
  const [aiProjectPlan, setAiProjectPlan] = useState<string | null>(null);
  const [brainstorming, setBrainstorming] = useState(false);

  useEffect(() => {
    if (navigationIntent?.tab === 'lab') {
      if (navigationIntent.labSubTab) {
        setSubTab(navigationIntent.labSubTab);
      }
      if (navigationIntent.labLanguage) {
        setSelectedLanguage(navigationIntent.labLanguage);
        const found = CODE_ACADEMY_LESSONS.find(l => l.language === navigationIntent.labLanguage);
        if (found) setCodeSnippet(found.code);
      }
      if (navigationIntent.projectIdea) {
        setBrainstormIdea(navigationIntent.projectIdea);
      }
      onConsumeIntent?.();
    }
  }, [navigationIntent, onConsumeIntent]);

  // Challenges state persisted locally to prevent re-claiming on refresh
  const [challenges, setChallenges] = useState<{ id: string; title: string; category: string; xp: number; completed: boolean }[]>(() => {
    try {
      const saved = localStorage.getItem('nexora_lab_challenges');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { id: 'c1', title: 'Smart Plant Watering Bot', category: 'Robotics & IoT', xp: 100, completed: false },
      { id: 'c2', title: 'Sentiment Analysis Python Script', category: 'AI & NLP', xp: 120, completed: false },
      { id: 'c3', title: 'Responsive CSS Glassmorphism Dashboard', category: 'Frontend', xp: 80, completed: false }
    ];
  });

  useEffect(() => {
    try {
      localStorage.setItem('nexora_lab_challenges', JSON.stringify(challenges));
    } catch {}
  }, [challenges]);

  const handleExplainCode = async () => {
    if (!codeSnippet.trim() || explainingCode) return;
    setExplainingCode(true);
    setCodeExplanation(null);

    try {
      const res = await fetch(getApiUrl('/api/gemini'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `Explain this ${selectedLanguage} code step by step for a student:\n\n${codeSnippet}`,
          systemInstruction: 'You are an expert programming tutor. Explain code clearly with bullet points and examples.'
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setCodeExplanation(data.text);
      recordActivity({
        type: 'coding_practice',
        title: `Code Academy (${selectedLanguage} Analysis)`,
        module: 'Innovation Lab',
        xpAmount: 15,
      });
    } catch (err: any) {
      setCodeExplanation(`⚠️ Error: ${err.message || 'Failed to explain code.'}`);
    } finally {
      setExplainingCode(false);
    }
  };

  const handleBrainstormProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brainstormIdea.trim() || brainstorming) return;
    setBrainstorming(true);
    setAiProjectPlan(null);

    try {
      const res = await fetch(getApiUrl('/api/gemini'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `Create a step-by-step project blueprint for this innovation idea: "${brainstormIdea}". Include materials, learning objectives, and implementation phases.`,
          systemInstruction: 'You are an expert engineering mentor and project architect.'
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setAiProjectPlan(data.text);
      recordActivity({
        type: 'innovation_project',
        title: `Project Blueprint: ${brainstormIdea.slice(0, 42)}`,
        module: 'Innovation Lab',
        xpAmount: 30,
      });
    } catch (err: any) {
      setAiProjectPlan(`⚠️ Error: ${err.message || 'Brainstorming failed.'}`);
    } finally {
      setBrainstorming(false);
    }
  };

  const completeChallenge = (id: string, xp: number) => {
    setChallenges(challenges.map(c => {
      if (c.id === id && !c.completed) {
        recordActivity({
          type: 'innovation_challenge',
          title: `Completed Challenge: ${c.title}`,
          module: 'Innovation Lab',
          xpAmount: xp,
          dedupKey: `lab-challenge:${c.id}`,
        });
        return { ...c, completed: true };
      }
      return c;
    }));
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900/60 border border-white/10 rounded-2xl p-6 backdrop-blur-xl">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-500 via-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-lg">
            <Code className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Innovation Lab</h1>
            <p className="text-sm text-slate-400">Code Academy, Robotics, AI Engineering, Project Builder & Challenges.</p>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="flex items-center gap-1 bg-slate-950 border border-white/10 rounded-xl p-1.5 flex-wrap">
          <button
            onClick={() => setSubTab('code')}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg transition ${subTab === 'code' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            Code Academy
          </button>
          <button
            onClick={() => setSubTab('robotics')}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg transition ${subTab === 'robotics' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            Robotics
          </button>
          <button
            onClick={() => setSubTab('ai')}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg transition ${subTab === 'ai' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            AI Academy
          </button>
          <button
            onClick={() => setSubTab('projects')}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg transition ${subTab === 'projects' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            Project Builder
          </button>
          <button
            onClick={() => setSubTab('challenges')}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg transition ${subTab === 'challenges' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            Challenges
          </button>
        </div>
      </div>

      {/* MODULE 1: CODE ACADEMY */}
      {subTab === 'code' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-8 backdrop-blur-xl space-y-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Interactive Code Studio</h2>
              <div className="flex items-center gap-1 bg-slate-950 border border-white/10 rounded-xl p-1">
                {(['Python', 'JavaScript', 'HTML/CSS'] as const).map(lang => (
                  <button
                    key={lang}
                    onClick={() => {
                      setSelectedLanguage(lang);
                      if (lang === 'Python') setCodeSnippet(`# Python Beginner Lesson\ndef greet(name):\n    return f"Hello, {name}!"\n\nprint(greet("Scholar"))`);
                      if (lang === 'JavaScript') setCodeSnippet(`// JavaScript Async Lesson\nasync function fetchSystemData() {\n    return { status: "Online", uptime: "99.9%" };\n}\nfetchSystemData().then(console.log);`);
                      if (lang === 'HTML/CSS') setCodeSnippet(`<!-- HTML & CSS Glass Card -->\n<div style="background: rgba(255,255,255,0.1); padding: 20px; border-radius: 16px;">\n  <h2 style="color: white;">NEXORA Card</h2>\n</div>`);
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${selectedLanguage === lang ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <textarea
                value={codeSnippet}
                onChange={(e) => setCodeSnippet(e.target.value)}
                rows={10}
                className="w-full bg-slate-950 border border-white/15 rounded-2xl p-4 font-mono text-xs text-cyan-300 leading-relaxed focus:outline-none focus:border-blue-500 shadow-inner"
              />
            </div>

            <button
              onClick={handleExplainCode}
              disabled={explainingCode}
              className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-xl text-xs hover:from-blue-500 hover:to-indigo-500 transition shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {explainingCode ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>Explain Code with Gemini AI (+15 XP)</span>
            </button>
          </div>

          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-8 backdrop-blur-xl space-y-6 shadow-xl flex flex-col justify-between">
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-white">AI Code Breakdown</h2>
              <div className="bg-slate-950 border border-white/10 rounded-2xl p-6 min-h-[250px] max-h-[400px] overflow-y-auto text-xs text-slate-200 leading-relaxed font-mono whitespace-pre-wrap">
                {codeExplanation || 'Click "Explain Code with Gemini AI" to analyze and understand how this code works.'}
              </div>
            </div>
          </div>

        </div>
      )}

      {/* MODULE 2: ROBOTICS ACADEMY */}
      {subTab === 'robotics' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { title: 'Robotics Fundamentals', desc: 'Kinematics, degrees of freedom, and actuator mechanics.', icon: Cpu },
            { title: 'Sensors & Microcontrollers', desc: 'Arduino, ESP32, LiDAR, ultrasonic rangefinders, and IMUs.', icon: Terminal },
            { title: 'Electronics Safety & Power', desc: 'Current limiting, voltage regulation, battery management, and fusing.', icon: Wrench }
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <div key={idx} className="bg-slate-900/60 border border-white/10 rounded-3xl p-8 backdrop-blur-xl space-y-4 shadow-xl">
                <div className="w-12 h-12 rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-white">{item.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      )}

      {/* MODULE 3: AI ACADEMY */}
      {subTab === 'ai' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            { title: 'Machine Learning Basics', desc: 'Supervised vs unsupervised learning, regression, and decision trees.' },
            { title: 'Neural Networks & Deep Learning', desc: 'Perceptrons, multi-layer networks, backpropagation, and activation functions.' },
            { title: 'Computer Vision', desc: 'Convolutional neural networks, object detection, and image segmentation.' },
            { title: 'Natural Language Processing', desc: 'Tokenization, embeddings, transformer models, and sentiment analysis.' },
            { title: 'Responsible AI & Ethics', desc: 'Bias mitigation, model transparency, privacy preservation, and safety alignment.' }
          ].map((item, idx) => (
            <div key={idx} className="bg-slate-900/60 border border-white/10 rounded-2xl p-6 backdrop-blur-xl space-y-3 shadow-xl">
              <span className="text-xs font-mono text-cyan-400">Module 0{idx + 1}</span>
              <h3 className="text-lg font-bold text-white">{item.title}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      )}

      {/* MODULE 4: PROJECT BUILDER */}
      {subTab === 'projects' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-8 backdrop-blur-xl space-y-6 shadow-xl">
            <h2 className="text-lg font-bold text-white">AI Project Brainstormer</h2>
            <form onSubmit={handleBrainstormProject} className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1.5">What do you want to build?</label>
                <input
                  type="text"
                  required
                  value={brainstormIdea}
                  onChange={(e) => setBrainstormIdea(e.target.value)}
                  placeholder="e.g. Smart greenhouse monitor with Arduino and Python dashboard"
                  className="w-full bg-slate-950 border border-white/15 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-blue-500"
                />
              </div>

              <button
                type="submit"
                disabled={brainstorming}
                className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-xl text-xs hover:from-blue-500 hover:to-indigo-500 transition shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {brainstorming ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>Generate AI Project Blueprint (+30 XP)</span>
              </button>
            </form>
          </div>

          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-8 backdrop-blur-xl space-y-6 shadow-xl">
            <h2 className="text-lg font-bold text-white">Project Blueprint</h2>
            <div className="bg-slate-950 border border-white/10 rounded-2xl p-6 min-h-[250px] max-h-[400px] overflow-y-auto text-xs text-slate-200 leading-relaxed font-sans whitespace-pre-wrap">
              {aiProjectPlan || 'Enter your innovation idea on the left and generate a complete step-by-step project plan.'}
            </div>
          </div>

        </div>
      )}

      {/* MODULE 5: INNOVATION CHALLENGES */}
      {subTab === 'challenges' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Weekly Innovation Challenges</h2>
            <span className="text-xs font-mono text-blue-400">
              {challenges.filter(c => c.completed).length} / {challenges.length} Completed
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {challenges.map(c => (
              <div key={c.id} className={`bg-slate-900/60 border rounded-2xl p-6 space-y-6 shadow-xl transition ${c.completed ? 'border-emerald-500/30 bg-emerald-950/10' : 'border-white/10'}`}>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-blue-400">{c.category}</span>
                    <span className="text-amber-400 font-bold">+{c.xp} XP</span>
                  </div>
                  <h3 className="text-lg font-bold text-white">{c.title}</h3>
                </div>

                <button
                  onClick={() => completeChallenge(c.id, c.xp)}
                  disabled={c.completed}
                  className={`w-full py-3 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-2 ${
                    c.completed ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/30'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{c.completed ? 'Completed' : 'Complete Challenge'}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
