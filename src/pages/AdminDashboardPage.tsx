import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  HelpCircle,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Puzzle,
  Settings,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import type {
  AdminSection,
  CountdownSettingsDoc,
  EventSettingsDoc,
  PuzzlePasswordMetaDoc,
  PuzzleStageDoc,
  StoryContentDoc,
  StoryImageDoc,
  TeamDoc,
  TeamProgressDoc,
} from '../types';
import {
  DEFAULT_STORY_CONTENT,
  initializeDefaultEventData,
  subscribeAdminStory,
  subscribeAllPuzzleStages,
  subscribeAllTeamProgress,
  subscribeAllTeams,
  subscribePasswordMeta,
} from '../lib/firestoreService';
import { AdminOverviewPanel } from '../components/admin/AdminOverviewPanel';
import { AdminTeamsPanel } from '../components/admin/AdminTeamsPanel';
import { AdminPuzzlesPanel } from '../components/admin/AdminPuzzlesPanel';
import { AdminPasswordsPanel } from '../components/admin/AdminPasswordsPanel';
import { AdminHintsPanel } from '../components/admin/AdminHintsPanel';
import { AdminStoryPanel } from '../components/admin/AdminStoryPanel';
import { AdminFinalScreenPanel } from '../components/admin/AdminFinalScreenPanel';
import { AdminLeaderboardPanel } from '../components/admin/AdminLeaderboardPanel';
import { AdminSettingsPanel } from '../components/admin/AdminSettingsPanel';

interface AdminDashboardPageProps {
  adminEmail: string;
  eventSettings: EventSettingsDoc;
  countdownSettings: CountdownSettingsDoc;
  onExitToSite: () => void;
  onAdminLogout: () => void;
}

const NAV_ITEMS: Array<{ id: AdminSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
  { id: 'teams', label: 'Team Management', icon: Users },
  { id: 'puzzles', label: 'Puzzle Manager', icon: Puzzle },
  { id: 'passwords', label: 'Password Manager', icon: KeyRound },
  { id: 'hints', label: 'Hint Manager', icon: HelpCircle },
  { id: 'story', label: 'Story Manager', icon: BookOpen },
  { id: 'final-screen', label: 'Final Screen', icon: Award },
  { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  { id: 'settings', label: 'Event Settings', icon: Settings },
];

export function AdminDashboardPage({
  adminEmail,
  eventSettings,
  countdownSettings,
  onExitToSite,
  onAdminLogout,
}: AdminDashboardPageProps) {
  const [section, setSection] = useState<AdminSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [teams, setTeams] = useState<TeamDoc[]>([]);
  const [progressList, setProgressList] = useState<TeamProgressDoc[]>([]);
  const [puzzles, setPuzzles] = useState<PuzzleStageDoc[]>([]);
  const [passwordMeta, setPasswordMeta] = useState<Record<string, PuzzlePasswordMetaDoc>>({});
  const [storyContent, setStoryContent] = useState<StoryContentDoc>({
    ...DEFAULT_STORY_CONTENT,
    updatedAt: null,
  });
  const [storyImages, setStoryImages] = useState<StoryImageDoc[]>([]);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let active = true;
    initializeDefaultEventData()
      .catch(() => {})
      .finally(() => {
        if (active) setInitializing(false);
      });

    const unsubTeams = subscribeAllTeams(setTeams);
    const unsubProgress = subscribeAllTeamProgress(setProgressList);
    const unsubPuzzles = subscribeAllPuzzleStages(setPuzzles);
    const unsubPasswords = subscribePasswordMeta(setPasswordMeta);
    const unsubStory = subscribeAdminStory(setStoryContent, setStoryImages);

    return () => {
      active = false;
      unsubTeams();
      unsubProgress();
      unsubPuzzles();
      unsubPasswords();
      unsubStory();
    };
  }, []);

  const currentNav = NAV_ITEMS.find((n) => n.id === section) || NAV_ITEMS[0];

  const selectSection = (next: AdminSection) => {
    setSection(next);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F7F7F3] text-[#24364B] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-[#24364B] text-[#F7F7F3] border-r border-[#D6A84F]/20 sticky top-0 h-screen">
        <div className="px-6 py-5 border-b border-[#F7F7F3]/10">
          <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#D6A84F]">
            HITECH COMPUTER
          </p>
          <p className="text-sm font-bold text-[#F7F7F3] mt-0.5">
            Treasure Hunt 2027
          </p>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectSection(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#D6A84F] text-[#24364B] font-semibold'
                    : 'text-[#F7F7F3]/80 hover:bg-[#F7F7F3]/10 hover:text-[#F7F7F3]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#F7F7F3]/10 space-y-2.5">
          <p className="text-[11px] text-[#F7F7F3]/65 truncate" title={adminEmail}>
            {adminEmail}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onExitToSite}
              className="flex-1 py-2 px-2.5 rounded-md border border-[#F7F7F3]/20 text-xs font-medium text-[#F7F7F3] hover:bg-[#F7F7F3]/10 cursor-pointer"
            >
              View Site
            </button>
            <button
              type="button"
              onClick={onAdminLogout}
              className="inline-flex items-center justify-center gap-1 py-2 px-2.5 rounded-md bg-[#F7F7F3]/10 text-xs font-medium text-[#F7F7F3] hover:bg-[#F7F7F3]/20 cursor-pointer"
              title="Log out"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 bg-[#24364B] text-[#F7F7F3] flex flex-col h-full shadow-2xl">
            <div className="px-5 py-4 border-b border-[#F7F7F3]/10 flex items-center justify-between">
              <span className="text-sm font-bold text-[#F7F7F3]">Admin Console</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-[#F7F7F3]/80 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectSection(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium cursor-pointer ${
                      active
                        ? 'bg-[#D6A84F] text-[#24364B] font-semibold'
                        : 'text-[#F7F7F3]/80 hover:bg-[#F7F7F3]/10'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#F7F7F3]/10 flex gap-2">
              <button
                type="button"
                onClick={onExitToSite}
                className="flex-1 py-2 rounded-md border border-[#F7F7F3]/20 text-xs font-medium"
              >
                View Site
              </button>
              <button
                type="button"
                onClick={onAdminLogout}
                className="flex-1 py-2 rounded-md bg-[#F7F7F3]/10 text-xs font-medium"
              >
                Logout
              </button>
            </div>
          </div>
          <div
            className="flex-1 bg-[#24364B]/50"
            onClick={() => setMobileMenuOpen(false)}
          />
        </div>
      )}

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 bg-white border-b border-[#24364B]/10 h-14 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open admin navigation"
              className="lg:hidden p-2 rounded-md text-[#24364B] hover:bg-[#24364B]/5 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs text-[#24364B]/60 truncate">
              <span>Admin</span>
              <span className="mx-2" aria-hidden="true">/</span>
              <span className="font-semibold text-[#24364B]">{currentNav.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onExitToSite}
              className="text-xs font-medium text-[#24364B]/75 hover:text-[#24364B] whitespace-nowrap cursor-pointer"
            >
              Public Site
            </button>
            <button
              type="button"
              onClick={onAdminLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#24364B]/20 text-xs font-semibold text-[#24364B] hover:bg-[#24364B] hover:text-[#F7F7F3] transition-colors whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-7 sm:py-9">
          {initializing ? (
            <div className="py-20 text-center text-sm text-[#24364B]/65">
              Initializing HITECH TREASURE HUNT 2027 database workspace...
            </div>
          ) : section === 'overview' ? (
            <AdminOverviewPanel
              teams={teams}
              progressList={progressList}
              puzzles={puzzles}
              passwordMeta={passwordMeta}
              storyContent={storyContent}
              eventSettings={eventSettings}
              onNavigate={selectSection}
            />
          ) : section === 'teams' ? (
            <AdminTeamsPanel
              teams={teams}
              progressList={progressList}
              puzzles={puzzles}
            />
          ) : section === 'puzzles' ? (
            <AdminPuzzlesPanel puzzles={puzzles} />
          ) : section === 'passwords' ? (
            <AdminPasswordsPanel puzzles={puzzles} passwordMeta={passwordMeta} />
          ) : section === 'hints' ? (
            <AdminHintsPanel puzzles={puzzles} />
          ) : section === 'story' ? (
            <AdminStoryPanel
              storyContent={storyContent}
              storyImages={storyImages}
            />
          ) : section === 'final-screen' ? (
            <AdminFinalScreenPanel countdownSettings={countdownSettings} />
          ) : section === 'leaderboard' ? (
            <AdminLeaderboardPanel
              teams={teams}
              progressList={progressList}
              puzzles={puzzles}
            />
          ) : (
            <AdminSettingsPanel
              adminEmail={adminEmail}
              eventSettings={eventSettings}
              teams={teams}
            />
          )}
        </main>
      </div>
    </div>
  );
}
