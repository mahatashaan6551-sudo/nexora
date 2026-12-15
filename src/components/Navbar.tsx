import React, { useState } from 'react';
import { ActiveTab } from '../types';
import { Sparkles, Brain, BookOpen, Globe, Code, Zap, Trophy, Menu, X, Shield, User, LogOut } from 'lucide-react';
import { User as SupabaseUser } from '@supabase/supabase-js';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  userXp: number;
  userLevel: number;
  user: SupabaseUser | null;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export function Navbar({ activeTab, setActiveTab, userXp, userLevel, user, onOpenAuth, onLogout }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: ActiveTab; label: string; icon: any }[] = [
    { id: 'home', label: 'Home', icon: Sparkles },
    { id: 'overview', label: 'Dashboard', icon: Trophy },
    { id: 'tutor', label: 'AI Tutor', icon: Brain },
    { id: 'study', label: 'Study Hub', icon: BookOpen },
    { id: 'universe', label: 'Knowledge', icon: Globe },
    { id: 'lab', label: 'Innovation Lab', icon: Code },
    { id: 'assistant', label: 'Life Assistant', icon: Zap },
    { id: 'missions', label: 'Missions', icon: Trophy },
  ];

  return (
    <header className="sticky top-0 z-50 bg-slate-950/85 backdrop-blur-xl border-b border-white/10">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between gap-8">
        
        {/* Zone 1: Brand Wordmark */}
        <button 
          onClick={() => setActiveTab('home')}
          className="flex items-center gap-3 text-left group shrink-0 focus:outline-none"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-500 flex items-center justify-center shadow-lg shadow-blue-500/25 group-hover:scale-105 transition-transform">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="text-xl font-extrabold tracking-tight text-white group-hover:text-blue-400 transition-colors">
              NEXORA
            </span>
            <span className="block text-[10px] tracking-widest text-slate-400 font-mono uppercase">
              Universe of Knowledge
            </span>
          </div>
        </button>

        {/* Zone 2: Navigation Links (Desktop) */}
        <nav className="hidden xl:flex items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-all whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-blue-400' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary Action / Auth & XP Stats */}
        <div className="hidden sm:flex items-center gap-3 shrink-0">
          <PWAInstallButton compact />
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900 border border-white/10 text-xs font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="text-slate-300">Lvl {userLevel}</span>
            <span className="text-slate-500">|</span>
            <span className="text-blue-400 font-bold">{userXp} XP</span>
          </div>

          {user ? (
            <div className="flex items-center gap-3">
              <button
                onClick={() => setActiveTab('settings')}
                className="flex items-center gap-2 px-3.5 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-semibold text-white border border-white/10 transition"
              >
                <User className="w-3.5 h-3.5 text-blue-400" />
                <span className="max-w-[100px] truncate">{user.email?.split('@')[0]}</span>
              </button>
              <button
                onClick={onLogout}
                className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition"
                title="Log out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl hover:from-blue-500 hover:to-indigo-500 shadow-lg shadow-blue-600/30 transition-all whitespace-nowrap shrink-0 flex items-center gap-2"
            >
              <User className="w-3.5 h-3.5" />
              <span>Sign In / Register</span>
            </button>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="xl:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/5"
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="xl:hidden absolute top-20 left-0 w-full bg-slate-950/95 backdrop-blur-2xl border-b border-white/10 px-6 py-6 shadow-2xl space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-white/10">
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-white/10 text-xs font-mono">
              <span className="text-slate-300">Lvl {userLevel}</span>
              <span className="text-blue-400 font-bold">{userXp} XP</span>
            </div>

            {user ? (
              <button
                onClick={onLogout}
                className="text-xs text-red-400 flex items-center gap-1.5 px-3 py-1 rounded-lg bg-red-500/10"
              >
                <LogOut className="w-3.5 h-3.5" /> Logout
              </button>
            ) : (
              <button
                onClick={() => { onOpenAuth(); setMobileMenuOpen(false); }}
                className="text-xs font-semibold text-white bg-blue-600 px-3 py-1.5 rounded-lg"
              >
                Sign In
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl transition-all ${
                    isActive
                      ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-5 h-5 text-blue-400" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
