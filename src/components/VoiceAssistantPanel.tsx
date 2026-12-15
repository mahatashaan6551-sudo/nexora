import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityPayload,
  LearningPersonalization,
} from '../types';
import { getApiUrl } from '../lib/api';
import {
  AlertCircle,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface VoiceAssistantPanelProps {
  language: 'English' | 'Hindi' | 'Bengali';
  subject: string;
  learningPrefs: LearningPersonalization;
  recordActivity: (payload: ActivityPayload) => void;
}

interface VoiceTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

const LANG_CODES: Record<'English' | 'Hindi' | 'Bengali', string> = {
  English: 'en-US',
  Hindi: 'hi-IN',
  Bengali: 'bn-BD',
};

export function VoiceAssistantPanel({
  language,
  subject,
  learningPrefs,
  recordActivity,
}: VoiceAssistantPanelProps) {
  const [turns, setTurns] = useState<VoiceTurn[]>([
    {
      id: 'voice-welcome',
      role: 'assistant',
      text: `Voice AI ready in ${language}. Tap the microphone button to speak your ${subject} question, or type below as a fallback.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [speechRate, setSpeechRate] = useState(1.0);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);

  const speechRecSupported = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
  }, []);

  const speechSynthSupported = useMemo(() => {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }, []);

  // Load real browser TTS voices
  useEffect(() => {
    if (!speechSynthSupported) return;
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      setAvailableVoices(voices);
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
      window.speechSynthesis.cancel();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
    };
  }, [speechSynthSupported]);

  const matchingVoices = useMemo(() => {
    const prefix = LANG_CODES[language].split('-')[0].toLowerCase();
    const preferred = availableVoices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
    return preferred.length > 0 ? preferred : availableVoices;
  }, [availableVoices, language]);

  const stopSpeaking = () => {
    if (speechSynthSupported) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  };

  const speakText = (text: string) => {
    if (!speechSynthSupported || !text.trim()) return;
    window.speechSynthesis.cancel();

    const clean = text.replace(/[*_`#]/g, '');
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = LANG_CODES[language];
    utterance.rate = speechRate;

    const chosen =
      availableVoices.find((v) => v.voiceURI === selectedVoiceURI) || matchingVoices[0];
    if (chosen) {
      utterance.voice = chosen;
    }

    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);

    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const startListening = () => {
    setErrorMsg(null);
    stopSpeaking();

    if (!speechRecSupported) {
      setErrorMsg('Browser speech recognition is not available here. You can still type your question below and listen to spoken replies.');
      return;
    }

    try {
      const SpeechRec =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRec();
      recognition.lang = LANG_CODES[language];
      recognition.interimResults = true;
      recognition.continuous = false;

      recognition.onstart = () => {
        setListening(true);
      };

      recognition.onresult = (event: any) => {
        let combined = '';
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i][0].transcript + ' ';
        }
        setTranscript(combined.trim());
      };

      recognition.onerror = (event: any) => {
        setListening(false);
        if (event.error === 'not-allowed') {
          setErrorMsg('Microphone access was denied. Enable microphone permission in your browser settings or type below.');
        } else if (event.error === 'no-speech') {
          setErrorMsg('No speech detected. Tap the microphone and try speaking clearly.');
        } else {
          setErrorMsg(`Voice capture ended (${event.error}). You can edit the text or try again.`);
        }
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setListening(false);
      setErrorMsg('Could not start microphone capture on this device.');
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }
    setListening(false);
  };

  const handleSendVoiceQuery = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = transcript.trim();
    if (!query || loading) return;

    stopListening();
    stopSpeaking();
    setErrorMsg(null);

    const userTurn: VoiceTurn = {
      id: Date.now().toString(),
      role: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextTurns = [...turns, userTurn];
    setTurns(nextTurns);
    setTranscript('');
    setLoading(true);

    try {
      const res = await fetch(getApiUrl('/api/gemini'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: query,
          history: turns.slice(-8).map((t) => ({ role: t.role, text: t.text })),
          language,
          subject,
          depth: learningPrefs.learningStyle === 'detailed' ? 'Detailed' : 'Simple',
          speedMode: 'fast',
          personalization: learningPrefs.enabled
            ? {
                learningStyle: learningPrefs.learningStyle,
                difficultyLevel: learningPrefs.difficultyLevel,
                learningGoals: learningPrefs.learningGoals,
              }
            : undefined,
          systemInstruction:
            'You are NEXORA Voice AI Tutor. Provide clear, conversational spoken-friendly educational answers without excessive markdown symbols.',
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Voice AI request failed.');
      }

      const aiTurn: VoiceTurn = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: data.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setTurns([...nextTurns, aiTurn]);
      recordActivity({
        type: 'ai_tutor_session',
        title: `Voice AI (${subject}): ${query.slice(0, 44)}${query.length > 44 ? '...' : ''}`,
        module: 'AI Tutor',
        xpAmount: 15,
      });

      if (autoSpeak && speechSynthSupported) {
        speakText(data.text);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to connect to Gemini AI right now.');
    } finally {
      setLoading(false);
    }
  };

  const isOrbActive = listening || speaking || loading;

  return (
    <div className="space-y-6">
      {/* Interactive AI Core Orb & Mic Controls */}
      <div className="bg-slate-900/70 border border-white/10 rounded-3xl p-6 sm:p-8 backdrop-blur-xl flex flex-col items-center text-center space-y-6 shadow-xl relative overflow-hidden">
        <div
          className={`relative w-32 h-32 rounded-full flex items-center justify-center transition-all duration-500 ${
            listening
              ? 'bg-gradient-to-tr from-blue-600 to-cyan-500 shadow-[0_0_55px_rgba(37,99,235,0.65)] scale-105'
              : speaking
              ? 'bg-gradient-to-tr from-violet-600 to-blue-500 shadow-[0_0_55px_rgba(124,58,237,0.65)] scale-105'
              : loading
              ? 'bg-gradient-to-tr from-indigo-600 to-blue-600 shadow-[0_0_35px_rgba(79,70,229,0.45)]'
              : 'bg-slate-950 border-2 border-blue-500/35 shadow-[0_0_25px_rgba(37,99,235,0.2)]'
          }`}
        >
          {isOrbActive && (
            <span className="absolute inset-0 rounded-full border-2 border-blue-400/50 animate-ping" />
          )}
          <div className="relative z-10 flex flex-col items-center gap-1 text-white">
            {loading ? (
              <Loader2 className="w-8 h-8 animate-spin" />
            ) : listening ? (
              <Mic className="w-9 h-9" />
            ) : speaking ? (
              <Volume2 className="w-9 h-9" />
            ) : (
              <Sparkles className="w-8 h-8 text-blue-400" />
            )}
          </div>
        </div>

        {/* Dynamic CSS Waveform (only animates while listening/speaking) */}
        <div className="flex items-center justify-center gap-1.5 h-8" aria-hidden="true">
          {[14, 24, 30, 18, 28, 22, 16, 26, 14].map((h, i) => (
            <span
              key={i}
              className={`w-1.5 rounded-full transition-all duration-300 ${
                listening || speaking
                  ? 'bg-gradient-to-t from-blue-500 to-violet-400 animate-pulse'
                  : 'bg-slate-700'
              }`}
              style={{
                height: listening || speaking ? `${h}px` : '6px',
                animationDelay: `${i * 90}ms`,
              }}
            />
          ))}
        </div>

        <div className="space-y-1">
          <p className="text-sm font-bold text-white">
            {listening
              ? `Microphone Active — Listening (${language})...`
              : loading
              ? 'Processing your spoken question with Gemini AI...'
              : speaking
              ? 'Speaking AI Response...'
              : `Voice AI Ready (${language} · ${subject})`}
          </p>
          <p className="text-xs text-slate-400 max-w-md">
            Microphone is only activated when you tap Speak. You can review or edit recognized text before sending.
          </p>
        </div>

        {/* Primary Voice Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          {!listening ? (
            <button
              type="button"
              onClick={startListening}
              disabled={loading}
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white text-sm font-semibold flex items-center gap-2 shadow-lg shadow-blue-600/30 transition disabled:opacity-50"
            >
              <Mic className="w-4 h-4" />
              <span>Tap to Speak</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopListening}
              className="px-6 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold flex items-center gap-2 shadow-lg shadow-rose-600/30 transition"
            >
              <MicOff className="w-4 h-4" />
              <span>Stop Listening</span>
            </button>
          )}

          {speaking && (
            <button
              type="button"
              onClick={stopSpeaking}
              className="px-5 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-white text-xs font-semibold flex items-center gap-2 transition"
            >
              <Square className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
              <span>Interrupt Audio</span>
            </button>
          )}
        </div>
      </div>

      {/* Voice Preferences Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-900/50 border border-white/10 rounded-2xl p-4">
        <div className="space-y-1">
          <label htmlFor="tts-voice-select" className="text-[11px] font-mono uppercase text-slate-400">
            Browser Voice ({language})
          </label>
          <select
            id="tts-voice-select"
            value={selectedVoiceURI}
            onChange={(e) => setSelectedVoiceURI(e.target.value)}
            disabled={!speechSynthSupported || matchingVoices.length === 0}
            className="w-full bg-slate-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
          >
            {matchingVoices.length === 0 ? (
              <option value="">Browser default voice</option>
            ) : (
              matchingVoices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))
            )}
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="tts-rate" className="text-[11px] font-mono uppercase text-slate-400">
            Speech Speed ({speechRate.toFixed(2)}x)
          </label>
          <input
            id="tts-rate"
            type="range"
            min="0.75"
            max="1.4"
            step="0.05"
            value={speechRate}
            onChange={(e) => setSpeechRate(Number(e.target.value))}
            className="w-full accent-blue-500 mt-2"
          />
        </div>

        <div className="flex items-center justify-between bg-slate-950/70 border border-white/10 rounded-xl px-4 py-2.5">
          <div>
            <p className="text-xs font-semibold text-white">Auto-Speak Replies</p>
            <p className="text-[11px] text-slate-400">Read AI answers aloud</p>
          </div>
          <button
            type="button"
            onClick={() => setAutoSpeak(!autoSpeak)}
            aria-label="Toggle auto-speak"
            className={`p-2 rounded-lg transition ${
              autoSpeak ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'
            }`}
          >
            {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Editable Recognized Transcript & Text Fallback */}
      <form
        onSubmit={handleSendVoiceQuery}
        className="bg-slate-900/60 border border-white/10 rounded-2xl p-4 space-y-3"
      >
        <div className="flex items-center justify-between">
          <label htmlFor="voice-transcript-box" className="text-xs font-mono text-slate-300">
            Recognized Speech / Editable Prompt
          </label>
          {transcript && (
            <button
              type="button"
              onClick={() => setTranscript('')}
              className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" /> Clear
            </button>
          )}
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <textarea
            id="voice-transcript-box"
            rows={2}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder={`Tap "Tap to Speak" above or type your ${subject} question here...`}
            className="flex-1 bg-slate-950 border border-white/15 rounded-xl p-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            disabled={loading || !transcript.trim()}
            className="px-5 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-50 shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>Ask Voice AI</span>
          </button>
        </div>
      </form>

      {/* Voice Conversation History */}
      <div className="bg-slate-900/40 border border-white/10 rounded-2xl p-5 space-y-4 max-h-[380px] overflow-y-auto">
        {turns.map((turn) => (
          <div
            key={turn.id}
            className={`p-4 rounded-2xl border ${
              turn.role === 'user'
                ? 'bg-blue-600/15 border-blue-500/30 ml-6'
                : 'bg-slate-950/90 border-white/10 mr-6'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-1.5">
              <span>{turn.role === 'user' ? 'You (Voice/Text)' : 'NEXORA Voice AI'}</span>
              <div className="flex items-center gap-2">
                <span>{turn.timestamp}</span>
                {turn.role === 'assistant' && speechSynthSupported && (
                  <button
                    type="button"
                    onClick={() => speakText(turn.text)}
                    className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/15 text-blue-300 flex items-center gap-1"
                    title="Speak this response"
                  >
                    <Volume2 className="w-3 h-3" /> Play
                  </button>
                )}
              </div>
            </div>
            <p className="text-sm text-slate-100 whitespace-pre-wrap leading-relaxed">{turn.text}</p>
          </div>
        ))}
      </div>

      {/* Privacy Notice */}
      <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/10 text-xs text-slate-400 flex items-start gap-2.5">
        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        <span>
          Voice privacy: Speech-to-text uses your browser&apos;s native Web Speech API and is only active while listening. Only the text prompt you submit is sent to Gemini AI.
        </span>
      </div>
    </div>
  );
}
