import React, { useState, useEffect, useRef } from 'react';
import {
  ActivityPayload,
  AppPreferences,
  ChatMessage,
  LearningPersonalization,
  NavigationIntent,
  UserProfile,
} from '../types';
import { AI_TUTOR_PROMPTS, AI_TUTOR_SUBJECTS } from '../lib/searchCatalog';
import { getApiUrl } from '../lib/api';
import { VoiceAssistantPanel } from '../components/VoiceAssistantPanel';
import { VisualIntelligencePanel } from '../components/VisualIntelligencePanel';
import {
  Brain,
  Send,
  Sparkles,
  Globe,
  Loader2,
  Bot,
  User,
  CheckCircle2,
  Copy,
  Plus,
  Trash2,
  RotateCcw,
  BookOpen,
  Mic,
  Camera,
  MessageSquare,
  HelpCircle,
} from 'lucide-react';

interface AITutorProps {
  recordActivity: (payload: ActivityPayload) => void;
  navigationIntent?: NavigationIntent | null;
  onConsumeIntent?: () => void;
  appPrefs: AppPreferences;
  learningPrefs: LearningPersonalization;
  userProfile: UserProfile;
}

export function AITutor({
  recordActivity,
  navigationIntent,
  onConsumeIntent,
  appPrefs,
  learningPrefs,
  userProfile,
}: AITutorProps) {
  const [tutorMode, setTutorMode] = useState<'chat' | 'voice' | 'visual'>('chat');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Hello ${userProfile.displayName}! I am NEXORA Tutor, your patient educational assistant. Switch between Chat Tutor, Voice AI, or Visual & Document AI above—or ask any question below.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [language, setLanguage] = useState<'English' | 'Hindi' | 'Bengali'>(appPrefs.language);
  const [depth, setDepth] = useState<'Simple' | 'Detailed'>(
    learningPrefs.learningStyle === 'detailed' ? 'Detailed' : 'Simple'
  );
  const [subject, setSubject] = useState<string>('General');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLanguage(appPrefs.language);
  }, [appPrefs.language]);

  useEffect(() => {
    setDepth(learningPrefs.learningStyle === 'detailed' ? 'Detailed' : 'Simple');
  }, [learningPrefs.learningStyle]);

  const subjects = [...AI_TUTOR_SUBJECTS];
  const samplePrompts = AI_TUTOR_PROMPTS.map((p) => p.prompt);

  useEffect(() => {
    if (navigationIntent?.tab === 'tutor') {
      if (navigationIntent.tutorMode) {
        setTutorMode(navigationIntent.tutorMode);
      }
      if (navigationIntent.tutorSubject) {
        setSubject(navigationIntent.tutorSubject);
      }
      const promptToUse = navigationIntent.tutorPrompt;
      const shouldAutoSend = Boolean(navigationIntent.autoSendTutor && promptToUse);
      if (promptToUse && !shouldAutoSend) {
        setTutorMode('chat');
        setInput(promptToUse);
        setTimeout(() => inputRef.current?.focus(), 60);
      }
      onConsumeIntent?.();
      if (shouldAutoSend && promptToUse) {
        setTutorMode('chat');
        void handleSend(promptToUse);
      }
    }
  }, [navigationIntent, onConsumeIntent]);

  const handleSend = async (textToSend?: string) => {
    const query = textToSend || input;
    if (!query.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    if (!textToSend) setInput('');
    setLoading(true);
    setLastFailedPrompt(null);

    try {
      const historyPayload = messages.slice(-10).map((m) => ({
        role: m.role,
        text: m.text,
      }));

      const res = await fetch(getApiUrl('/api/gemini'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: query,
          history: historyPayload,
          language,
          depth,
          subject,
          stream: true,
          speedMode: depth === 'Simple' ? 'fast' : 'balanced',
          personalization: learningPrefs.enabled
            ? {
                learningStyle: learningPrefs.learningStyle,
                difficultyLevel: learningPrefs.difficultyLevel,
                interests: userProfile.interests.slice(0, 5),
                learningGoals: learningPrefs.learningGoals.slice(0, 4),
              }
            : undefined,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!res.ok) {
        const errData = contentType.includes('application/json')
          ? await res.json().catch(() => ({}))
          : { error: await res.text().catch(() => '') };
        throw new Error(errData.error || 'Failed to generate AI response.');
      }

      const assistantId = (Date.now() + 1).toString();
      const assistantTimestamp = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });

      if (contentType.includes('text/event-stream') && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let accumulated = '';
        let messageInserted = false;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line.startsWith('data:')) continue;
            const jsonStr = line.slice(5).trim();
            if (!jsonStr) continue;
            try {
              const evt = JSON.parse(jsonStr);
              if (evt.error) {
                throw new Error(evt.error);
              }
              if (evt.delta) {
                accumulated += evt.delta;
                if (!messageInserted) {
                  messageInserted = true;
                  setMessages([
                    ...updatedMessages,
                    {
                      id: assistantId,
                      role: 'assistant',
                      text: accumulated,
                      timestamp: assistantTimestamp,
                    },
                  ]);
                } else {
                  setMessages((prev) =>
                    prev.map((m) => (m.id === assistantId ? { ...m, text: accumulated } : m))
                  );
                }
              }
            } catch (parseErr: any) {
              if (parseErr?.message && parseErr.message !== 'Unexpected end of JSON input') {
                throw parseErr;
              }
            }
          }
        }

        if (!messageInserted) {
          setMessages([
            ...updatedMessages,
            {
              id: assistantId,
              role: 'assistant',
              text: accumulated || 'No response generated.',
              timestamp: assistantTimestamp,
            },
          ]);
        }
      } else {
        const data = await res.json();
        setMessages([
          ...updatedMessages,
          {
            id: assistantId,
            role: 'assistant',
            text: data.text || 'No response generated.',
            timestamp: assistantTimestamp,
          },
        ]);
      }

      recordActivity({
        type: 'ai_tutor_session',
        title: `AI Tutor (${subject}): ${query.slice(0, 48)}${query.length > 48 ? '...' : ''}`,
        module: 'AI Tutor',
        xpAmount: 15,
      });
    } catch (err: any) {
      setLastFailedPrompt(query);
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: `⚠️ Error: ${err.message || 'Unable to connect to AI server. Please verify GEMINI_API_KEY configuration.'}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages([...updatedMessages, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = () => {
    if (lastFailedPrompt) {
      setMessages((prev) => prev.slice(0, -1));
      handleSend(lastFailedPrompt);
    }
  };

  const handleNewChat = () => {
    setMessages([
      {
        id: Date.now().toString(),
        role: 'assistant',
        text: `Started a new session in ${subject} (${depth} mode). What concept would you like to explore?`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setLastFailedPrompt(null);
  };

  const handleClearChat = () => {
    setMessages([]);
    setLastFailedPrompt(null);
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-slate-900/60 border border-white/10 rounded-2xl p-5 sm:p-6 backdrop-blur-xl">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shrink-0">
            <Brain className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold text-white">NEXORA AI Tutor</h1>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-mono border border-emerald-500/20 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Gemini Multimodal AI
              </span>
              {learningPrefs.enabled && (
                <span className="px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-300 text-[11px] font-mono border border-blue-500/25">
                  {learningPrefs.learningStyle} · {learningPrefs.difficultyLevel}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              Interactive Chat, Hands-Free Voice AI, and Visual Diagram & PDF Intelligence.
            </p>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center gap-1 bg-slate-950 border border-white/10 rounded-xl p-1 w-full md:w-auto overflow-x-auto">
          <button
            type="button"
            onClick={() => setTutorMode('chat')}
            className={`flex-1 md:flex-none px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition ${
              tutorMode === 'chat'
                ? 'bg-blue-600 text-white shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Chat Tutor</span>
          </button>
          <button
            type="button"
            onClick={() => setTutorMode('voice')}
            className={`flex-1 md:flex-none px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition ${
              tutorMode === 'voice'
                ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            <span>Voice AI</span>
          </button>
          <button
            type="button"
            onClick={() => setTutorMode('visual')}
            className={`flex-1 md:flex-none px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition ${
              tutorMode === 'visual'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Visual & Doc AI</span>
          </button>
        </div>
      </div>

      {/* Shared Control Bar: Subject, Depth, Language */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-900/40 border border-white/10 rounded-2xl p-4 backdrop-blur-xl">
        {/* Subject */}
        <div className="space-y-1">
          <label className="text-[11px] font-mono uppercase text-slate-400 flex items-center gap-1">
            <BookOpen className="w-3.5 h-3.5 text-blue-400" /> Subject Focus
          </label>
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full bg-slate-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
          >
            {subjects.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {/* Explanation Depth */}
        <div className="space-y-1">
          <label className="text-[11px] font-mono uppercase text-slate-400 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> Explanation Depth
          </label>
          <div className="flex items-center gap-1 bg-slate-950 border border-white/15 rounded-xl p-1">
            {(['Simple', 'Detailed'] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDepth(d)}
                className={`flex-1 py-1.5 text-xs font-medium rounded-lg transition ${
                  depth === d
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {/* Language */}
        <div className="space-y-1">
          <label className="text-[11px] font-mono uppercase text-slate-400 flex items-center gap-1">
            <Globe className="w-3.5 h-3.5 text-violet-400" /> Language
          </label>
          <div className="flex items-center gap-1 bg-slate-950 border border-white/15 rounded-xl p-1">
            {(['English', 'Hindi', 'Bengali'] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLanguage(l)}
                className={`flex-1 py-1.5 text-xs font-medium rounded-lg transition ${
                  language === l
                    ? 'bg-violet-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* VOICE AI MODE */}
      {tutorMode === 'voice' && (
        <VoiceAssistantPanel
          language={language}
          subject={subject}
          learningPrefs={learningPrefs}
          recordActivity={recordActivity}
        />
      )}

      {/* VISUAL & DOCUMENT AI MODE */}
      {tutorMode === 'visual' && (
        <VisualIntelligencePanel
          language={language}
          learningPrefs={learningPrefs}
          recordActivity={recordActivity}
        />
      )}

      {/* CHAT TUTOR MODE */}
      {tutorMode === 'chat' && (
        <>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <p className="text-xs font-mono uppercase tracking-wider text-slate-400">
              Suggested Prompts
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleNewChat}
                className="px-3.5 py-1.5 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/30 text-xs font-semibold rounded-xl transition flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Chat</span>
              </button>
              <button
                type="button"
                onClick={handleClearChat}
                className="px-3.5 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 text-xs font-semibold rounded-xl transition flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {samplePrompts.map((prompt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSend(prompt)}
                className="px-3.5 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-slate-300 hover:text-white hover:border-blue-500/40 transition flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span>{prompt}</span>
              </button>
            ))}
          </div>

          {/* Chat Messages Box */}
          <div className="bg-slate-900/40 border border-white/10 rounded-2xl p-4 sm:p-6 min-h-[400px] max-h-[580px] overflow-y-auto space-y-5 backdrop-blur-xl">
            {messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              const isLatestAssistant = !isUser && idx === messages.length - 1 && msg.id !== 'welcome';
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-3 sm:gap-4 ${isUser ? 'flex-row-reverse' : ''}`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isUser
                        ? 'bg-indigo-600 text-white'
                        : 'bg-blue-600/20 border border-blue-500/30 text-blue-400'
                    }`}
                  >
                    {isUser ? <User className="w-4 h-4" /> : <Bot className="w-5 h-5" />}
                  </div>

                  <div
                    className={`max-w-[85%] rounded-2xl p-4 sm:p-5 space-y-2 ${
                      isUser
                        ? 'bg-blue-600 text-white rounded-tr-none'
                        : 'bg-slate-900/95 border border-white/10 text-slate-200 rounded-tl-none shadow-lg'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4 text-[11px] opacity-70 font-mono pb-1 border-b border-white/10">
                      <span>{isUser ? 'You' : 'NEXORA Tutor'}</span>
                      <div className="flex items-center gap-2">
                        <span>{msg.timestamp}</span>
                        {!isUser && (
                          <button
                            type="button"
                            onClick={() => copyToClipboard(msg.text, msg.id)}
                            className="hover:text-white transition"
                            title="Copy text"
                          >
                            {copiedId === msg.id ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="text-sm leading-relaxed whitespace-pre-wrap font-sans">
                      {msg.text}
                    </div>

                    {/* Adaptive Teaching Follow-up Chips */}
                    {isLatestAssistant && !msg.text.includes('⚠️ Error') && !loading && (
                      <div className="pt-2 flex flex-wrap gap-1.5 border-t border-white/5">
                        <button
                          type="button"
                          onClick={() =>
                            handleSend(
                              "I didn't fully understand that. Please re-explain it much more simply with an everyday analogy."
                            )
                          }
                          className="px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 text-[11px] text-amber-300 flex items-center gap-1 transition"
                        >
                          <HelpCircle className="w-3 h-3" />
                          <span>I didn&apos;t understand — Explain Simpler</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleSend('Break this down step by step with numbered steps.')
                          }
                          className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-slate-300 transition"
                        >
                          Step-by-Step
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleSend('Give me 1 short practice question on this concept to check my understanding.')
                          }
                          className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-slate-300 transition"
                        >
                          Practice Question
                        </button>
                      </div>
                    )}

                    {/* Retry button if message indicates error */}
                    {!isUser && msg.text.includes('⚠️ Error') && lastFailedPrompt && (
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={handleRetry}
                          className="px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-300 text-xs font-semibold rounded-lg transition flex items-center gap-1.5"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Retry AI Request</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {messages.length === 0 && (
              <div className="text-center py-20 space-y-3">
                <Bot className="w-12 h-12 text-slate-600 mx-auto" />
                <p className="text-slate-400 text-sm">
                  Conversation cleared. Start a new topic or select a prompt above.
                </p>
              </div>
            )}

            {loading && (
              <div className="flex items-start gap-4">
                <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
                  <Bot className="w-5 h-5 animate-pulse" />
                </div>
                <div className="bg-slate-900/90 border border-white/10 rounded-2xl p-4 flex items-center gap-3 text-slate-400 text-sm">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
                  <span>
                    NEXORA Tutor is thinking ({depth} explanation in {subject})...
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Input Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-3"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask a ${subject} question in ${language} (${depth} explanation)...`}
              className="flex-1 bg-slate-900 border border-white/15 rounded-2xl px-5 py-4 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500/50 shadow-xl"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="px-6 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-2xl text-sm hover:from-blue-500 hover:to-indigo-500 transition shadow-lg shadow-blue-600/30 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 whitespace-nowrap"
            >
              <span>Send</span>
              <Send className="w-4 h-4" />
            </button>
          </form>
        </>
      )}
    </div>
  );
}
