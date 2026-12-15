import React, { useState } from 'react';
import {
  Download,
  Monitor,
  Share,
  Smartphone,
  MoreVertical,
} from 'lucide-react';
import { usePWAInstall, type InstallPlatform } from '../../hooks/usePWAInstall';
import { Modal } from './Modal';

interface PWAInstallButtonProps {
  variant?: 'header' | 'card';
}

const PLATFORM_TABS: { id: InstallPlatform; label: string }[] = [
  { id: 'android', label: 'Android' },
  { id: 'ios', label: 'iPhone / iPad' },
  { id: 'desktop', label: 'Desktop' },
];

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
}) => {
  const { isInstallable, isInstalled, platform, install } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);
  const [selectedTab, setSelectedTab] = useState<InstallPlatform>(platform);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setSelectedTab(platform);
      setGuideOpen(true);
    }
  };

  return (
    <>
      {variant === 'header' ? (
        <button
          type="button"
          onClick={handleClick}
          aria-label="Install app"
          title="Install My Dream Planner as an app"
          className="inline-flex items-center gap-1.5 p-2 sm:px-3 sm:py-1.5 rounded-xl text-xs font-medium text-[var(--accent-primary)] bg-[var(--accent-tint)] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
        >
          <Download className="w-[17px] h-[17px] sm:w-3.5 sm:h-3.5 shrink-0" />
          <span className="hidden sm:inline">Install App</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white whitespace-nowrap shrink-0 transition-opacity hover:opacity-95"
          style={{ background: 'linear-gradient(135deg, #A51D65, #D52B88)' }}
        >
          <Download className="w-4 h-4 shrink-0" />
          {isInstallable ? 'Install App Now' : 'Install on Phone or Desktop'}
        </button>
      )}

      <Modal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        title="Install My Dream Planner 2027"
        subtitle="Save this planner to your home screen or desktop so it opens like a standalone app and works offline."
      >
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[var(--bg-muted)]">
            {PLATFORM_TABS.map((tab) => {
              const active = selectedTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedTab(tab.id)}
                  className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs font-semibold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {selectedTab === 'android' && (
            <ol className="space-y-3 text-sm text-[var(--text-primary)]">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[var(--accent-tint)] text-[var(--accent-primary)] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <span>
                  Open your published planner link directly in <strong>Chrome</strong>.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[var(--accent-tint)] text-[var(--accent-primary)] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <span className="inline-flex flex-wrap items-center gap-1">
                  Tap the browser menu
                  <MoreVertical className="w-4 h-4 inline text-[var(--accent-primary)]" />
                  in the top-right corner.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[var(--accent-tint)] text-[var(--accent-primary)] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <span>
                  Tap <strong>Install app</strong> (or <strong>Add to Home screen</strong>) and confirm <strong>Install</strong>.
                </span>
              </li>
            </ol>
          )}

          {selectedTab === 'ios' && (
            <ol className="space-y-3 text-sm text-[var(--text-primary)]">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[var(--accent-tint)] text-[var(--accent-primary)] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <span>
                  Open your published planner link in <strong>Safari</strong> on your iPhone or iPad.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[var(--accent-tint)] text-[var(--accent-primary)] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <span className="inline-flex flex-wrap items-center gap-1">
                  Tap the <strong>Share</strong> icon
                  <Share className="w-4 h-4 inline text-[var(--accent-primary)]" />
                  in the bottom toolbar.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[var(--accent-tint)] text-[var(--accent-primary)] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <span>
                  Scroll down, tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
                </span>
              </li>
            </ol>
          )}

          {selectedTab === 'desktop' && (
            <ol className="space-y-3 text-sm text-[var(--text-primary)]">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[var(--accent-tint)] text-[var(--accent-primary)] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <span>
                  Open your published planner link in <strong>Chrome</strong> or <strong>Microsoft Edge</strong>.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[var(--accent-tint)] text-[var(--accent-primary)] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <span>
                  Click the <strong>Install</strong> icon on the right side of the browser address bar (or open the browser menu and select <strong>Save and share → Install page as app</strong>).
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[var(--accent-tint)] text-[var(--accent-primary)] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <span>
                  Click <strong>Install</strong> — it will appear in your Applications / Start Menu as its own window.
                </span>
              </li>
            </ol>
          )}

          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] leading-relaxed">
            {selectedTab === 'desktop' ? (
              <Monitor className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" />
            ) : (
              <Smartphone className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" />
            )}
            <span>
              Web apps install directly through your browser without an app store. Make sure you open your published link directly in Safari, Chrome, or Edge (rather than inside an embedded preview or in-app browser).
            </span>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              className="px-5 py-2 rounded-xl text-sm font-medium text-white"
              style={{ background: 'linear-gradient(135deg, #A51D65, #D52B88)' }}
            >
              Got it
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
};
