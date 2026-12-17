import { motion } from 'motion/react';
import { ArrowRight, Compass, LogOut } from 'lucide-react';
import type { TeamProgressDoc, TeamSession } from '../types';

interface TeamWelcomePageProps {
  session: TeamSession;
  progress: TeamProgressDoc | null;
  totalStages: number;
  onEnterHunt: () => void;
  onLogout: () => void;
}

export function TeamWelcomePage({
  session,
  progress,
  totalStages,
  onEnterHunt,
  onLogout,
}: TeamWelcomePageProps) {
  const completedCount = progress?.completedStageIds?.length || 0;
  const hasStarted = completedCount > 0 || progress?.finalCompleted;

  return (
    <div className="min-h-screen bg-[#F7F7F3] text-[#24364B] flex flex-col">
      <header className="border-b border-[#24364B]/10 bg-[#F7F7F3]">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <span className="text-sm sm:text-base font-bold tracking-tight text-[#24364B] whitespace-nowrap">
            HITECH TREASURE HUNT 2027
          </span>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#24364B]/75 hover:text-[#24364B] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-5 py-12">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-xl bg-white border border-[#24364B]/12 rounded-2xl shadow-xs overflow-hidden text-center"
        >
          <div className="h-1.5 bg-[#D6A84F]" />

          <div className="px-7 py-12 sm:px-12 sm:py-14">
            <div className="w-14 h-14 mx-auto mb-6 rounded-full bg-[#24364B] text-[#D6A84F] flex items-center justify-center">
              <Compass className="w-7 h-7" />
            </div>

            <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#9F7624] mb-3">
              Team Session Verified
            </p>

            <h1 className="text-3xl sm:text-4xl font-bold text-[#24364B] text-balance mb-4">
              Welcome, {session.teamName}!
            </h1>

            <p className="text-sm text-[#24364B]/75 max-w-md mx-auto leading-relaxed mb-8">
              {progress?.finalCompleted
                ? 'Your team has completed all stages and solved The Final Mystery. Return to view your official Victory screen and live countdown.'
                : hasStarted
                  ? `Your previous progress (${completedCount} of ${totalStages} stages completed) is saved and ready to resume.`
                  : 'Your team is ready to begin at Puzzle 1. Solve each stage in order to unlock the next puzzle and reveal The Final Mystery.'}
            </p>

            <button
              type="button"
              onClick={onEnterHunt}
              className="inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-lg bg-[#24364B] text-[#F7F7F3] text-sm font-semibold tracking-wider hover:bg-[#1B2939] transition-colors shadow-xs cursor-pointer"
            >
              START YOUR TREASURE HUNT
              <ArrowRight className="w-4 h-4 text-[#D6A84F]" />
            </button>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
