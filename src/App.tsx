import React, { useState } from 'react';
import { motion } from 'motion/react';
import { CloudOff, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PlannerProvider, usePlanner } from './context/PlannerContext';
import { Sidebar } from './components/layout/Sidebar';
import { TopHeader } from './components/layout/TopHeader';
import { GlobalSearchModal } from './components/layout/GlobalSearchModal';
import { Onboarding } from './components/layout/Onboarding';
import { CelebrationBurst } from './components/ui/CelebrationBurst';
import { OfflineIndicator } from './components/ui/OfflineIndicator';

import { AuthPage } from './pages/AuthPage';
import { HomeDashboard } from './pages/HomeDashboard';
import { GoalsPage } from './pages/GoalsPage';
import { DailyPlannerPage } from './pages/DailyPlannerPage';
import { MonthlyPlannerPage } from './pages/MonthlyPlannerPage';
import { CalendarPage } from './pages/CalendarPage';
import { HabitTrackerPage } from './pages/HabitTrackerPage';
import { HealthWellnessPage } from './pages/HealthWellnessPage';
import { FinanceTrackerPage } from './pages/FinanceTrackerPage';
import { StudyCareerPage } from './pages/StudyCareerPage';
import { ReadingListPage } from './pages/ReadingListPage';
import { BucketListPage } from './pages/BucketListPage';
import { VisionBoardPage } from './pages/VisionBoardPage';
import { JournalPage } from './pages/JournalPage';
import { SettingsPage } from './pages/SettingsPage';

const PlannerShell: React.FC = () => {
  const { user, authReady, needsEmailVerification, signOut } = useAuth();
  const { data, activePage, cloudLoading, cloudLoadError, reloadFromCloud } = usePlanner();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  // 1. Wait for Firebase Auth session restoration
  if (!authReady) {
    return (
      <div className="min-h-screen planner-canvas flex items-center justify-center p-6">
        <div className="planner-card rounded-2xl px-8 py-7 flex flex-col items-center gap-3 text-center max-w-sm">
          <div
            className="w-11 h-11 rounded-2xl flex items-center justify-center shadow-sm"
            style={{ background: 'linear-gradient(135deg, #A51D65 0%, #D52B88 100%)' }}
          >
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <p className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
            My Dream Planner 2027
          </p>
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent-primary)]" />
            <span>Restoring your secure session&hellip;</span>
          </div>
        </div>
      </div>
    );
  }

  // 2. Protect private routes — require verified authenticated session
  if (!user || needsEmailVerification) {
    return <AuthPage />;
  }

  // 3. Loading indicator while retrieving existing user data from Cloud SQL
  if (cloudLoading) {
    return (
      <div className="min-h-screen planner-canvas flex items-center justify-center p-6">
        <div className="planner-card rounded-2xl px-8 py-7 flex flex-col items-center gap-3 text-center max-w-sm">
          <Loader2 className="w-7 h-7 animate-spin text-[var(--accent-primary)]" />
          <p className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
            Syncing Your 2027 Planner
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            Retrieving your goals, habits, journal, and preferences from the cloud&hellip;
          </p>
        </div>
      </div>
    );
  }

  // 4. Safe cloud load error recovery (never clobbers cloud data with empty defaults)
  if (cloudLoadError) {
    return (
      <div className="min-h-screen planner-canvas flex items-center justify-center p-6">
        <div className="planner-card rounded-2xl p-7 max-w-md w-full text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#C1125B]/10 text-[#C1125B] flex items-center justify-center mx-auto">
            <CloudOff className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[var(--text-primary)]">
              Unable to Load Your Planner
            </h2>
            <p className="mt-1.5 text-sm text-[var(--text-muted)] leading-relaxed">
              {cloudLoadError}
            </p>
          </div>
          <div className="flex items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => reloadFromCloud()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-white"
              style={{ background: 'linear-gradient(135deg, #A51D65 0%, #D52B88 100%)' }}
            >
              <RefreshCw className="w-4 h-4" />
              Retry Sync
            </button>
            <button
              type="button"
              onClick={() => signOut()}
              className="px-4 py-2.5 rounded-xl text-sm font-medium border border-[var(--border-strong)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 5. First-time onboarding for brand-new accounts (skipped automatically for returning users)
  if (!data.profile.onboardingCompleted) {
    return <Onboarding />;
  }

  const renderPage = () => {
    switch (activePage) {
      case 'home':
        return <HomeDashboard />;
      case 'goals':
        return <GoalsPage />;
      case 'daily-planner':
        return <DailyPlannerPage />;
      case 'monthly-planner':
        return <MonthlyPlannerPage />;
      case 'calendar':
        return <CalendarPage />;
      case 'habits':
        return <HabitTrackerPage />;
      case 'wellness':
        return <HealthWellnessPage />;
      case 'finance':
        return <FinanceTrackerPage />;
      case 'study-career':
        return <StudyCareerPage />;
      case 'reading':
        return <ReadingListPage />;
      case 'bucket-list':
        return <BucketListPage />;
      case 'vision-board':
        return <VisionBoardPage />;
      case 'journal':
        return <JournalPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <HomeDashboard />;
    }
  };

  return (
    <div className="min-h-screen planner-canvas flex">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div
        className={`flex-1 flex flex-col min-w-0 md:transition-[padding] md:duration-200 ease-out ${
          sidebarCollapsed ? 'md:pl-[76px]' : 'md:pl-[256px]'
        }`}
      >
        <TopHeader
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenSearch={() => setSearchOpen(true)}
        />

        <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <motion.div
            key={activePage}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {renderPage()}
          </motion.div>
        </main>
      </div>

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <CelebrationBurst />
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <PlannerProvider>
        <PlannerShell />
        <OfflineIndicator />
      </PlannerProvider>
    </AuthProvider>
  );
}
