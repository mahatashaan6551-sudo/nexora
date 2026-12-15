import {
  ActiveTab,
  AppNotification,
  NotificationCategory,
  NotificationPreferences,
  SmartReminder,
} from '../types';
import { isSupabaseConfigured, supabase } from './supabase';

const NOTIF_STORAGE_KEY = 'nexora_notifications_v1';
const REMINDER_STORAGE_KEY = 'nexora_reminders_v1';
const NOTIF_PREFS_KEY = 'nexora_notif_prefs_v1';

export const NOTIFICATION_CATEGORY_LABELS: Record<NotificationCategory, string> = {
  study: 'Study Reminders',
  deadline: 'Task Deadlines',
  daily_mission: 'Daily Missions',
  weekly_challenge: 'Weekly Challenges',
  habit: 'Habit Reminders',
  quiz: 'Quiz Results',
  achievement: 'Achievement Unlocks',
  goal: 'Goal Progress',
  reminder: 'Custom Reminders',
};

export function getDefaultNotificationPreferences(): NotificationPreferences {
  return {
    enabled: true,
    browserNotificationsEnabled: false,
    soundEnabled: true,
    quietHoursEnabled: false,
    quietStart: '22:00',
    quietEnd: '07:00',
    dailySummaryEnabled: true,
    categories: {
      study: true,
      deadline: true,
      daily_mission: true,
      weekly_challenge: true,
      habit: true,
      quiz: true,
      achievement: true,
      goal: true,
      reminder: true,
    },
  };
}

export function loadNotifications(): AppNotification[] {
  try {
    const raw = localStorage.getItem(NOTIF_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveNotifications(items: AppNotification[]): void {
  try {
    localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(items.slice(0, 100)));
  } catch (err) {
    console.warn('Could not save notifications locally:', err);
  }
}

export function loadReminders(): SmartReminder[] {
  try {
    const raw = localStorage.getItem(REMINDER_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveReminders(items: SmartReminder[]): void {
  try {
    localStorage.setItem(REMINDER_STORAGE_KEY, JSON.stringify(items));
  } catch (err) {
    console.warn('Could not save reminders locally:', err);
  }
}

export function loadNotificationPreferences(): NotificationPreferences {
  const defaults = getDefaultNotificationPreferences();
  try {
    const raw = localStorage.getItem(NOTIF_PREFS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<NotificationPreferences>;
    return {
      ...defaults,
      ...parsed,
      categories: {
        ...defaults.categories,
        ...(parsed.categories || {}),
      },
    };
  } catch {
    return defaults;
  }
}

export function saveNotificationPreferences(prefs: NotificationPreferences): void {
  try {
    localStorage.setItem(NOTIF_PREFS_KEY, JSON.stringify(prefs));
  } catch (err) {
    console.warn('Could not save notification preferences:', err);
  }
}

export function isWithinQuietHours(prefs: NotificationPreferences, now = new Date()): boolean {
  if (!prefs.quietHoursEnabled) return false;
  const [sh, sm] = prefs.quietStart.split(':').map(Number);
  const [eh, em] = prefs.quietEnd.split(':').map(Number);
  if ([sh, sm, eh, em].some((n) => isNaN(n))) return false;

  const currentMins = now.getHours() * 60 + now.getMinutes();
  const startMins = sh * 60 + sm;
  const endMins = eh * 60 + em;

  if (startMins <= endMins) {
    return currentMins >= startMins && currentMins < endMins;
  }
  // Spans midnight (e.g. 22:00 -> 07:00)
  return currentMins >= startMins || currentMins < endMins;
}

export function playReminderChime(): void {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14); // A5
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // Ignore autoplay / audio blocks cleanly
  }
}

export function triggerBrowserNotification(title: string, body: string): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    try {
      new Notification(title, {
        body,
        icon: '/pwa-192x192.png',
      });
    } catch {
      // Some mobile browsers require ServiceWorkerRegistration.showNotification
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.ready
          .then((reg) => {
            reg.showNotification(title, { body, icon: '/pwa-192x192.png' });
          })
          .catch(() => {});
      }
    }
  }
}

export function computeNextReminderDatetime(datetimeStr: string, repeat: SmartReminder['repeat']): string {
  const dt = new Date(datetimeStr);
  if (isNaN(dt.getTime())) return datetimeStr;
  if (repeat === 'daily') {
    dt.setDate(dt.getDate() + 1);
  } else if (repeat === 'weekly') {
    dt.setDate(dt.getDate() + 7);
  }
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  const hh = String(dt.getHours()).padStart(2, '0');
  const min = String(dt.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

export function getModuleForNotificationCategory(category: NotificationCategory): ActiveTab {
  switch (category) {
    case 'study':
    case 'deadline':
      return 'study';
    case 'quiz':
      return 'study';
    case 'daily_mission':
    case 'weekly_challenge':
    case 'achievement':
      return 'missions';
    case 'habit':
    case 'goal':
    case 'reminder':
      return 'assistant';
    default:
      return 'overview';
  }
}

export async function syncNotificationsToSupabase(
  userId: string | null,
  notifications: AppNotification[]
): Promise<void> {
  if (!userId || !isSupabaseConfigured || !supabase) return;
  try {
    const rows = notifications.slice(0, 50).map((n) => ({
      id: n.id,
      user_id: userId,
      title: n.title,
      message: n.message,
      category: n.category,
      read: n.read,
      dedup_key: n.dedupKey || null,
      action_intent: n.actionIntent || null,
      created_at: n.createdAt,
    }));
    if (rows.length > 0) {
      await supabase.from('notifications').upsert(rows, { onConflict: 'id' });
    }
  } catch {
    // Graceful fallback to localStorage if table not provisioned
  }
}

export async function fetchNotificationsFromSupabase(userId: string | null): Promise<AppNotification[] | null> {
  if (!userId || !isSupabaseConfigured || !supabase) return null;
  try {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error || !Array.isArray(data)) return null;
    return data.map((r) => ({
      id: String(r.id),
      title: String(r.title),
      message: String(r.message),
      category: r.category as NotificationCategory,
      read: Boolean(r.read),
      createdAt: r.created_at,
      dedupKey: r.dedup_key || undefined,
      actionIntent: r.action_intent || undefined,
    }));
  } catch {
    return null;
  }
}

export async function syncRemindersToSupabase(
  userId: string | null,
  reminders: SmartReminder[]
): Promise<void> {
  if (!userId || !isSupabaseConfigured || !supabase) return;
  try {
    const rows = reminders.map((r) => ({
      id: r.id,
      user_id: userId,
      title: r.title,
      description: r.description,
      datetime: r.datetime,
      repeat: r.repeat,
      enabled: r.enabled,
      linked_module: r.linkedModule || null,
      last_triggered_at: r.lastTriggeredAt || null,
      updated_at: new Date().toISOString(),
    }));
    if (rows.length > 0) {
      await supabase.from('smart_reminders').upsert(rows, { onConflict: 'id' });
    }
  } catch {
    // Graceful localStorage fallback
  }
}

export async function deleteReminderFromSupabase(userId: string | null, reminderId: string): Promise<void> {
  if (!userId || !isSupabaseConfigured || !supabase) return;
  try {
    await supabase.from('smart_reminders').delete().eq('user_id', userId).eq('id', reminderId);
  } catch {}
}

export async function deleteNotificationFromSupabase(userId: string | null, notifId: string): Promise<void> {
  if (!userId || !isSupabaseConfigured || !supabase) return;
  try {
    await supabase.from('notifications').delete().eq('user_id', userId).eq('id', notifId);
  } catch {}
}

export async function clearNotificationsFromSupabase(userId: string | null): Promise<void> {
  if (!userId || !isSupabaseConfigured || !supabase) return;
  try {
    await supabase.from('notifications').delete().eq('user_id', userId);
  } catch {}
}

export async function fetchRemindersFromSupabase(userId: string | null): Promise<SmartReminder[] | null> {
  if (!userId || !isSupabaseConfigured || !supabase) return null;
  try {
    const { data, error } = await supabase
      .from('smart_reminders')
      .select('*')
      .eq('user_id', userId)
      .order('datetime', { ascending: true });

    if (error || !Array.isArray(data)) return null;
    return data.map((r) => ({
      id: String(r.id),
      title: String(r.title),
      description: String(r.description || ''),
      datetime: String(r.datetime),
      repeat: (r.repeat as SmartReminder['repeat']) || 'once',
      enabled: Boolean(r.enabled),
      linkedModule: (r.linked_module as ActiveTab) || undefined,
      lastTriggeredAt: r.last_triggered_at || undefined,
    }));
  } catch {
    return null;
  }
}
