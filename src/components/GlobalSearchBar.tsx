import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  NavigationIntent,
  ProgressState,
  SearchFilter,
  SearchHistoryItem,
  SearchResultGroup,
  SearchResultItem,
  UserProfile,
} from '../types';
import {
  buildGlobalSearchIndex,
  SEARCH_FILTERS,
  searchGlobalItems,
} from '../lib/globalSearch';
import {
  clearAllSearchHistory,
  fetchSearchHistory,
  recordSearchHistoryEntry,
  removeSingleSearchHistoryItem,
} from '../lib/searchHistory';
import { AvatarBadge } from './AvatarBadge';
import { PWAInstallButton } from './PWAInstallButton';
import {
  Award,
  Bell,
  BookOpen,
  Brain,
  Camera,
  CheckSquare,
  Clock,
  Cloud,
  Code,
  Compass,
  FileText,
  Globe,
  HardDrive,
  History,
  LayoutDashboard,
  Mic,
  Rocket,
  Search,
  Settings as SettingsIcon,
  Sparkles,
  Trash2,
  Trophy,
  X,
  Zap,
  ArrowRight,
} from 'lucide-react';

interface GlobalSearchBarProps {
  userId: string | null;
  isCloudSynced: boolean;
  progress: ProgressState;
  onNavigate: (intent: NavigationIntent) => void;
  unreadNotificationsCount: number;
  onOpenNotifications: () => void;
  userProfile: UserProfile;
  onOpenProfile: () => void;
}

const SMART_NAV_SHORTCUTS: {
  id: string;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
  intent: NavigationIntent;
}[] = [
  {
    id: 'nav-dashboard',
    label: 'Dashboard',
    subtitle: 'Overview & daily goals',
    icon: LayoutDashboard,
    accent: 'text-blue-400 bg-blue-500/15 border-blue-500/30',
    intent: { tab: 'overview' },
  },
  {
    id: 'nav-tutor',
    label: 'AI Tutor',
    subtitle: 'Gemini study chat',
    icon: Brain,
    accent: 'text-indigo-400 bg-indigo-500/15 border-indigo-500/30',
    intent: { tab: 'tutor' },
  },
  {
    id: 'nav-study',
    label: 'Study Hub',
    subtitle: 'Notes, tasks & quizzes',
    icon: BookOpen,
    accent: 'text-violet-400 bg-violet-500/15 border-violet-500/30',
    intent: { tab: 'study', studySubTab: 'notes' },
  },
  {
    id: 'nav-quiz-gen',
    label: 'Quiz Generator',
    subtitle: 'Custom AI practice tests',
    icon: Sparkles,
    accent: 'text-purple-400 bg-purple-500/15 border-purple-500/30',
    intent: { tab: 'study', studySubTab: 'ai-generator' },
  },
  {
    id: 'nav-universe',
    label: 'Knowledge Universe',
    subtitle: 'Science, Space & History',
    icon: Globe,
    accent: 'text-cyan-400 bg-cyan-500/15 border-cyan-500/30',
    intent: { tab: 'universe' },
  },
  {
    id: 'nav-lab',
    label: 'Innovation Lab',
    subtitle: 'Code, Robotics & AI',
    icon: Code,
    accent: 'text-sky-400 bg-sky-500/15 border-sky-500/30',
    intent: { tab: 'lab', labSubTab: 'code' },
  },
  {
    id: 'nav-assistant',
    label: 'Life Assistant',
    subtitle: 'Planner, habits & goals',
    icon: Zap,
    accent: 'text-teal-400 bg-teal-500/15 border-teal-500/30',
    intent: { tab: 'assistant', assistantSubTab: 'dashboard' },
  },
  {
    id: 'nav-missions',
    label: 'Mission Center',
    subtitle: 'XP, badges & streaks',
    icon: Trophy,
    accent: 'text-amber-400 bg-amber-500/15 border-amber-500/30',
    intent: { tab: 'missions', missionSubTab: 'missions' },
  },
  {
    id: 'nav-voice',
    label: 'Voice AI',
    subtitle: 'Hands-free speech tutor',
    icon: Mic,
    accent: 'text-blue-400 bg-blue-500/15 border-blue-500/30',
    intent: { tab: 'tutor', tutorMode: 'voice' },
  },
  {
    id: 'nav-visual',
    label: 'Visual & Doc AI',
    subtitle: 'Scan diagrams & PDFs',
    icon: Camera,
    accent: 'text-violet-400 bg-violet-500/15 border-violet-500/30',
    intent: { tab: 'tutor', tutorMode: 'visual' },
  },
  {
    id: 'nav-settings',
    label: 'Profile & Settings',
    subtitle: 'Avatar, theme & privacy',
    icon: SettingsIcon,
    accent: 'text-slate-300 bg-slate-500/15 border-slate-500/30',
    intent: { tab: 'settings' },
  },
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function HighlightText({ text, query }: { text: string; query: string }) {
  const terms = query
    .trim()
    .split(/\s+/)
    .filter((t) => t.length > 0);

  if (terms.length === 0) return <>{text}</>;

  const pattern = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi');
  const parts = text.split(pattern);

  return (
    <>
      {parts.map((part, idx) => {
        const isMatch = terms.some((t) => part.toLowerCase() === t.toLowerCase());
        return isMatch ? (
          <mark
            key={idx}
            className="bg-blue-500/30 text-blue-200 rounded px-0.5 font-semibold"
          >
            {part}
          </mark>
        ) : (
          <React.Fragment key={idx}>{part}</React.Fragment>
        );
      })}
    </>
  );
}

function getGroupIcon(group: SearchResultGroup) {
  switch (group) {
    case 'AI Tutor':
      return Brain;
    case 'Study Notes':
      return FileText;
    case 'Quizzes':
      return Award;
    case 'Knowledge Universe':
      return Globe;
    case 'Coding & Tech Lab':
      return Code;
    case 'Projects & Challenges':
      return Rocket;
    case 'Tasks & Goals':
      return CheckSquare;
    case 'Missions & Achievements':
      return Trophy;
    default:
      return Compass;
  }
}

export function GlobalSearchBar({
  userId,
  isCloudSynced,
  progress,
  onNavigate,
  unreadNotificationsCount,
  onOpenNotifications,
  userProfile,
  onOpenProfile,
}: GlobalSearchBarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<SearchFilter>('All');
  const [history, setHistory] = useState<SearchHistoryItem[]>([]);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [showSmartNavModal, setShowSmartNavModal] = useState(false);

  const modalInputRef = useRef<HTMLInputElement>(null);
  const resultRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Load search history on mount or auth change
  useEffect(() => {
    let active = true;
    fetchSearchHistory(userId).then((items) => {
      if (active) setHistory(items);
    });
    return () => {
      active = false;
    };
  }, [userId]);

  // Global keyboard shortcuts: Ctrl+K / Cmd+K, '/' when outside inputs, Escape to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowSmartNavModal(false);
        setIsOpen((prev) => !prev);
        return;
      }

      if (e.key === '/' && !isEditable && !isOpen) {
        e.preventDefault();
        setShowSmartNavModal(false);
        setIsOpen(true);
        return;
      }

      if (e.key === 'Escape') {
        setIsOpen(false);
        setShowSmartNavModal(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Focus input when overlay opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        modalInputRef.current?.focus();
      }, 40);
    }
  }, [isOpen]);

  // Build fresh index from live localStorage & app catalogs whenever search is open
  const searchIndex = useMemo(() => {
    return buildGlobalSearchIndex(progress);
  }, [isOpen, progress]);

  const groupedResults = useMemo(() => {
    return searchGlobalItems(searchIndex, query, activeFilter);
  }, [searchIndex, query, activeFilter]);

  const flatResults = useMemo(() => {
    const ordered: SearchResultItem[] = [];
    (Object.keys(groupedResults) as SearchResultGroup[]).forEach((group) => {
      ordered.push(...groupedResults[group]);
    });
    return ordered;
  }, [groupedResults]);

  const isSearching = query.trim().length > 0 || activeFilter !== 'All';

  useEffect(() => {
    setHighlightedIndex(0);
  }, [query, activeFilter, isOpen]);

  useEffect(() => {
    const el = resultRefs.current[highlightedIndex];
    if (el) {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [highlightedIndex]);

  const handleSelectResult = async (item: SearchResultItem) => {
    if (query.trim()) {
      const updated = await recordSearchHistoryEntry(userId, query, activeFilter, history);
      setHistory(updated);
    }
    setIsOpen(false);
    setShowSmartNavModal(false);
    onNavigate(item.intent);
  };

  const handleShortcutNavigate = (intent: NavigationIntent) => {
    setIsOpen(false);
    setShowSmartNavModal(false);
    onNavigate(intent);
  };

  const handleHistorySelect = (entry: SearchHistoryItem) => {
    setQuery(entry.query);
    setActiveFilter(entry.filter || 'All');
    modalInputRef.current?.focus();
  };

  const handleRemoveHistoryItem = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = await removeSingleSearchHistoryItem(userId, id, history);
    setHistory(updated);
  };

  const handleClearHistory = async () => {
    const updated = await clearAllSearchHistory(userId);
    setHistory(updated);
  };

  const handleModalInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isSearching || flatResults.length === 0) {
      if (e.key === 'Enter' && query.trim()) {
        recordSearchHistoryEntry(userId, query, activeFilter, history).then(setHistory);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % flatResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev - 1 + flatResults.length) % flatResults.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const selected = flatResults[highlightedIndex];
      if (selected) {
        handleSelectResult(selected);
      }
    }
  };

  return (
    <>
      {/* Sticky Dashboard Header Bar */}
      <header className="sticky top-0 z-30 bg-slate-950/85 backdrop-blur-2xl border-b border-white/10 px-4 sm:px-6 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          {/* Prominent Global Search Trigger Input */}
          <div className="relative flex-1 max-w-2xl flex items-center">
            <Search className="w-4 h-4 text-blue-400 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={query}
              onFocus={() => setIsOpen(true)}
              onClick={() => setIsOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                if (!isOpen) setIsOpen(true);
              }}
              placeholder="Search AI Tutor, notes, quizzes, topics, projects, tasks..."
              aria-label="Global search across NEXORA"
              className="w-full min-h-[42px] bg-slate-900/90 hover:bg-slate-900 border border-white/15 focus:border-blue-500/70 rounded-xl pl-10 pr-24 py-2 text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition shadow-inner"
            />
            <div className="absolute right-2.5 flex items-center gap-1.5">
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-400 hover:text-white transition"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-slate-950 border border-white/15 text-[10px] font-mono text-slate-400">
                Ctrl K
              </kbd>
            </div>
          </div>

          {/* Header Right Controls: PWA Install, Notification Bell, Smart Nav, Profile Avatar */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact />

            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label={`Notifications${unreadNotificationsCount > 0 ? ` (${unreadNotificationsCount} unread)` : ''}`}
              className="relative min-h-[42px] min-w-[42px] px-2.5 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-white/15 text-slate-200 hover:text-white flex items-center justify-center transition"
            >
              <Bell className="w-4 h-4 text-blue-400" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-gradient-to-r from-blue-600 to-violet-600 text-[10px] font-bold text-white flex items-center justify-center shadow tabular-nums">
                  {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                setShowSmartNavModal((prev) => !prev);
              }}
              className="min-h-[42px] px-3 sm:px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600/20 to-violet-600/20 hover:from-blue-600/35 hover:to-violet-600/35 border border-blue-500/30 text-xs font-semibold text-white flex items-center gap-2 transition shadow-lg shadow-blue-600/10 shrink-0"
              aria-label="Open Smart Navigation"
            >
              <Compass className="w-4 h-4 text-blue-400" />
              <span className="hidden md:inline">Smart Nav</span>
            </button>

            <button
              type="button"
              onClick={onOpenProfile}
              aria-label="Open user profile and settings"
              title={`${userProfile.displayName} — Profile & Settings`}
              className="rounded-xl hover:opacity-90 transition focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            >
              <AvatarBadge profile={userProfile} size="sm" />
            </button>
          </div>
        </div>
      </header>

      {/* Dedicated Smart Navigation Quick Panel Modal */}
      {showSmartNavModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xl flex items-start sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowSmartNavModal(false)}
        >
          <div
            className="w-full h-full sm:h-auto sm:max-w-3xl bg-slate-900/95 border-0 sm:border sm:border-blue-500/30 sm:rounded-3xl p-5 sm:p-7 space-y-6 shadow-2xl shadow-blue-900/30 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-violet-600 flex items-center justify-center text-white shadow-lg">
                  <Compass className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">Smart Navigation</h2>
                  <p className="text-xs text-slate-400">
                    Jump directly to any NEXORA workspace or learning tool.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSmartNavModal(false)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 transition"
                aria-label="Close Smart Navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {SMART_NAV_SHORTCUTS.map((nav) => {
                const Icon = nav.icon;
                return (
                  <button
                    key={nav.id}
                    type="button"
                    onClick={() => handleShortcutNavigate(nav.intent)}
                    className="group p-4 rounded-2xl bg-slate-950/90 border border-white/10 hover:border-blue-500/50 text-left transition flex items-start gap-3.5 shadow-lg"
                  >
                    <div
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${nav.accent}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-white group-hover:text-blue-300 transition-colors">
                        {nav.label}
                      </p>
                      <p className="text-xs text-slate-400 truncate mt-0.5">{nav.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
              <span>Tip: Press Ctrl+K or / anywhere to search all content.</span>
              <button
                type="button"
                onClick={() => {
                  setShowSmartNavModal(false);
                  setIsOpen(true);
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold flex items-center gap-1.5 transition"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Open Global Search</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Search Command Overlay (Responsive for Desktop & Android Mobile) */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xl flex items-start justify-center p-0 sm:pt-12 sm:px-4"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="w-full h-full sm:h-auto sm:max-h-[85vh] sm:max-w-3xl bg-slate-900/95 border-0 sm:border sm:border-blue-500/35 sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl shadow-blue-950/60"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Search Input Header */}
            <div className="p-4 sm:p-5 border-b border-white/10 space-y-3 bg-slate-950/70">
              <div className="flex items-center gap-2.5">
                <div className="relative flex-1 flex items-center">
                  <Search className="w-4 h-4 sm:w-5 sm:h-5 text-blue-400 absolute left-3.5 pointer-events-none" />
                  <input
                    ref={modalInputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={handleModalInputKeyDown}
                    placeholder="Search topics, notes, quizzes, projects, tasks, missions..."
                    aria-label="Search all NEXORA content"
                    className="w-full min-h-[46px] bg-slate-900 border border-white/15 focus:border-blue-500 rounded-2xl pl-10 sm:pl-11 pr-10 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        modalInputRef.current?.focus();
                      }}
                      aria-label="Clear search query"
                      className="absolute right-3 p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-400 hover:text-white transition"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="min-h-[46px] px-3.5 rounded-2xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-300 hover:text-white transition shrink-0"
                >
                  Close
                </button>
              </div>

              {/* Filter Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {SEARCH_FILTERS.map((filter) => {
                  const isActive = activeFilter === filter;
                  return (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setActiveFilter(filter)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition shrink-0 ${
                        isActive
                          ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-md shadow-blue-600/25'
                          : 'bg-slate-900 border border-white/10 text-slate-300 hover:text-white hover:border-white/25'
                      }`}
                    >
                      {filter}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Body: Smart Results OR Smart Navigation + Search History */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-6">
              {isSearching ? (
                flatResults.length > 0 ? (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                      <span>
                        Found <span className="text-white font-semibold">{flatResults.length}</span>{' '}
                        matching results
                      </span>
                      <span className="hidden sm:inline">Use ↑↓ and Enter to open</span>
                    </div>

                    {(Object.keys(groupedResults) as SearchResultGroup[]).map((group) => {
                      const groupItems = groupedResults[group];
                      if (groupItems.length === 0) return null;
                      const GroupIcon = getGroupIcon(group);

                      return (
                        <div key={group} className="space-y-2">
                          <div className="flex items-center justify-between px-1">
                            <h3 className="text-xs font-mono uppercase tracking-wider text-blue-400 flex items-center gap-2">
                              <GroupIcon className="w-3.5 h-3.5" />
                              <span>{group}</span>
                            </h3>
                            <span className="text-[11px] font-mono text-slate-500">
                              {groupItems.length}
                            </span>
                          </div>

                          <div className="space-y-2">
                            {groupItems.map((item) => {
                              const flatIdx = flatResults.findIndex((f) => f.id === item.id);
                              const isHighlighted = flatIdx === highlightedIndex;

                              return (
                                <button
                                  key={item.id}
                                  ref={(el) => {
                                    if (flatIdx >= 0) resultRefs.current[flatIdx] = el;
                                  }}
                                  type="button"
                                  onMouseEnter={() => {
                                    if (flatIdx >= 0) setHighlightedIndex(flatIdx);
                                  }}
                                  onClick={() => handleSelectResult(item)}
                                  className={`w-full text-left p-3.5 sm:p-4 rounded-2xl border transition flex items-start justify-between gap-3 ${
                                    isHighlighted
                                      ? 'bg-blue-600/20 border-blue-500/50 shadow-lg shadow-blue-900/20'
                                      : 'bg-slate-950/80 border-white/10 hover:border-blue-500/35'
                                  }`}
                                >
                                  <div className="min-w-0 space-y-1 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <h4 className="text-sm font-bold text-white">
                                        <HighlightText text={item.title} query={query} />
                                      </h4>
                                      {item.badge && (
                                        <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[10px] font-mono text-violet-300">
                                          {item.badge}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                                      <HighlightText text={item.description} query={query} />
                                    </p>
                                  </div>
                                  <ArrowRight
                                    className={`w-4 h-4 shrink-0 mt-1 transition ${
                                      isHighlighted
                                        ? 'text-blue-400 translate-x-0.5'
                                        : 'text-slate-500'
                                    }`}
                                  />
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  /* No results found */
                  <div className="py-12 px-4 text-center rounded-2xl bg-slate-950/70 border border-white/10 space-y-4">
                    <Search className="w-10 h-10 text-slate-500 mx-auto" />
                    <div className="space-y-1">
                      <p className="text-base font-bold text-white">
                        No results found for "{query.trim() || activeFilter}"
                      </p>
                      <p className="text-xs text-slate-400 max-w-md mx-auto">
                        Try another keyword, switch to the "All" filter, or ask NEXORA AI Tutor directly about this topic.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                      {activeFilter !== 'All' && (
                        <button
                          type="button"
                          onClick={() => setActiveFilter('All')}
                          className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-white transition"
                        >
                          Show All Categories
                        </button>
                      )}
                      {query.trim() && (
                        <button
                          type="button"
                          onClick={async () => {
                            const updated = await recordSearchHistoryEntry(
                              userId,
                              query,
                              activeFilter,
                              history
                            );
                            setHistory(updated);
                            setIsOpen(false);
                            onNavigate({ tab: 'tutor', tutorPrompt: query.trim() });
                          }}
                          className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-xs font-semibold text-white flex items-center gap-1.5 transition shadow-lg shadow-blue-600/25"
                        >
                          <Brain className="w-3.5 h-3.5" />
                          <span>Ask AI Tutor about "{query.trim().slice(0, 28)}"</span>
                        </button>
                      )}
                    </div>
                  </div>
                )
              ) : (
                /* Empty Query View: Recent Search History + Smart Navigation Shortcuts */
                <div className="space-y-6">
                  {/* Search History */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <History className="w-4 h-4 text-blue-400" />
                        <h3 className="text-xs font-mono uppercase tracking-wider text-slate-300">
                          Recent Searches
                        </h3>
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-500">
                          {isCloudSynced ? (
                            <>
                              <Cloud className="w-3 h-3 text-emerald-400" />
                              <span>Cloud</span>
                            </>
                          ) : (
                            <>
                              <HardDrive className="w-3 h-3 text-blue-400" />
                              <span>Local</span>
                            </>
                          )}
                        </span>
                      </div>

                      {history.length > 0 && (
                        <button
                          type="button"
                          onClick={handleClearHistory}
                          className="text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1 font-medium transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Clear History</span>
                        </button>
                      )}
                    </div>

                    {history.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {history.map((entry) => (
                          <div
                            key={entry.id}
                            onClick={() => handleHistorySelect(entry)}
                            className="group flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950 border border-white/10 hover:border-blue-500/40 text-xs text-slate-200 cursor-pointer transition"
                          >
                            <Clock className="w-3.5 h-3.5 text-slate-500 group-hover:text-blue-400" />
                            <span>{entry.query}</span>
                            {entry.filter !== 'All' && (
                              <span className="text-[10px] font-mono text-violet-400">
                                ({entry.filter})
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={(e) => handleRemoveHistoryItem(entry.id, e)}
                              aria-label={`Remove ${entry.query} from history`}
                              className="p-0.5 rounded text-slate-500 hover:text-rose-400 transition"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 bg-slate-950/60 border border-white/5 rounded-xl px-4 py-3">
                        No recent searches yet. Type above to search across notes, quizzes, topics, projects, and tasks.
                      </p>
                    )}
                  </div>

                  {/* Smart Navigation Grid */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Compass className="w-4 h-4 text-violet-400" />
                      <h3 className="text-xs font-mono uppercase tracking-wider text-slate-300">
                        Smart Navigation Shortcuts
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {SMART_NAV_SHORTCUTS.map((nav) => {
                        const Icon = nav.icon;
                        return (
                          <button
                            key={nav.id}
                            type="button"
                            onClick={() => handleShortcutNavigate(nav.intent)}
                            className="group p-3.5 rounded-2xl bg-slate-950/80 border border-white/10 hover:border-blue-500/45 text-left transition flex items-center gap-3"
                          >
                            <div
                              className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${nav.accent}`}
                            >
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white group-hover:text-blue-300 transition-colors">
                                {nav.label}
                              </p>
                              <p className="text-[11px] text-slate-400 truncate">
                                {nav.subtitle}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
