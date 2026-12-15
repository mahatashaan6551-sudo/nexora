import React from 'react';
import { ActiveTab } from '../types';
import { LayoutDashboard, Brain, BookOpen, Globe, Code, Zap, Trophy, Settings as SettingsIcon, Shield, ChevronLeft, ChevronRight, Home, LogOut, User as UserIcon } from 'lucide-react';
import { User } from '@supabase/supabase-js';

interface DashboardSidebarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  userXp: number;
  userLevel: number;
  user: User | null;
  onLogout: () => void;
  onOpenAuth: () => void;
}

export function DashboardSidebar({
  activeTab,
  setActiveTab,
  sidebarOpen,
  setSidebarOpen,
  userXp,
  userLevel,
  user,
  onLogout,
  onOpenAuth
}: DashboardSidebarProps) {
  const navItems = [
    { id: 'overview' as ActiveTab, label: 'Overview', icon: LayoutDashboard },
    { id: 'tutor' as ActiveTab, label: 'AI Tutor', icon: Brain },
    { id: 'study' as ActiveTab, label: 'Study Hub', icon: BookOpen },
    { id: 'universe' as ActiveTab, label: 'Knowledge', icon: Globe },
    { id: 'lab' as ActiveTab, label: 'Innovation Lab', icon: Code },
    { id: 'assistant' as ActiveTab, label: 'Life Assistant', icon: Zap },
    { id: 'missions' as ActiveTab, label: 'Mission Center', icon: Trophy },
    { id: 'settings' as ActiveTab, label: 'Settings', icon: SettingsIcon },
  ];

  return (
    <aside className={`fixed inset-y-0 left-0 z-40 bg-slate-950/95 backdrop-blur-2xl border-r border-white/10 transition-all duration-300 flex flex-col ${
      sidebarOpen ? 'w-64' : 'w-20'
    }`}>
      
      {/* Sidebar Header */}
      <div className={`h-20 flex items-center border-b border-white/10 ${sidebarOpen ? 'justify-between px-6' : 'justify-center gap-1 px-2'}`}>
        <button 
          onClick={() => setActiveTab('home')}
          className="flex items-center gap-3 group text-left overflow-hidden focus:outline-none"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-500 flex items-center justify-center text-white shrink-0 shadow-lg shadow-blue-500/25">
            <Shield className="w-5 h-5" />
          </div>
          {sidebarOpen && (
            <div className="truncate">
              <span className="text-lg font-extrabold tracking-tight text-white group-hover:text-blue-400 transition-colors">
                NEXORA
              </span>
              <span className="block text-[10px] tracking-widest text-slate-400 font-mono uppercase">
                Dashboard
              </span>
            </div>
          )}
        </button>

        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition flex shrink-0"
          aria-label="Toggle sidebar"
        >
          {sidebarOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation List */}
      <div className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
        <button
          onClick={() => setActiveTab('home')}
          className={`w-full flex items-center gap-3.5 px-3.5 py-3 rounded-xl text-xs font-semibold transition ${
            activeTab === 'home'
              ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
          title="Home Landing"
        >
          <Home className="w-5 h-5 shrink-0" />
          {sidebarOpen && <span className="truncate">Home Landing</span>}
        </button>

        <div className="pt-2 pb-1">
          {sidebarOpen && <p className="px-3 text-[10px] font-mono uppercase tracking-wider text-slate-500">Modules</p>}
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3.5 px-3.5 py-3 rounded-xl text-xs font-semibold transition ${
                isActive
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30 shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
              title={item.label}
            >
              <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-blue-400' : 'text-slate-400'}`} />
              {sidebarOpen && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </div>

      {/* Footer Scholar Card & Auth in Sidebar */}
      <div className="p-4 m-4 rounded-2xl bg-slate-900/80 border border-white/10 space-y-3">
        {sidebarOpen && (
          <>
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400">Scholar Level</span>
              <span className="text-blue-400 font-bold">Lvl {userLevel}</span>
            </div>
            <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
              <div className="bg-gradient-to-r from-blue-500 to-indigo-500 h-full" style={{ width: `${(userXp % 200) / 2}%` }}></div>
            </div>
            <p className="text-[10px] text-slate-500 text-right">{userXp} XP Total</p>
          </>
        )}

        {user ? (
          <button
            onClick={onLogout}
            className="w-full py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition"
            title="Log Out"
          >
            <LogOut className="w-4 h-4" />
            {sidebarOpen && <span>Log Out</span>}
          </button>
        ) : (
          <button
            onClick={onOpenAuth}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition shadow-md shadow-blue-600/20"
            title="Sign In"
          >
            <UserIcon className="w-4 h-4" />
            {sidebarOpen && <span>Sign In</span>}
          </button>
        )}
      </div>

    </aside>
  );
}
