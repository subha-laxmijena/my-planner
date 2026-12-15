import React, { useState } from 'react';
import { motion } from 'motion/react';
import { PlannerProvider, usePlanner } from './context/PlannerContext';
import { Sidebar } from './components/layout/Sidebar';
import { TopHeader } from './components/layout/TopHeader';
import { GlobalSearchModal } from './components/layout/GlobalSearchModal';
import { Onboarding } from './components/layout/Onboarding';
import { CelebrationBurst } from './components/ui/CelebrationBurst';
import { OfflineIndicator } from './components/ui/OfflineIndicator';

import { HomeDashboard } from './pages/HomeDashboard';
import { GoalsPage } from './pages/GoalsPage';
import { DailyPlannerPage } from './pages/DailyPlannerPage';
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
  const { data, activePage } = usePlanner();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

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
    <PlannerProvider>
      <PlannerShell />
      <OfflineIndicator />
    </PlannerProvider>
  );
}
