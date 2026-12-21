import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-40 flex items-center gap-2 rounded-lg border border-[#7CC4F5]/40 bg-[#141B24] px-3.5 py-2 text-xs font-medium text-[#F2F6FA] shadow-lg"
    >
      <WifiOff className="h-4 w-4 text-[#7CC4F5]" aria-hidden="true" />
      <span>Offline mode — workouts saved on this device</span>
    </div>
  );
}
