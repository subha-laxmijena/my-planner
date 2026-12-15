import React from 'react';
import {
  BookMarked,
  BookOpen,
  Calendar,
  CalendarRange,
  CheckCircle2,
  ClipboardList,
  Compass,
  Feather,
  GraduationCap,
  Heart,
  Home,
  LayoutGrid,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sparkles,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { NavPageId } from '../../types/planner';
import { usePlanner } from '../../context/PlannerContext';

export interface NavItemConfig {
  id: NavPageId;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItemConfig[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'goals', label: 'My Goals', icon: Target },
  { id: 'daily-planner', label: 'Daily Planner', icon: ClipboardList },
  { id: 'monthly-planner', label: 'Monthly Planner', icon: CalendarRange },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'habits', label: 'Habit Tracker', icon: CheckCircle2 },
  { id: 'wellness', label: 'Health & Wellness', icon: Heart },
  { id: 'finance', label: 'Finance Tracker', icon: Wallet },
  { id: 'study-career', label: 'Study & Career', icon: GraduationCap },
  { id: 'reading', label: 'Reading List', icon: BookOpen },
  { id: 'bucket-list', label: 'Bucket List', icon: Compass },
  { id: 'vision-board', label: 'Vision Board', icon: LayoutGrid },
  { id: 'journal', label: 'Journal', icon: Feather },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const { data, activePage, setActivePage } = usePlanner();

  const handleSelect = (id: NavPageId) => {
    setActivePage(id);
    onCloseMobile();
  };

  const sidebarContent = (isMobileDrawer: boolean) => {
    const isCompact = !isMobileDrawer && collapsed;

    return (
      <div
        className="flex flex-col h-full select-none"
        style={{
          background:
            'linear-gradient(180deg, var(--bg-sidebar-from) 0%, var(--bg-sidebar-via) 55%, var(--bg-sidebar-to) 100%)',
          color: 'var(--sidebar-text)',
          borderRight: '1px solid var(--sidebar-border)',
        }}
      >
        {/* Brand header */}
        <div
          className={`flex items-center ${
            isCompact ? 'justify-center px-3' : 'justify-between px-4'
          } pt-6 pb-5 border-b`}
          style={{ borderColor: 'var(--sidebar-border)' }}
        >
          <button
            type="button"
            onClick={() => handleSelect('home')}
            className="flex items-center gap-2.5 text-left min-w-0 group"
            aria-label="Go to Home dashboard"
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-sm"
              style={{
                background: 'linear-gradient(135deg, #D52B88 0%, #EA4DAB 100%)',
              }}
            >
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            {!isCompact && (
              <div className="min-w-0">
                <div className="font-editorial text-[13.5px] font-semibold tracking-[0.04em] leading-tight whitespace-nowrap">
                  MY DREAM PLANNER
                </div>
                <div
                  className="text-xs font-medium tracking-widest tabular-nums mt-0.5"
                  style={{ color: 'var(--sidebar-text-muted)' }}
                >
                  {data.profile.plannerYear}
                </div>
              </div>
            )}
          </button>

          {isMobileDrawer && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="p-2 rounded-xl hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation links */}
        <nav
          aria-label="Primary Planner Navigation"
          className="flex-1 overflow-y-auto px-3 py-4 space-y-1"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                title={isCompact ? item.label : undefined}
                aria-current={isActive ? 'page' : undefined}
                aria-label={item.label}
                className={`w-full flex items-center ${
                  isCompact ? 'justify-center px-0 py-2.5' : 'gap-3 px-3.5 py-2.5'
                } rounded-xl text-sm font-medium transition-all duration-150 whitespace-nowrap`}
                style={
                  isActive
                    ? {
                        background: 'var(--sidebar-active-bg)',
                        color: 'var(--sidebar-active-text)',
                        boxShadow: '0 6px 18px -6px rgba(213, 43, 136, 0.55)',
                      }
                    : {
                        color: 'var(--sidebar-text)',
                      }
                }
                onMouseEnter={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.background = 'var(--sidebar-hover-bg)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.background = 'transparent';
                  }
                }}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                {!isCompact && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Footer collapse control on desktop */}
        {!isMobileDrawer && (
          <div
            className="p-3 border-t flex items-center justify-between"
            style={{ borderColor: 'var(--sidebar-border)' }}
          >
            {!isCompact && (
              <div className="flex items-center gap-2 px-2 min-w-0">
                <BookMarked className="w-3.5 h-3.5 shrink-0 opacity-70" />
                <span
                  className="text-xs truncate"
                  style={{ color: 'var(--sidebar-text-muted)' }}
                >
                  Private Edition
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
              title={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
              className={`p-2 rounded-xl transition-colors ${isCompact ? 'mx-auto' : ''}`}
              style={{ color: 'var(--sidebar-text)' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'var(--sidebar-hover-bg)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
              }}
            >
              {isCompact ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Desktop / Tablet fixed vertical sidebar */}
      <aside
        className={`hidden md:block fixed top-0 left-0 bottom-0 z-30 transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[76px]' : 'w-[256px]'
        }`}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-[#27081D]/60 backdrop-blur-xs"
          />
          <div className="relative z-10 w-[264px] max-w-[82vw] h-full shadow-2xl">
            {sidebarContent(true)}
          </div>
        </div>
      )}
    </>
  );
};
