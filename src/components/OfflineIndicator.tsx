import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 max-w-xs sm:max-w-sm flex items-center gap-2.5 rounded-2xl bg-amber-950/95 border border-amber-500/50 px-4 py-2.5 text-xs font-medium text-amber-200 shadow-2xl backdrop-blur-xl"
    >
      <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
      <span>
        Offline Mode — Cached notes, tasks, and articles remain available. AI features require an internet connection.
      </span>
    </div>
  );
};
