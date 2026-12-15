import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2 rounded-xl bg-[#4B1038] text-[#FFF0F7] text-xs font-medium shadow-lg border border-white/15 whitespace-nowrap"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#F28CCB] shrink-0" />
      <span>You are offline — your planner changes stay saved on this device</span>
    </div>
  );
};
