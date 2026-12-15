import React from 'react';
import { Shield, Heart, Wifi } from 'lucide-react';
import { ActiveTab } from '../types';

interface FooterProps {
  setActiveTab: (tab: ActiveTab) => void;
  onOpenLegal: (doc: 'about' | 'privacy' | 'terms') => void;
}

export function Footer({ setActiveTab, onOpenLegal }: FooterProps) {
  return (
    <footer className="bg-slate-950 border-t border-white/10 text-slate-400 py-14 px-6">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-10 mb-10">
        <div className="space-y-4 md:col-span-1">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-violet-500 flex items-center justify-center text-white font-bold">
              <Shield className="w-4 h-4" />
            </div>
            <span className="text-lg font-bold text-white tracking-tight">NEXORA</span>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed">
            Think. Learn. Discover. Empowering curious learners with Gemini AI, interactive study tools, and daily planning.
          </p>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => onOpenLegal('about')}
              className="text-slate-300 hover:text-white underline-offset-4 hover:underline transition"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="text-slate-300 hover:text-white underline-offset-4 hover:underline transition"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('terms')}
              className="text-slate-300 hover:text-white underline-offset-4 hover:underline transition"
            >
              Terms of Use
            </button>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Core Modules</h4>
          <ul className="space-y-2 text-sm">
            <li><button type="button" onClick={() => setActiveTab('tutor')} className="hover:text-white transition">NEXORA AI Tutor</button></li>
            <li><button type="button" onClick={() => setActiveTab('study')} className="hover:text-white transition">Study Hub & Notes</button></li>
            <li><button type="button" onClick={() => setActiveTab('universe')} className="hover:text-white transition">Knowledge Universe</button></li>
            <li><button type="button" onClick={() => setActiveTab('lab')} className="hover:text-white transition">Innovation Lab</button></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Everyday Help</h4>
          <ul className="space-y-2 text-sm">
            <li><button type="button" onClick={() => setActiveTab('assistant')} className="hover:text-white transition">Life & Writing Assistant</button></li>
            <li><button type="button" onClick={() => setActiveTab('missions')} className="hover:text-white transition">Mission Center & XP</button></li>
            <li><button type="button" onClick={() => setActiveTab('study')} className="hover:text-white transition">AI Quiz Generator</button></li>
            <li><button type="button" onClick={() => setActiveTab('settings')} className="hover:text-white transition">Profile & Settings</button></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Platform Architecture</h4>
          <div className="p-4 rounded-xl bg-slate-900 border border-white/10 space-y-2.5 text-xs">
            <div className="flex items-center justify-between font-mono">
              <span className="text-slate-400">AI Endpoint</span>
              <span className="text-emerald-400 flex items-center gap-1.5">
                <Wifi className="w-3.5 h-3.5" /> Server Proxy
              </span>
            </div>
            <div className="flex items-center justify-between font-mono">
              <span className="text-slate-400">Data Modes</span>
              <span className="text-blue-400">Local + Supabase RLS</span>
            </div>
            <p className="text-[11px] text-slate-400 pt-2 border-t border-white/5">
              Installable as a PWA. Online connection required for Gemini AI and cloud sync.
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
        <p>&copy; {new Date().getFullYear()} NEXORA Platform. All rights reserved.</p>
        <p className="flex items-center gap-1">
          Crafted with <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" /> for global learners and problem solvers.
        </p>
      </div>
    </footer>
  );
}
