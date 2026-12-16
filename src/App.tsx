import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  ActiveTab,
  ActivityPayload,
  AppNotification,
  AppPreferences,
  LearningPersonalization,
  NavigationIntent,
  NotificationCategory,
  NotificationPreferences,
  ProgressState,
  SmartReminder,
  UserProfile,
} from './types';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { DashboardSidebar } from './components/DashboardSidebar';
import { GlobalSearchBar } from './components/GlobalSearchBar';
import { AuthModal } from './components/AuthModal';
import { NotificationCenter } from './components/NotificationCenter';
import { LegalModal } from './components/LegalModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { Home } from './modules/Home';
import { Overview } from './modules/Overview';
import { AITutor } from './modules/AITutor';
import { StudyHub } from './modules/StudyHub';
import { KnowledgeUniverse } from './modules/KnowledgeUniverse';
import { InnovationLab } from './modules/InnovationLab';
import { LifeAssistant } from './modules/LifeAssistant';
import { MissionCenter } from './modules/MissionCenter';
import { Settings } from './modules/Settings';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import { migrateGuestDataToCloud } from './lib/migration';
import {
  applyActivityToProgress,
  calculateLevel,
  DAILY_MISSIONS,
  fetchCloudProgressSnapshot,
  getMissionPeriodKey,
  getTodayDateStr,
  loadProgressState,
  saveProgressState,
  syncProgressToSupabase,
} from './lib/progressTracker';
import {
  applyDOMPreferences,
  fetchUserProfileAndSettingsFromSupabase,
  getDefaultAppPreferences,
  getDefaultLearningPersonalization,
  getDefaultUserProfile,
  loadAppPreferences,
  loadLearningPersonalization,
  loadUserProfile,
  saveAppPreferences,
  saveLearningPersonalization,
  saveUserProfile,
  syncUserProfileAndSettingsToSupabase,
} from './lib/userPreferences';
import {
  clearNotificationsFromSupabase,
  computeNextReminderDatetime,
  deleteNotificationFromSupabase,
  deleteReminderFromSupabase,
  fetchNotificationsFromSupabase,
  fetchRemindersFromSupabase,
  getDefaultNotificationPreferences,
  getModuleForNotificationCategory,
  isWithinQuietHours,
  loadNotificationPreferences,
  loadNotifications,
  loadReminders,
  playReminderChime,
  saveNotificationPreferences,
  saveNotifications,
  saveReminders,
  syncNotificationsToSupabase,
  syncRemindersToSupabase,
  triggerBrowserNotification,
} from './lib/notifications';
import { User } from '@supabase/supabase-js';
import { Compass, Sparkles, UserPlus } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<{
    open: boolean;
    doc: 'about' | 'privacy' | 'terms';
  }>({ open: false, doc: 'about' });
  const [settingsSection, setSettingsSection] = useState<
    'profile' | 'appearance' | 'ai' | 'notifications' | 'account'
  >('profile');

  const [user, setUser] = useState<User | null>(null);
  const [isGuest, setIsGuest] = useState<boolean>(() => {
    try {
      return localStorage.getItem('nexora_is_guest') === 'true';
    } catch {
      return false;
    }
  });

  // Profile, App Preferences & AI Personalization state
  const [userProfile, setUserProfile] = useState<UserProfile>(() => loadUserProfile());
  const [appPrefs, setAppPrefs] = useState<AppPreferences>(() => loadAppPreferences());
  const [learningPrefs, setLearningPrefs] = useState<LearningPersonalization>(() =>
    loadLearningPersonalization()
  );

  // Notifications & Smart Reminders state
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(() =>
    loadNotificationPreferences()
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(() => loadNotifications());
  const [reminders, setReminders] = useState<SmartReminder[]>(() => loadReminders());

  // Unified verified progress state
  const [progress, setProgress] = useState<ProgressState>(() => loadProgressState());
  const [rewardToast, setRewardToast] = useState<string | null>(null);
  const [navigationIntent, setNavigationIntent] = useState<NavigationIntent | null>(null);

  const notifPrefsRef = useRef(notifPrefs);
  notifPrefsRef.current = notifPrefs;

  const userIdRef = useRef<string | null>(user?.id || null);
  userIdRef.current = user?.id || null;

  const handleSmartNavigate = useCallback((intent: NavigationIntent) => {
    setActiveTab(intent.tab);
    setNavigationIntent(intent);
  }, []);

  const consumeNavigationIntent = useCallback(() => {
    setNavigationIntent(null);
  }, []);

  const userXp = progress.xp;
  const userLevel = calculateLevel(userXp).level;
  const isCloudSynced = Boolean(user && isSupabaseConfigured && supabase);
  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;

  // Apply DOM preferences (theme, accent color, font size, reduced motion)
  useEffect(() => {
    applyDOMPreferences(appPrefs);
    saveAppPreferences(appPrefs);
  }, [appPrefs]);

  useEffect(() => {
    saveUserProfile(userProfile);
  }, [userProfile]);

  useEffect(() => {
    saveLearningPersonalization(learningPrefs);
  }, [learningPrefs]);

  useEffect(() => {
    saveNotificationPreferences(notifPrefs);
  }, [notifPrefs]);

  useEffect(() => {
    saveNotifications(notifications);
  }, [notifications]);

  useEffect(() => {
    saveReminders(reminders);
  }, [reminders]);

  useEffect(() => {
    saveProgressState(progress);
  }, [progress]);

  useEffect(() => {
    try {
      localStorage.setItem('nexora_is_guest', isGuest.toString());
    } catch {}
  }, [isGuest]);

  // Central notification emitter with deduplication & quiet-hours respect
  const pushNotification = useCallback(
    (payload: {
      title: string;
      message: string;
      category: NotificationCategory;
      dedupKey?: string;
      actionIntent?: NavigationIntent;
    }) => {
      const prefs = notifPrefsRef.current;
      if (!prefs.enabled) return;
      if (!prefs.categories[payload.category]) return;

      const created: AppNotification = {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: payload.title,
        message: payload.message,
        category: payload.category,
        read: false,
        createdAt: new Date().toISOString(),
        dedupKey: payload.dedupKey,
        actionIntent:
          payload.actionIntent || { tab: getModuleForNotificationCategory(payload.category) },
      };

      let added = false;
      setNotifications((prev) => {
        if (payload.dedupKey && prev.some((n) => n.dedupKey === payload.dedupKey)) {
          return prev;
        }
        added = true;
        const next = [created, ...prev].slice(0, 80);
        if (userIdRef.current) {
          syncNotificationsToSupabase(userIdRef.current, [created]);
        }
        return next;
      });

      if (added) {
        const quiet = isWithinQuietHours(prefs);
        if (!quiet) {
          if (prefs.soundEnabled) {
            playReminderChime();
          }
          if (prefs.browserNotificationsEnabled) {
            triggerBrowserNotification(payload.title, payload.message);
          }
        }
      }
    },
    []
  );

  // Supabase Auth listener & cloud sync
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    const handleAuthenticatedUser = async (loggedUser: User) => {
      setUser(loggedUser);
      setIsGuest(false);

      await migrateGuestDataToCloud(loggedUser.id);
      const [snapshot, remoteSettings, remoteNotifs, remoteReminders] = await Promise.all([
        fetchCloudProgressSnapshot(loggedUser.id),
        fetchUserProfileAndSettingsFromSupabase(loggedUser.id),
        fetchNotificationsFromSupabase(loggedUser.id),
        fetchRemindersFromSupabase(loggedUser.id),
      ]);

      if (snapshot && typeof snapshot.xp === 'number' && snapshot.xp > progress.xp) {
        setProgress((prev) => ({ ...prev, xp: Math.max(prev.xp, snapshot.xp!) }));
      }
      await syncProgressToSupabase(loggedUser.id, progress, []);

      setUserProfile((prev) => ({
        ...prev,
        ...(remoteSettings?.profile || {}),
        email: loggedUser.email || remoteSettings?.profile?.email || prev.email,
        displayName:
          remoteSettings?.profile?.displayName ||
          loggedUser.user_metadata?.full_name ||
          prev.displayName,
      }));

      if (remoteSettings?.appPrefs) {
        setAppPrefs((prev) => ({ ...prev, ...remoteSettings.appPrefs }));
      }
      if (remoteSettings?.learningPrefs) {
        setLearningPrefs((prev) => ({ ...prev, ...remoteSettings.learningPrefs }));
      }
      if (remoteSettings?.notifPrefs) {
        setNotifPrefs((prev) => ({
          ...prev,
          ...remoteSettings.notifPrefs,
          categories: {
            ...prev.categories,
            ...(remoteSettings.notifPrefs?.categories || {}),
          },
        }));
      }

      if (remoteNotifs && remoteNotifs.length > 0) {
        setNotifications(remoteNotifs);
      }
      if (remoteReminders && remoteReminders.length > 0) {
        setReminders(remoteReminders);
      }
    };

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        await handleAuthenticatedUser(session.user);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        await handleAuthenticatedUser(session.user);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Daily learning summary notification (once per day when enabled)
  useEffect(() => {
    if (!notifPrefs.enabled || !notifPrefs.dailySummaryEnabled) return;
    const today = getTodayDateStr();
    const pendingDaily = DAILY_MISSIONS.filter(
      (m) => !progress.claimedMissionPeriods.includes(getMissionPeriodKey(m))
    ).length;

    if (pendingDaily > 0) {
      pushNotification({
        title: 'Daily Learning Summary',
        message: `You have ${pendingDaily} daily mission${pendingDaily === 1 ? '' : 's'} remaining today. Keep your learning streak going!`,
        category: 'study',
        dedupKey: `daily-summary:${today}`,
        actionIntent: { tab: 'missions', missionSubTab: 'missions' },
      });
    }
  }, [notifPrefs.enabled, notifPrefs.dailySummaryEnabled, progress.claimedMissionPeriods, pushNotification]);

  // Smart Reminders 15-second scheduler loop (triggers while app is open)
  useEffect(() => {
    const checkDueReminders = () => {
      const nowMs = Date.now();
      let changed = false;
      const updated = reminders.map((rem) => {
        if (!rem.enabled) return rem;
        const dueMs = new Date(rem.datetime).getTime();
        if (isNaN(dueMs) || dueMs > nowMs) return rem;

        changed = true;
        pushNotification({
          title: `Reminder: ${rem.title}`,
          message: rem.description || 'Scheduled study reminder is due now.',
          category: 'reminder',
          dedupKey: `rem-fire:${rem.id}:${rem.datetime}`,
          actionIntent: { tab: rem.linkedModule || 'overview' },
        });

        if (rem.repeat === 'once') {
          return {
            ...rem,
            enabled: false,
            lastTriggeredAt: new Date().toISOString(),
          };
        }
        return {
          ...rem,
          datetime: computeNextReminderDatetime(rem.datetime, rem.repeat),
          lastTriggeredAt: new Date().toISOString(),
        };
      });

      if (changed) {
        setReminders(updated);
        if (userIdRef.current) {
          syncRemindersToSupabase(userIdRef.current, updated);
        }
      }
    };

    checkDueReminders();
    const interval = setInterval(checkDueReminders, 15000);
    return () => clearInterval(interval);
  }, [reminders, pushNotification]);

  const recordActivity = useCallback(
    (payload: ActivityPayload) => {
      setProgress((prev) => {
        const result = applyActivityToProgress(prev, payload);
        if (result.xpAwarded > 0) {
          const highlights: string[] = [`+${result.xpAwarded} XP`];
          if (result.newlyCompletedMissions.length > 0) {
            highlights.push(`Mission: ${result.newlyCompletedMissions[0].title}`);
          }
          if (result.newlyUnlockedAchievements.length > 0) {
            highlights.push(`Badge: ${result.newlyUnlockedAchievements[0].title}`);
          }
          setRewardToast(highlights.join(' · '));
          setTimeout(() => setRewardToast(null), 3500);
        }

        // Emit helpful notifications for genuine events
        if (payload.type === 'quiz_completed' && payload.metadata?.total) {
          const score = payload.metadata.score ?? 0;
          const total = payload.metadata.total;
          pushNotification({
            title: 'Quiz Completed',
            message: `${payload.title} — Scored ${score}/${total}.`,
            category: 'quiz',
            dedupKey: `quiz-notif:${payload.dedupKey || Date.now()}`,
            actionIntent: { tab: 'study', studySubTab: 'ai-generator' },
          });
        }

        result.newlyCompletedMissions.forEach((m) => {
          pushNotification({
            title: `${m.type === 'daily' ? 'Daily Mission' : 'Weekly Challenge'} Complete!`,
            message: `${m.title} (+${m.xpReward} XP bonus earned).`,
            category: m.type === 'daily' ? 'daily_mission' : 'weekly_challenge',
            dedupKey: `mission-notif:${getMissionPeriodKey(m)}`,
            actionIntent: { tab: 'missions', missionSubTab: 'missions', missionId: m.id },
          });
        });

        result.newlyUnlockedAchievements.forEach((ach) => {
          pushNotification({
            title: `Achievement Unlocked: ${ach.title}`,
            message: `${ach.description} (+${ach.xpBonus} XP bonus).`,
            category: 'achievement',
            dedupKey: `ach-notif:${ach.id}`,
            actionIntent: { tab: 'missions', missionSubTab: 'achievements' },
          });
        });

        if (user && isSupabaseConfigured && supabase) {
          syncProgressToSupabase(user.id, result.nextState, result.newlyUnlockedAchievements);
        }

        return result.nextState;
      });
    },
    [user, pushNotification]
  );

  // Sync handlers for Settings & Profile
  const handleUpdateProfile = (next: UserProfile) => {
    setUserProfile(next);
    if (user) {
      syncUserProfileAndSettingsToSupabase(user.id, next, appPrefs, learningPrefs, notifPrefs);
    }
  };

  const handleUpdateAppPrefs = (next: AppPreferences) => {
    setAppPrefs(next);
    if (user) {
      syncUserProfileAndSettingsToSupabase(user.id, userProfile, next, learningPrefs, notifPrefs);
    }
  };

  const handleUpdateLearningPrefs = (next: LearningPersonalization) => {
    setLearningPrefs(next);
    if (user) {
      syncUserProfileAndSettingsToSupabase(user.id, userProfile, appPrefs, next, notifPrefs);
    }
  };

  const handleUpdateNotifPrefs = (next: NotificationPreferences) => {
    setNotifPrefs(next);
    if (user) {
      syncUserProfileAndSettingsToSupabase(user.id, userProfile, appPrefs, learningPrefs, next);
    }
  };

  // Notification Center callbacks
  const handleMarkNotificationRead = (id: string) => {
    setNotifications((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
      const target = next.find((n) => n.id === id);
      if (user && target) syncNotificationsToSupabase(user.id, [target]);
      return next;
    });
  };

  const handleMarkAllNotificationsRead = () => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      if (user) syncNotificationsToSupabase(user.id, next);
      return next;
    });
  };

  const handleDeleteNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    if (user) deleteNotificationFromSupabase(user.id, id);
  };

  const handleClearAllNotifications = () => {
    setNotifications([]);
    if (user) clearNotificationsFromSupabase(user.id);
  };

  const handleSaveReminder = (rem: SmartReminder) => {
    setReminders((prev) => {
      const exists = prev.some((r) => r.id === rem.id);
      const next = exists ? prev.map((r) => (r.id === rem.id ? rem : r)) : [rem, ...prev];
      if (user) syncRemindersToSupabase(user.id, next);
      return next;
    });
  };

  const handleDeleteReminder = (id: string) => {
    setReminders((prev) => prev.filter((r) => r.id !== id));
    if (user) deleteReminderFromSupabase(user.id, id);
  };

  const handleToggleReminder = (id: string) => {
    setReminders((prev) => {
      const next = prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r));
      if (user) syncRemindersToSupabase(user.id, next);
      return next;
    });
  };

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setIsGuest(false);
    setActiveTab('home');
  };

  const handleContinueAsGuest = () => {
    setIsGuest(true);
    setUser(null);
    setActiveTab('overview');
  };

  const handleClearLocalData = () => {
    setUserProfile(getDefaultUserProfile());
    setAppPrefs(getDefaultAppPreferences());
    setLearningPrefs(getDefaultLearningPersonalization());
    setNotifPrefs(getDefaultNotificationPreferences());
    setNotifications([]);
    setReminders([]);
    setProgress(loadProgressState());
  };

  const notesCount = (() => {
    try {
      const saved = localStorage.getItem('nexora_notes');
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed.length : 0;
      }
    } catch {}
    return 0;
  })();

  const isDashboard = activeTab !== 'home';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      {/* Offline Connectivity Banner */}
      <OfflineIndicator />

      {/* Auth Modal */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => {
          setIsGuest(false);
          setActiveTab('overview');
        }}
        onGuest={handleContinueAsGuest}
      />

      {/* Notification Center Modal */}
      <NotificationCenter
        isOpen={notifOpen}
        onClose={() => setNotifOpen(false)}
        notifications={notifications}
        reminders={reminders}
        onMarkRead={handleMarkNotificationRead}
        onMarkAllRead={handleMarkAllNotificationsRead}
        onDeleteNotification={handleDeleteNotification}
        onClearAllNotifications={handleClearAllNotifications}
        onNavigate={handleSmartNavigate}
        onSaveReminder={handleSaveReminder}
        onDeleteReminder={handleDeleteReminder}
        onToggleReminder={handleToggleReminder}
        onOpenNotificationPrefs={() => {
          setSettingsSection('notifications');
          setActiveTab('settings');
        }}
      />

      {/* Legal / About / Privacy / Terms Modal */}
      <LegalModal
        isOpen={legalModal.open}
        initialDoc={legalModal.doc}
        onClose={() => setLegalModal((prev) => ({ ...prev, open: false }))}
      />

      {/* Reward Notification Toast */}
      {rewardToast && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-slate-900/95 border border-blue-500/40 text-xs font-mono text-white shadow-2xl shadow-blue-600/25 flex items-center gap-2 backdrop-blur-xl">
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{rewardToast}</span>
        </div>
      )}

      {/* Guest Mode Banner Indicator */}
      {isGuest && (
        <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 border-b border-blue-500/30 px-4 sm:px-6 py-2.5 text-xs text-white flex flex-wrap items-center justify-between gap-3 z-50">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-blue-400 shrink-0" />
            <span>
              <strong>Guest Mode Active</strong> — Your study notes and progress are saved locally in your browser.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-semibold flex items-center gap-1.5 transition whitespace-nowrap shadow"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Create Account / Sync Cloud</span>
          </button>
        </div>
      )}

      {/* Home View vs Dashboard Shell */}
      {!isDashboard ? (
        <>
          <Navbar
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            userXp={userXp}
            userLevel={userLevel}
            user={user}
            onOpenAuth={() => setAuthModalOpen(true)}
            onLogout={handleLogout}
          />
          <main className="flex-1">
            <Home setActiveTab={setActiveTab} onNavigate={handleSmartNavigate} />
          </main>
          <Footer
            setActiveTab={setActiveTab}
            onOpenLegal={(doc) => setLegalModal({ open: true, doc })}
          />
        </>
      ) : (
        <div className="flex min-h-screen">
          <DashboardSidebar
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            sidebarOpen={sidebarOpen}
            setSidebarOpen={setSidebarOpen}
            userXp={userXp}
            userLevel={userLevel}
            user={user}
            onLogout={handleLogout}
            onOpenAuth={() => setAuthModalOpen(true)}
          />

          <div
            className={`flex-1 min-w-0 flex flex-col transition-all duration-300 ml-20 ${
              sidebarOpen ? 'md:ml-64' : 'md:ml-20'
            }`}
          >
            <GlobalSearchBar
              userId={user?.id || null}
              isCloudSynced={isCloudSynced}
              progress={progress}
              onNavigate={handleSmartNavigate}
              unreadNotificationsCount={unreadNotificationsCount}
              onOpenNotifications={() => setNotifOpen(true)}
              userProfile={userProfile}
              onOpenProfile={() => {
                setSettingsSection('profile');
                setActiveTab('settings');
              }}
            />

            <main className="flex-1 pb-16">
              {activeTab === 'overview' && (
                <Overview
                  setActiveTab={setActiveTab}
                  onNavigate={handleSmartNavigate}
                  userXp={userXp}
                  userLevel={userLevel}
                  notesCount={notesCount}
                  progress={progress}
                  userProfile={userProfile}
                  appPrefs={appPrefs}
                  learningPrefs={learningPrefs}
                  notifications={notifications}
                  reminders={reminders}
                  onOpenNotifications={() => setNotifOpen(true)}
                  onOpenSettingsSection={(section) => {
                    setSettingsSection(section);
                    setActiveTab('settings');
                  }}
                />
              )}
              {activeTab === 'tutor' && (
                <AITutor
                  recordActivity={recordActivity}
                  navigationIntent={navigationIntent}
                  onConsumeIntent={consumeNavigationIntent}
                  appPrefs={appPrefs}
                  learningPrefs={learningPrefs}
                  userProfile={userProfile}
                />
              )}
              {activeTab === 'study' && (
                <StudyHub
                  recordActivity={recordActivity}
                  navigationIntent={navigationIntent}
                  onConsumeIntent={consumeNavigationIntent}
                />
              )}
              {activeTab === 'universe' && (
                <KnowledgeUniverse
                  recordActivity={recordActivity}
                  navigationIntent={navigationIntent}
                  onConsumeIntent={consumeNavigationIntent}
                />
              )}
              {activeTab === 'lab' && (
                <InnovationLab
                  recordActivity={recordActivity}
                  navigationIntent={navigationIntent}
                  onConsumeIntent={consumeNavigationIntent}
                />
              )}
              {activeTab === 'assistant' && (
                <LifeAssistant
                  recordActivity={recordActivity}
                  navigationIntent={navigationIntent}
                  onConsumeIntent={consumeNavigationIntent}
                />
              )}
              {activeTab === 'missions' && (
                <MissionCenter
                  progress={progress}
                  setActiveTab={setActiveTab}
                  isCloudSynced={isCloudSynced}
                  navigationIntent={navigationIntent}
                  onConsumeIntent={consumeNavigationIntent}
                />
              )}
              {activeTab === 'settings' && (
                <Settings
                  user={user}
                  isGuest={isGuest}
                  isCloudSynced={isCloudSynced}
                  userProfile={userProfile}
                  onUpdateProfile={handleUpdateProfile}
                  appPrefs={appPrefs}
                  onUpdateAppPrefs={handleUpdateAppPrefs}
                  learningPrefs={learningPrefs}
                  onUpdateLearningPrefs={handleUpdateLearningPrefs}
                  notifPrefs={notifPrefs}
                  onUpdateNotifPrefs={handleUpdateNotifPrefs}
                  progress={progress}
                  onLogout={handleLogout}
                  onOpenAuth={() => setAuthModalOpen(true)}
                  onClearLocalData={handleClearLocalData}
                  onOpenLegal={(doc) => setLegalModal({ open: true, doc })}
                  initialSection={settingsSection}
                  setActiveTab={setActiveTab}
                />
              )}
            </main>
          </div>
        </div>
      )}
    </div>
  );
}
