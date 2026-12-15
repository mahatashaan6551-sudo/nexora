import React, { useEffect, useState } from 'react';
import { FileText, Info, Shield, X } from 'lucide-react';

interface LegalModalProps {
  isOpen: boolean;
  initialDoc: 'about' | 'privacy' | 'terms';
  onClose: () => void;
}

export function LegalModal({ isOpen, initialDoc, onClose }: LegalModalProps) {
  const [activeDoc, setActiveDoc] = useState<'about' | 'privacy' | 'terms'>(initialDoc);

  useEffect(() => {
    setActiveDoc(initialDoc);
  }, [initialDoc]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xl flex items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="NEXORA Information and Policies"
    >
      <div
        className="w-full h-full sm:h-auto sm:max-h-[88vh] sm:max-w-3xl bg-slate-900 border-0 sm:border sm:border-blue-500/30 sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-white/10 bg-slate-950/80 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-violet-600 flex items-center justify-center text-white">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white">NEXORA Platform Documentation</h2>
              <p className="text-xs text-slate-400">About, Privacy Policy & Terms of Use</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-3 pb-2 bg-slate-950/50 border-b border-white/10 flex gap-2 overflow-x-auto">
          {[
            { id: 'about' as const, label: 'About NEXORA', icon: Info },
            { id: 'privacy' as const, label: 'Privacy Policy', icon: Shield },
            { id: 'terms' as const, label: 'Terms of Use', icon: FileText },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeDoc === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveDoc(item.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-sm text-slate-300 leading-relaxed">
          {activeDoc === 'about' && (
            <div className="space-y-4">
              <h3 className="text-xl font-bold text-white">About NEXORA</h3>
              <p>
                NEXORA is an AI-powered educational and productivity workspace combining Gemini AI Tutoring (text, voice, and visual document comprehension), an AI Quiz Generator, a structured Knowledge Universe, an Innovation Lab for coding and robotics, a Life Assistant, and verified XP Missions.
              </p>
              <div className="p-4 rounded-2xl bg-slate-950 border border-white/10 space-y-2 text-xs">
                <p className="font-bold text-blue-400 uppercase font-mono">Key Architecture Principles</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Guest Mode works immediately in your browser with localStorage persistence.</li>
                  <li>Registered Mode optionally synchronizes data to Supabase with Row Level Security (RLS).</li>
                  <li>All Gemini AI requests route through secure server-side endpoints so API credentials remain private.</li>
                  <li>Progressive Web App (PWA) installability with offline notice for previously cached UI views.</li>
                </ul>
              </div>
            </div>
          )}

          {activeDoc === 'privacy' && (
            <div className="space-y-4">
              <h3 className="text-xl font-bold text-white">Privacy Policy</h3>
              <p>
                We minimize data collection and give you clear control over what stays on your device versus what is synced or sent to AI services.
              </p>
              <div className="space-y-3 text-xs sm:text-sm">
                <div>
                  <h4 className="font-bold text-white">1. Local Browser Storage</h4>
                  <p>
                    In Guest Mode (and as a local cache for offline convenience), notes, tasks, habits, goals, XP history, reminders, search history, and UI preferences are stored in your browser&apos;s <code className="text-blue-300">localStorage</code>. You can erase all local data anytime in Settings &gt; Account &amp; Privacy.
                  </p>
                </div>
                <div>
                  <h4 className="font-bold text-white">2. Cloud Sync (When Signed In)</h4>
                  <p>
                    When you sign in to a Supabase-configured deployment, your records are protected by Supabase Row Level Security (RLS) so only your authenticated user ID can read or modify your private data.
                  </p>
                </div>
                <div>
                  <h4 className="font-bold text-white">3. Gemini AI, Voice &amp; Visual Inputs</h4>
                  <p>
                    Questions, non-PII teaching preferences (language, difficulty, learning style), and images/documents you explicitly submit in Visual AI are forwarded securely over HTTPS to Gemini AI solely to generate your response. Your email address and credentials are never sent to AI prompts. Microphone audio is processed by your browser&apos;s Web Speech API and is only active while you tap Speak.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeDoc === 'terms' && (
            <div className="space-y-4">
              <h3 className="text-xl font-bold text-white">Terms of Use</h3>
              <p className="text-xs sm:text-sm">
                By using NEXORA, you agree to use its educational tools responsibly and verify critical information independently.
              </p>
              <div className="space-y-3 text-xs sm:text-sm">
                <div>
                  <h4 className="font-bold text-white">1. Educational Assistance</h4>
                  <p>
                    AI responses, generated quizzes, and visual document explanations are designed to support learning and study practice. While grounded in Gemini models, AI outputs may occasionally contain mistakes and should be double-checked against primary textbooks or instructors.
                  </p>
                </div>
                <div>
                  <h4 className="font-bold text-white">2. Acceptable Use &amp; Uploads</h4>
                  <p>
                    Do not upload confidential financial, medical, or sensitive third-party documents without permission. Uploaded study files must remain within platform size and format limits.
                  </p>
                </div>
                <div>
                  <h4 className="font-bold text-white">3. Service Availability</h4>
                  <p>
                    AI tutoring, visual analysis, quiz generation, and cloud sync require active internet connectivity and configured backend environment keys.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
