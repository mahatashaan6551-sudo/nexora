import {
  AppPreferences,
  LearningPersonalization,
  NotificationPreferences,
  UserProfile,
} from '../types';
import { isSupabaseConfigured, supabase } from './supabase';

const PROFILE_KEY = 'nexora_user_profile_v1';
const APP_PREFS_KEY = 'nexora_app_preferences_v1';
const LEARNING_PREFS_KEY = 'nexora_learning_personalization_v1';

export const AVAILABLE_INTERESTS = [
  'Physics',
  'Mathematics',
  'Computer Science',
  'Artificial Intelligence',
  'Space & Astronomy',
  'Biology & Biotech',
  'Chemistry',
  'Robotics',
  'World History',
];

export function getDefaultUserProfile(): UserProfile {
  return {
    displayName: 'Guest Scholar',
    username: 'scholar',
    email: 'guest@nexora.ai',
    bio: 'Curious learner exploring science, technology, and creative problem solving.',
    interests: ['Computer Science', 'Physics', 'Artificial Intelligence'],
    avatarId: 'shield',
    avatarColor: 'blue',
  };
}

export function getDefaultAppPreferences(): AppPreferences {
  return {
    theme: 'dark',
    accentColor: 'blue',
    language: 'English',
    textSize: 'medium',
    reducedMotion: false,
    dashboardLayout: 'comfortable',
  };
}

export function getDefaultLearningPersonalization(): LearningPersonalization {
  return {
    enabled: true,
    learningStyle: 'step-by-step',
    difficultyLevel: 'Intermediate',
    learningGoals: ['Build strong problem-solving fundamentals'],
  };
}

export function loadUserProfile(): UserProfile {
  const defaults = getDefaultUserProfile();
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    return {
      ...defaults,
      ...parsed,
      interests: Array.isArray(parsed.interests) ? parsed.interests : defaults.interests,
    };
  } catch {
    return defaults;
  }
}

export function saveUserProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch (err) {
    console.warn('Could not save user profile locally:', err);
  }
}

export function loadAppPreferences(): AppPreferences {
  const defaults = getDefaultAppPreferences();
  try {
    const raw = localStorage.getItem(APP_PREFS_KEY);
    if (!raw) return defaults;
    return { ...defaults, ...(JSON.parse(raw) as Partial<AppPreferences>) };
  } catch {
    return defaults;
  }
}

export function saveAppPreferences(prefs: AppPreferences): void {
  try {
    localStorage.setItem(APP_PREFS_KEY, JSON.stringify(prefs));
  } catch (err) {
    console.warn('Could not save app preferences locally:', err);
  }
}

export function loadLearningPersonalization(): LearningPersonalization {
  const defaults = getDefaultLearningPersonalization();
  try {
    const raw = localStorage.getItem(LEARNING_PREFS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<LearningPersonalization>;
    return {
      ...defaults,
      ...parsed,
      learningGoals: Array.isArray(parsed.learningGoals)
        ? parsed.learningGoals
        : defaults.learningGoals,
    };
  } catch {
    return defaults;
  }
}

export function saveLearningPersonalization(prefs: LearningPersonalization): void {
  try {
    localStorage.setItem(LEARNING_PREFS_KEY, JSON.stringify(prefs));
  } catch (err) {
    console.warn('Could not save learning personalization locally:', err);
  }
}

export function applyDOMPreferences(prefs: AppPreferences): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  // Theme class
  if (prefs.theme === 'dark') {
    root.classList.add('dark');
    root.classList.remove('theme-light');
  } else {
    root.classList.remove('dark');
    root.classList.add('theme-light');
  }

  // Accent data attribute
  root.setAttribute('data-accent', prefs.accentColor);

  // Text size scaling
  const sizeMap: Record<AppPreferences['textSize'], string> = {
    small: '14px',
    medium: '16px',
    large: '18px',
  };
  root.style.fontSize = sizeMap[prefs.textSize] || '16px';

  // Reduced motion
  if (prefs.reducedMotion) {
    root.classList.add('reduce-motion');
  } else {
    root.classList.remove('reduce-motion');
  }
}

export async function syncUserProfileAndSettingsToSupabase(
  userId: string | null,
  profile: UserProfile,
  appPrefs: AppPreferences,
  learningPrefs: LearningPersonalization,
  notifPrefs: NotificationPreferences
): Promise<void> {
  if (!userId || !isSupabaseConfigured || !supabase) return;

  try {
    await supabase.from('profiles').upsert(
      {
        id: userId,
        full_name: profile.displayName,
        email: profile.email,
        username: profile.username,
        bio: profile.bio,
        interests: profile.interests,
        avatar_id: profile.avatarId,
        avatar_color: profile.avatarColor,
        avatar_url: profile.customAvatarDataUrl || null,
      },
      { onConflict: 'id' }
    );

    await supabase.from('user_settings').upsert(
      {
        user_id: userId,
        app_preferences: appPrefs,
        learning_personalization: learningPrefs,
        notification_preferences: notifPrefs,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );
  } catch {
    // Graceful fallback if optional extended columns/tables aren't created yet
  }
}

export async function fetchUserProfileAndSettingsFromSupabase(userId: string | null): Promise<{
  profile?: Partial<UserProfile>;
  appPrefs?: Partial<AppPreferences>;
  learningPrefs?: Partial<LearningPersonalization>;
  notifPrefs?: Partial<NotificationPreferences>;
} | null> {
  if (!userId || !isSupabaseConfigured || !supabase) return null;

  try {
    const [{ data: pData }, { data: sData }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('user_settings').select('*').eq('user_id', userId).maybeSingle(),
    ]);

    const result: {
      profile?: Partial<UserProfile>;
      appPrefs?: Partial<AppPreferences>;
      learningPrefs?: Partial<LearningPersonalization>;
      notifPrefs?: Partial<NotificationPreferences>;
    } = {};

    if (pData) {
      result.profile = {
        displayName: pData.full_name || undefined,
        email: pData.email || undefined,
        username: pData.username || undefined,
        bio: pData.bio || undefined,
        interests: Array.isArray(pData.interests) ? pData.interests : undefined,
        avatarId: pData.avatar_id || undefined,
        avatarColor: pData.avatar_color || undefined,
        customAvatarDataUrl: pData.avatar_url || undefined,
      };
    }

    if (sData) {
      if (sData.app_preferences) result.appPrefs = sData.app_preferences;
      if (sData.learning_personalization) result.learningPrefs = sData.learning_personalization;
      if (sData.notification_preferences) result.notifPrefs = sData.notification_preferences;
    }

    return result;
  } catch {
    return null;
  }
}

export function clearAllLocalNexoraData(): void {
  const keysToClear = [
    PROFILE_KEY,
    APP_PREFS_KEY,
    LEARNING_PREFS_KEY,
    'nexora_progress_v2',
    'nexora_xp',
    'nexora_notes',
    'nexora_tasks',
    'nexora_planner_tasks',
    'nexora_habits',
    'nexora_goals',
    'nexora_notebook',
    'nexora_quiz_history',
    'nexora_universe_bookmarks',
    'nexora_universe_recent',
    'nexora_lab_challenges',
    'nexora_search_history',
    'nexora_notifications_v1',
    'nexora_reminders_v1',
    'nexora_notif_prefs_v1',
    'nexora_recommendations_v1',
    'nexora_dismissed_recs',
  ];
  try {
    for (const key of keysToClear) {
      localStorage.removeItem(key);
    }
  } catch {}
}
