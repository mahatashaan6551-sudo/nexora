import React, { useState, useEffect } from 'react';
import { ActivityPayload, NavigationIntent } from '../types';
import { getTodayDateStr } from '../lib/progressTracker';
import { UNIVERSE_TOPICS, UniverseTopicItem } from '../lib/searchCatalog';
import { getApiUrl } from '../lib/api';
import { Globe, Search, ArrowRight, BookOpen, Clock, X, Sparkles, Bookmark, BookmarkCheck, History, Atom, Compass, Cpu, Landmark, Mountain, CheckCircle2, Loader2, Bot, Send } from 'lucide-react';

interface KnowledgeUniverseProps {
  recordActivity: (payload: ActivityPayload) => void;
  navigationIntent?: NavigationIntent | null;
  onConsumeIntent?: () => void;
}

type UniverseTopic = UniverseTopicItem;

export function KnowledgeUniverse({ recordActivity, navigationIntent, onConsumeIntent }: KnowledgeUniverseProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | 'Science' | 'Space' | 'Technology' | 'History' | 'World'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTopic, setActiveTopic] = useState<UniverseTopic | null>(null);

  // Bookmarks state with localStorage
  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('nexora_universe_bookmarks');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  // Recently viewed
  const [recentViews, setRecentViews] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('nexora_universe_recent');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  // AI Explain state inside topic modal
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLanguage, setAiLanguage] = useState<'English' | 'Hindi' | 'Bengali'>('English');
  const [aiChatHistory, setAiChatHistory] = useState<{ role: string; text: string }[]>([]);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    localStorage.setItem('nexora_universe_bookmarks', JSON.stringify(bookmarks));
  }, [bookmarks]);

  useEffect(() => {
    localStorage.setItem('nexora_universe_recent', JSON.stringify(recentViews));
  }, [recentViews]);

  const toggleBookmark = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setBookmarks(prev => 
      prev.includes(id) ? prev.filter(b => b !== id) : [...prev, id]
    );
  };

  const handleOpenTopic = (topic: UniverseTopic) => {
    setActiveTopic(topic);
    setAiChatHistory([]);
    recordActivity({
      type: 'knowledge_article_read',
      title: `Read Topic: ${topic.title}`,
      module: 'Knowledge Universe',
      xpAmount: 10,
      dedupKey: `universe-read:${topic.id}:${getTodayDateStr()}`,
    });

    // Update recent views
    setRecentViews(prev => {
      const filtered = prev.filter(item => item !== topic.id);
      return [topic.id, ...filtered].slice(0, 5);
    });
  };

  useEffect(() => {
    if (navigationIntent?.tab === 'universe') {
      if (navigationIntent.universeTopicId) {
        const found = UNIVERSE_TOPICS.find(t => t.id === navigationIntent.universeTopicId);
        if (found) {
          handleOpenTopic(found);
        }
      }
      onConsumeIntent?.();
    }
  }, [navigationIntent, onConsumeIntent]);

  const handleAskAIExplain = async (customQuestion?: string) => {
    if (!activeTopic) return;
    const q = customQuestion || `Explain "${activeTopic.title}" in detail with examples.`;
    if (!q.trim() || aiLoading) return;

    const userMsg = { role: 'user', text: q };
    setAiChatHistory(prev => [...prev, userMsg]);
    if (!customQuestion) setAiPrompt('');
    setAiLoading(true);

    try {
      const res = await fetch(getApiUrl('/api/gemini'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: q,
          language: aiLanguage,
          systemInstruction: `You are NEXORA Knowledge Expert. Explain the topic "${activeTopic.title}" clearly with verified facts, engaging analogies, and examples. Respond in ${aiLanguage}.`
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setAiChatHistory(prev => [...prev, { role: 'model', text: data.text }]);
      recordActivity({
        type: 'knowledge_ai_explain',
        title: `AI Explain: ${activeTopic.title}`,
        module: 'Knowledge Universe',
        xpAmount: 15,
      });
    } catch (err: any) {
      setAiChatHistory(prev => [...prev, { role: 'model', text: `⚠️ Error: ${err.message || 'AI request failed.'}` }]);
    } finally {
      setAiLoading(false);
    }
  };

  const categories = [
    { id: 'All', label: 'All Categories', icon: Globe },
    { id: 'Science', label: 'Science', icon: Atom },
    { id: 'Space', label: 'Space', icon: Compass },
    { id: 'Technology', label: 'Technology', icon: Cpu },
    { id: 'History', label: 'History', icon: Landmark },
    { id: 'World', label: 'World', icon: Mountain },
  ];

  const filteredTopics = UNIVERSE_TOPICS.filter(t => {
    const matchesCat = selectedCategory === 'All' || t.category === selectedCategory;
    const matchesQuery = t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         t.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         t.subcategoryId.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesQuery;
  });

  const dailyDiscovery = UNIVERSE_TOPICS[0]; // Quantum Entanglement

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900/60 border border-white/10 rounded-2xl p-6 backdrop-blur-xl">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-violet-600 via-indigo-600 to-blue-600 flex items-center justify-center text-white shadow-lg">
            <Globe className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Knowledge Universe</h1>
            <p className="text-sm text-slate-400">Explore science, space, technology, history, and world geography with AI insights.</p>
          </div>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search universe topics..."
            className="w-full bg-slate-950 border border-white/15 rounded-xl pl-11 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500"
          />
        </div>
      </div>

      {/* Daily Discovery Banner */}
      {!searchQuery && selectedCategory === 'All' && (
        <div 
          onClick={() => handleOpenTopic(dailyDiscovery)}
          className="group relative bg-gradient-to-r from-violet-950/60 via-indigo-950/60 to-blue-950/60 border border-violet-500/30 rounded-3xl p-8 sm:p-10 cursor-pointer overflow-hidden backdrop-blur-xl shadow-2xl hover:border-violet-500/60 transition"
        >
          <div className="absolute right-0 top-0 w-96 h-96 bg-violet-600/10 blur-[100px] pointer-events-none"></div>

          <div className="max-w-2xl space-y-4 relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 text-violet-400 text-xs font-mono border border-violet-500/20">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Daily Discovery Spotlight</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-white group-hover:text-violet-300 transition-colors">
              {dailyDiscovery.title}
            </h2>

            <p className="text-sm text-slate-300 leading-relaxed">
              {dailyDiscovery.summary}
            </p>

            <div className="flex items-center gap-4 text-xs font-mono text-slate-400 pt-2">
              <span className="text-violet-400">{dailyDiscovery.category} &middot; {dailyDiscovery.subcategoryId}</span>
              <span>&middot;</span>
              <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {dailyDiscovery.readTime}</span>
            </div>
          </div>
        </div>
      )}

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {categories.map(cat => {
          const Icon = cat.icon;
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id as any)}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition flex items-center gap-2 ${
                isSelected
                  ? 'bg-violet-600 text-white shadow-lg shadow-violet-600/30'
                  : 'bg-slate-900/80 border border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Topics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredTopics.map(topic => {
          const isBookmarked = bookmarks.includes(topic.id);
          return (
            <div
              key={topic.id}
              onClick={() => handleOpenTopic(topic)}
              className="group bg-slate-900/60 border border-white/10 rounded-2xl p-7 hover:border-violet-500/40 transition cursor-pointer flex flex-col justify-between space-y-6 shadow-xl relative"
            >
              <button
                onClick={(e) => toggleBookmark(topic.id, e)}
                className="absolute top-6 right-6 p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 transition"
                title={isBookmarked ? 'Remove bookmark' : 'Bookmark topic'}
              >
                {isBookmarked ? <BookmarkCheck className="w-4 h-4 text-violet-400" /> : <Bookmark className="w-4 h-4" />}
              </button>

              <div className="space-y-4 pr-8">
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="text-violet-400">{topic.category} &middot; {topic.subcategoryId}</span>
                  <span className="px-2 py-0.5 rounded bg-white/5 text-slate-300">{topic.difficulty}</span>
                </div>

                <h3 className="text-xl font-bold text-white group-hover:text-violet-300 transition-colors">
                  {topic.title}
                </h3>

                <p className="text-sm text-slate-300 leading-relaxed line-clamp-3">
                  {topic.summary}
                </p>
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs font-semibold text-violet-400 group-hover:translate-x-1 transition-transform">
                <span>Explore Topic (+10 XP)</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </div>
          );
        })}

        {filteredTopics.length === 0 && (
          <div className="col-span-full text-center py-20 bg-slate-900/30 border border-white/10 rounded-2xl">
            <Globe className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400 text-sm">No topics found matching your filter or search.</p>
          </div>
        )}
      </div>

      {/* Topic Reading & AI Explain Modal */}
      {activeTopic && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xl flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-white/15 rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-y-auto p-8 space-y-6 shadow-2xl relative">
            <button
              onClick={() => setActiveTopic(null)}
              className="absolute top-6 right-6 p-2.5 rounded-full bg-white/5 hover:bg-white/10 text-slate-300 transition"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-3">
              <div className="flex items-center gap-3 text-xs font-mono text-violet-400">
                <span>{activeTopic.category} &middot; {activeTopic.subcategoryId}</span>
                <span>&middot;</span>
                <span>{activeTopic.difficulty}</span>
                <span>&middot;</span>
                <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {activeTopic.readTime}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {activeTopic.title}
              </h2>
            </div>

            <div className="p-4 rounded-xl bg-violet-950/20 border border-violet-500/20 text-slate-300 text-sm italic">
              {activeTopic.summary}
            </div>

            <div className="text-base text-slate-200 leading-relaxed font-sans space-y-4">
              <p>{activeTopic.content}</p>

              <div className="pt-4 space-y-2">
                <h4 className="text-xs font-mono uppercase tracking-wider text-violet-400">Verified Facts & Evidence</h4>
                <div className="space-y-2">
                  {activeTopic.verifiedFacts.map((fact, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-950 border border-white/5 text-xs text-slate-300">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{fact}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* AI Explain & Follow-up Section */}
            <div className="pt-6 border-t border-white/10 space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-violet-400" />
                  <span>Ask NEXORA AI Expert about this topic</span>
                </h3>

                <div className="flex items-center gap-2">
                  {(['English', 'Hindi', 'Bengali'] as const).map(lang => (
                    <button
                      key={lang}
                      onClick={() => setAiLanguage(lang)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${
                        aiLanguage === lang ? 'bg-violet-600 text-white' : 'bg-slate-950 text-slate-400 hover:text-white'
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>

              {aiChatHistory.length === 0 && (
                <button
                  onClick={() => handleAskAIExplain()}
                  disabled={aiLoading}
                  className="px-6 py-3 bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-semibold rounded-xl text-xs hover:from-violet-500 hover:to-indigo-500 transition shadow-lg shadow-violet-600/30 flex items-center gap-2"
                >
                  {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bot className="w-4 h-4" />}
                  <span>Generate Detailed AI Explanation (+15 XP)</span>
                </button>
              )}

              {/* Chat History */}
              <div className="space-y-4 max-h-[300px] overflow-y-auto">
                {aiChatHistory.map((msg, idx) => (
                  <div key={idx} className={`flex items-start gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs shrink-0 ${
                      msg.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-violet-600/20 text-violet-400 border border-violet-500/30'
                    }`}>
                      {msg.role === 'user' ? 'You' : 'AI'}
                    </div>
                    <div className={`max-w-[85%] rounded-2xl p-4 text-xs leading-relaxed ${
                      msg.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-slate-950 border border-white/10 text-slate-200'
                    }`}>
                      {msg.text}
                    </div>
                  </div>
                ))}

                {aiLoading && (
                  <div className="flex items-center gap-3 p-3 bg-slate-950 rounded-xl text-xs text-slate-400">
                    <Loader2 className="w-4 h-4 animate-spin text-violet-400" />
                    <span>AI Expert is formulating explanation in {aiLanguage}...</span>
                  </div>
                )}
              </div>

              {/* Follow-up input */}
              <form onSubmit={(e) => { e.preventDefault(); handleAskAIExplain(aiPrompt); }} className="flex items-center gap-3 pt-2">
                <input
                  type="text"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder={`Ask a follow-up question in ${aiLanguage}...`}
                  className="flex-1 bg-slate-950 border border-white/15 rounded-xl px-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-violet-500"
                />
                <button
                  type="submit"
                  disabled={aiLoading || !aiPrompt.trim()}
                  className="px-5 py-3 bg-violet-600 hover:bg-violet-500 text-white font-semibold rounded-xl text-xs transition shadow flex items-center gap-2 disabled:opacity-50"
                >
                  <span>Ask</span>
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
