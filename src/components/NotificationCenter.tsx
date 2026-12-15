import React, { useState } from 'react';
import {
  ActiveTab,
  AppNotification,
  NavigationIntent,
  NotificationCategory,
  SmartReminder,
} from '../types';
import { NOTIFICATION_CATEGORY_LABELS } from '../lib/notifications';
import {
  AlarmClock,
  Award,
  Bell,
  BookOpen,
  Check,
  CheckCheck,
  Clock,
  Edit3,
  Flame,
  Info,
  Plus,
  Repeat,
  Target,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';

interface NotificationCenterProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: AppNotification[];
  reminders: SmartReminder[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onDeleteNotification: (id: string) => void;
  onClearAllNotifications: () => void;
  onNavigate: (intent: NavigationIntent) => void;
  onSaveReminder: (reminder: SmartReminder) => void;
  onDeleteReminder: (id: string) => void;
  onToggleReminder: (id: string) => void;
  onOpenNotificationPrefs: () => void;
}

function getCategoryIcon(category: NotificationCategory) {
  switch (category) {
    case 'achievement':
      return Trophy;
    case 'quiz':
      return Award;
    case 'habit':
      return Flame;
    case 'goal':
      return Target;
    case 'daily_mission':
    case 'weekly_challenge':
      return Trophy;
    case 'reminder':
      return AlarmClock;
    default:
      return BookOpen;
  }
}

export function NotificationCenter({
  isOpen,
  onClose,
  notifications,
  reminders,
  onMarkRead,
  onMarkAllRead,
  onDeleteNotification,
  onClearAllNotifications,
  onNavigate,
  onSaveReminder,
  onDeleteReminder,
  onToggleReminder,
  onOpenNotificationPrefs,
}: NotificationCenterProps) {
  const [panelTab, setPanelTab] = useState<'inbox' | 'reminders'>('inbox');
  const [filterMode, setFilterMode] = useState<'all' | 'unread' | 'read'>('all');

  // Reminder form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [remTitle, setRemTitle] = useState('');
  const [remDesc, setRemDesc] = useState('');
  const [remDatetime, setRemDatetime] = useState(() => {
    const d = new Date(Date.now() + 30 * 60 * 1000);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
  });
  const [remRepeat, setRemRepeat] = useState<SmartReminder['repeat']>('once');
  const [remModule, setRemModule] = useState<ActiveTab>('study');

  if (!isOpen) return null;

  const unreadCount = notifications.filter((n) => !n.read).length;

  const filteredNotifications = notifications.filter((n) => {
    if (filterMode === 'unread') return !n.read;
    if (filterMode === 'read') return n.read;
    return true;
  });

  const resetReminderForm = () => {
    setEditingId(null);
    setRemTitle('');
    setRemDesc('');
    setRemRepeat('once');
    setRemModule('study');
  };

  const handleSubmitReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remTitle.trim() || !remDatetime) return;

    onSaveReminder({
      id: editingId || `rem-${Date.now()}`,
      title: remTitle.trim(),
      description: remDesc.trim(),
      datetime: remDatetime,
      repeat: remRepeat,
      enabled: true,
      linkedModule: remModule,
    });
    resetReminderForm();
  };

  const handleStartEdit = (rem: SmartReminder) => {
    setEditingId(rem.id);
    setRemTitle(rem.title);
    setRemDesc(rem.description);
    setRemDatetime(rem.datetime);
    setRemRepeat(rem.repeat);
    setRemModule(rem.linkedModule || 'study');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xl flex items-start sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full h-full sm:h-auto sm:max-h-[88vh] sm:max-w-2xl bg-slate-900/95 border-0 sm:border sm:border-blue-500/30 sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl shadow-blue-950/60"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Notifications and Smart Reminders"
      >
        {/* Header */}
        <div className="p-5 border-b border-white/10 flex items-center justify-between gap-4 bg-slate-950/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-violet-600 flex items-center justify-center text-white shadow-lg">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white">Notification Center</h2>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-blue-600 text-[11px] font-mono font-bold text-white tabular-nums">
                    {unreadCount} Unread
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Alerts, study deadlines, achievements, and smart reminders
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenNotificationPrefs();
              }}
              className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-slate-300 transition"
            >
              Preferences
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 transition"
              aria-label="Close Notification Center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="px-5 pt-4 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-1 bg-slate-950 border border-white/10 rounded-xl p-1">
            <button
              type="button"
              onClick={() => setPanelTab('inbox')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
                panelTab === 'inbox'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Notifications ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setPanelTab('reminders')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
                panelTab === 'reminders'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Smart Reminders ({reminders.length})
            </button>
          </div>

          {panelTab === 'inbox' && notifications.length > 0 && (
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Mark all read</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClearAllNotifications}
                className="text-xs text-rose-400 hover:text-rose-300 font-semibold flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear all</span>
              </button>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {panelTab === 'inbox' ? (
            <>
              <div className="flex items-center gap-1.5">
                {(['all', 'unread', 'read'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setFilterMode(m)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium capitalize transition ${
                      filterMode === m
                        ? 'bg-white/15 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              {filteredNotifications.length > 0 ? (
                <div className="space-y-3">
                  {filteredNotifications.map((notif) => {
                    const Icon = getCategoryIcon(notif.category);
                    return (
                      <div
                        key={notif.id}
                        className={`p-4 rounded-2xl border transition flex items-start justify-between gap-3 ${
                          notif.read
                            ? 'bg-slate-950/60 border-white/5 opacity-80'
                            : 'bg-blue-950/20 border-blue-500/35 shadow-lg'
                        }`}
                      >
                        <div
                          className="flex items-start gap-3 flex-1 min-w-0 cursor-pointer"
                          onClick={() => {
                            if (!notif.read) onMarkRead(notif.id);
                            if (notif.actionIntent) {
                              onClose();
                              onNavigate(notif.actionIntent);
                            }
                          }}
                        >
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                              notif.read
                                ? 'bg-slate-900 border-white/10 text-slate-400'
                                : 'bg-blue-600/20 border-blue-500/30 text-blue-400'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                              <span className="text-blue-400">
                                {NOTIFICATION_CATEGORY_LABELS[notif.category]}
                              </span>
                              <span className="text-slate-500">&middot;</span>
                              <span className="text-slate-400">
                                {new Date(notif.createdAt).toLocaleString()}
                              </span>
                              {!notif.read && (
                                <span className="w-2 h-2 rounded-full bg-blue-400" />
                              )}
                            </div>
                            <h4 className="text-sm font-bold text-white">{notif.title}</h4>
                            <p className="text-xs text-slate-300 leading-relaxed">
                              {notif.message}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {!notif.read && (
                            <button
                              type="button"
                              onClick={() => onMarkRead(notif.id)}
                              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-emerald-400 transition"
                              title="Mark as read"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteNotification(notif.id)}
                            className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition"
                            title="Delete notification"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-12 text-center rounded-2xl bg-slate-950/60 border border-white/5 space-y-2">
                  <Bell className="w-10 h-10 text-slate-600 mx-auto" />
                  <p className="text-sm font-medium text-slate-300">
                    No {filterMode === 'all' ? '' : filterMode + ' '}notifications right now.
                  </p>
                  <p className="text-xs text-slate-500">
                    Complete quizzes, unlock achievements, or schedule a reminder to receive alerts here.
                  </p>
                </div>
              )}
            </>
          ) : (
            /* SMART REMINDERS TAB */
            <div className="space-y-6">
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-blue-500/20 text-xs text-slate-300 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <span>
                  Scheduled reminders trigger automatically while NEXORA is open in your browser. Background push when the browser is closed is not active.
                </span>
              </div>

              <form
                onSubmit={handleSubmitReminder}
                className="p-5 rounded-2xl bg-slate-950/80 border border-white/10 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white">
                    {editingId ? 'Edit Smart Reminder' : 'Create Smart Reminder'}
                  </h3>
                  {editingId && (
                    <button
                      type="button"
                      onClick={resetReminderForm}
                      className="text-xs text-slate-400 hover:text-white"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={remTitle}
                    onChange={(e) => setRemTitle(e.target.value)}
                    placeholder="Reminder title (e.g. Physics revision)"
                    className="bg-slate-900 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500"
                  />
                  <input
                    type="datetime-local"
                    required
                    value={remDatetime}
                    onChange={(e) => setRemDatetime(e.target.value)}
                    className="bg-slate-900 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500"
                  />
                </div>

                <input
                  type="text"
                  value={remDesc}
                  onChange={(e) => setRemDesc(e.target.value)}
                  placeholder="Optional description or study focus..."
                  className="w-full bg-slate-900 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={remRepeat}
                    onChange={(e) => setRemRepeat(e.target.value as SmartReminder['repeat'])}
                    className="bg-slate-900 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500"
                  >
                    <option value="once">One-time</option>
                    <option value="daily">Repeat Daily</option>
                    <option value="weekly">Repeat Weekly</option>
                  </select>

                  <select
                    value={remModule}
                    onChange={(e) => setRemModule(e.target.value as ActiveTab)}
                    className="bg-slate-900 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500"
                  >
                    <option value="study">Open Study Hub</option>
                    <option value="tutor">Open AI Tutor</option>
                    <option value="assistant">Open Life Assistant</option>
                    <option value="missions">Open Mission Center</option>
                    <option value="universe">Open Knowledge Universe</option>
                    <option value="lab">Open Innovation Lab</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-semibold transition shadow-lg shadow-violet-600/25 flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>{editingId ? 'Save Changes' : 'Schedule Reminder'}</span>
                </button>
              </form>

              {/* Existing Reminders */}
              <div className="space-y-3">
                {reminders.length > 0 ? (
                  reminders.map((rem) => (
                    <div
                      key={rem.id}
                      className={`p-4 rounded-2xl border flex items-start justify-between gap-3 transition ${
                        rem.enabled
                          ? 'bg-slate-950 border-white/10'
                          : 'bg-slate-950/40 border-white/5 opacity-60'
                      }`}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                          <span className="text-violet-400 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(rem.datetime).toLocaleString()}
                          </span>
                          <span className="text-slate-500">&middot;</span>
                          <span className="text-slate-300 capitalize flex items-center gap-1">
                            <Repeat className="w-3 h-3" /> {rem.repeat}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-white">{rem.title}</h4>
                        {rem.description && (
                          <p className="text-xs text-slate-400">{rem.description}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onToggleReminder(rem.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold transition ${
                            rem.enabled
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {rem.enabled ? 'On' : 'Off'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartEdit(rem)}
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300"
                          title="Edit reminder"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteReminder(rem.id)}
                          className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400"
                          title="Delete reminder"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 text-center py-8">
                    No reminders scheduled yet. Create one above to stay on track.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
