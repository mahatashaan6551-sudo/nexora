import React, { useState } from 'react';
import { ActiveTab, NavigationIntent } from '../types';
import { Sparkles, Brain, BookOpen, Globe, Code, Zap, Trophy, ArrowRight, Search, Compass, Cpu, Atom } from 'lucide-react';

interface HomeProps {
  setActiveTab: (tab: ActiveTab) => void;
  onNavigate?: (intent: NavigationIntent) => void;
}

export function Home({ setActiveTab, onNavigate }: HomeProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      if (onNavigate) {
        onNavigate({
          tab: 'tutor',
          tutorMode: 'chat',
          tutorPrompt: trimmed,
          autoSendTutor: true,
        });
      } else {
        setActiveTab('tutor');
      }
      return;
    }

    if (onNavigate) {
      onNavigate({ tab: 'universe' });
    } else {
      setActiveTab('universe');
    }
  };

  const featureCards = [
    {
      id: 'tutor' as ActiveTab,
      title: 'NEXORA AI Tutor',
      description: 'AI-powered educational assistant providing step-by-step concept explanations in English, Hindi, and Bengali.',
      icon: Brain,
      color: 'from-blue-600 to-indigo-600',
      tag: 'AI Powered'
    },
    {
      id: 'study' as ActiveTab,
      title: 'Study Hub',
      description: 'Organize subjects, create and edit detailed study notes, plan your schedule, and test knowledge with quizzes.',
      icon: BookOpen,
      color: 'from-indigo-600 to-violet-600',
      tag: 'Productivity'
    },
    {
      id: 'universe' as ActiveTab,
      title: 'Knowledge Universe',
      description: 'Explore deep-dive encyclopedic articles across Science, Mathematics, Technology, History, and Space.',
      icon: Globe,
      color: 'from-violet-600 to-purple-600',
      tag: 'Encyclopedia'
    },
    {
      id: 'lab' as ActiveTab,
      title: 'Innovation Lab',
      description: 'Master programming tutorials, robotics learning, AI basics, and beginner-friendly coding lessons.',
      icon: Code,
      color: 'from-blue-500 to-cyan-600',
      tag: 'Tech & Code'
    },
    {
      id: 'assistant' as ActiveTab,
      title: 'Life Assistant',
      description: 'Solve everyday problems with writing assistance, daily planning, focus timers, and skill development.',
      icon: Zap,
      color: 'from-cyan-600 to-teal-600',
      tag: 'Everyday Help'
    },
    {
      id: 'missions' as ActiveTab,
      title: 'Mission Center',
      description: 'Complete daily learning challenges, earn XP points, level up your scholar rank, and unlock achievements.',
      icon: Trophy,
      color: 'from-amber-600 to-orange-600',
      tag: 'Gamification'
    }
  ];

  const popularTopics: {
    title: string;
    category: string;
    icon: typeof Atom;
    count: string;
    intent: NavigationIntent;
  }[] = [
    {
      title: 'Quantum Physics',
      category: 'Science',
      icon: Atom,
      count: '14 articles',
      intent: { tab: 'universe', universeTopicId: 'sci-1' },
    },
    {
      title: 'Neural Networks & Deep Learning',
      category: 'Technology',
      icon: Cpu,
      count: '22 lessons',
      intent: { tab: 'lab', labSubTab: 'ai' },
    },
    {
      title: 'Python Mastery & Algorithms',
      category: 'Innovation Lab',
      icon: Code,
      count: '18 modules',
      intent: { tab: 'lab', labSubTab: 'code', labLanguage: 'Python' },
    },
    {
      title: 'Space Exploration & Black Holes',
      category: 'Knowledge',
      icon: Compass,
      count: '9 guides',
      intent: { tab: 'universe', universeTopicId: 'space-1' },
    },
    {
      title: 'World History & Industrial Era',
      category: 'History',
      icon: BookOpen,
      count: '12 topics',
      intent: { tab: 'universe', universeTopicId: 'hist-1' },
    },
    {
      title: 'Advanced Calculus & Series',
      category: 'Mathematics',
      icon: Sparkles,
      count: '15 quizzes',
      intent: {
        tab: 'tutor',
        tutorMode: 'chat',
        tutorSubject: 'Mathematics',
        tutorPrompt: 'Explain Advanced Calculus & Series step-by-step with an example.',
      },
    },
  ];

  return (
    <div className="space-y-24 pb-20">
      
      {/* Hero Section */}
      <section className="relative pt-20 pb-16 overflow-hidden">
        {/* Background Glow Accents */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-gradient-to-tr from-blue-600/20 via-indigo-600/20 to-violet-600/10 blur-[120px] rounded-full pointer-events-none"></div>

        <div className="max-w-5xl mx-auto px-6 text-center relative z-10 space-y-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-medium tracking-wide">
            <Sparkles className="w-3.5 h-3.5 animate-spin" />
            <span>Think. Learn. Discover.</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-[1.1]">
            Your Universe of <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-300 to-violet-400">Knowledge</span>
          </h1>

          <p className="text-lg sm:text-xl text-slate-300 max-w-2xl mx-auto font-normal leading-relaxed">
            Empowering students to learn effectively and helping ordinary people solve everyday problems using artificial intelligence, curated science, and modern technology.
          </p>

          {/* Search Bar */}
          <form onSubmit={handleSearch} className="max-w-2xl mx-auto flex items-center bg-slate-900/90 border border-white/15 rounded-2xl p-2 shadow-2xl backdrop-blur-xl">
            <div className="pl-4 pr-2 text-slate-400">
              <Search className="w-5 h-5" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="What do you want to learn or solve today? (e.g. Explain quantum entanglement)"
              className="w-full bg-transparent border-none text-white placeholder-slate-500 text-sm focus:outline-none px-2 py-3"
            />
            <button
              type="submit"
              className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-xl text-sm hover:from-blue-500 hover:to-indigo-500 transition shadow-lg shadow-blue-600/30 whitespace-nowrap shrink-0 flex items-center gap-2"
            >
              <span>Explore</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick CTA */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <button
              onClick={() => setActiveTab('tutor')}
              className="px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-sm transition flex items-center gap-2"
            >
              <Brain className="w-4 h-4 text-blue-400" />
              <span>Launch AI Tutor</span>
            </button>
            <button
              onClick={() => setActiveTab('study')}
              className="px-6 py-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 font-semibold text-sm transition flex items-center gap-2"
            >
              <BookOpen className="w-4 h-4 text-violet-400" />
              <span>Open Study Hub</span>
            </button>
          </div>
        </div>
      </section>

      {/* 6 Interactive Feature Cards */}
      <section className="max-w-7xl mx-auto px-6">
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <h2 className="text-xs font-mono uppercase tracking-widest text-blue-400">Core Ecosystem</h2>
          <h3 className="text-3xl font-bold text-white tracking-tight">Explore NEXORA Modules</h3>
          <p className="text-sm text-slate-400">Designed with precision for students, developers, and lifelong learners.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {featureCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.id}
                onClick={() => setActiveTab(card.id)}
                className="group relative bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-2xl p-8 hover:border-blue-500/40 hover:bg-slate-900/80 transition-all duration-300 cursor-pointer flex flex-col justify-between shadow-xl"
              >
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div className={`w-14 h-14 rounded-2xl bg-gradient-to-tr ${card.color} flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform`}>
                      <Icon className="w-7 h-7" />
                    </div>
                    <span className="text-xs font-mono px-3 py-1 rounded-full bg-white/5 text-slate-300 border border-white/10">
                      {card.tag}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-xl font-bold text-white group-hover:text-blue-400 transition-colors">
                      {card.title}
                    </h4>
                    <p className="text-sm text-slate-400 leading-relaxed">
                      {card.description}
                    </p>
                  </div>
                </div>

                <div className="pt-6 mt-6 border-t border-white/10 flex items-center justify-between text-xs font-semibold text-blue-400 group-hover:translate-x-1 transition-transform">
                  <span>Access Module</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Popular Learning Topics */}
      <section className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between mb-12 gap-4">
          <div>
            <h2 className="text-xs font-mono uppercase tracking-widest text-violet-400">Curated Library</h2>
            <h3 className="text-3xl font-bold text-white tracking-tight mt-1">Popular Learning Topics</h3>
          </div>
          <button
            onClick={() => setActiveTab('universe')}
            className="text-xs font-semibold text-blue-400 hover:text-blue-300 flex items-center gap-1.5"
          >
            <span>Browse All Topics</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {popularTopics.map((topic, idx) => {
            const Icon = topic.icon;
            return (
              <div
                key={idx}
                onClick={() => (onNavigate ? onNavigate(topic.intent) : setActiveTab(topic.intent.tab))}
                className="bg-slate-900/40 border border-white/10 rounded-xl p-6 hover:border-violet-500/30 transition cursor-pointer flex items-center gap-4 group"
              >
                <div className="w-12 h-12 rounded-xl bg-violet-600/10 border border-violet-500/20 flex items-center justify-center text-violet-400 shrink-0 group-hover:scale-105 transition-transform">
                  <Icon className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs text-violet-400 font-mono mb-1">
                    <span>{topic.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{topic.count}</span>
                  </div>
                  <h4 className="text-base font-semibold text-white truncate group-hover:text-violet-300 transition-colors">
                    {topic.title}
                  </h4>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* About Section */}
      <section className="max-w-7xl mx-auto px-6">
        <div className="bg-gradient-to-r from-blue-950/40 via-indigo-950/40 to-slate-950 border border-white/10 rounded-3xl p-8 sm:p-12 lg:p-16 relative overflow-hidden">
          <div className="absolute right-0 top-0 w-96 h-96 bg-blue-600/10 blur-[100px] pointer-events-none"></div>
          
          <div className="max-w-3xl space-y-6 relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 text-xs font-mono">
              <span>About NEXORA Platform</span>
            </div>

            <h3 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
              Bridging Human Curiosity with Artificial Intelligence
            </h3>

            <p className="text-slate-300 leading-relaxed text-base sm:text-lg">
              NEXORA was built with a singular vision: to create an intelligent, immersive educational environment where students can master complex scientific concepts and everyday people can instantly find structured, reliable answers to real-world problems.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6">
              <div className="space-y-1 border-l-2 border-blue-500 pl-4">
                <p className="text-2xl font-bold text-white font-mono">3 Languages</p>
                <p className="text-xs text-slate-400">English, Hindi & Bengali tutoring support</p>
              </div>
              <div className="space-y-1 border-l-2 border-indigo-500 pl-4">
                <p className="text-2xl font-bold text-white font-mono">Real-Time AI</p>
                <p className="text-xs text-slate-400">Powered by advanced Google Gemini models</p>
              </div>
              <div className="space-y-1 border-l-2 border-violet-500 pl-4">
                <p className="text-2xl font-bold text-white font-mono">Gamified XP</p>
                <p className="text-xs text-slate-400">Quests, achievements & rank progression</p>
              </div>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
