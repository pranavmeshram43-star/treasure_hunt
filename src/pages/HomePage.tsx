import { motion } from 'motion/react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import type { EventSettingsDoc, TeamSession } from '../types';

interface HomePageProps {
  eventSettings: EventSettingsDoc;
  activeTeam: TeamSession | null;
  onStartHunt: () => void;
  onResumeHunt: () => void;
  onOpenAdmin: () => void;
}

export function HomePage({
  eventSettings,
  activeTeam,
  onStartHunt,
  onResumeHunt,
  onOpenAdmin,
}: HomePageProps) {
  const isPausedOrMaintenance =
    eventSettings.maintenanceMode ||
    !eventSettings.participantAccessEnabled ||
    eventSettings.status !== 'active';

  return (
    <div className="min-h-screen bg-[#F7F7F3] text-[#24364B] flex flex-col">
      {/* Top Bar Contract: 3 clean single-line zones */}
      <header className="sticky top-0 z-30 bg-[#F7F7F3]/95 backdrop-blur-xs border-b border-[#24364B]/10">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-base sm:text-lg font-bold tracking-tight text-[#24364B] whitespace-nowrap shrink-0"
          >
            HITECH COMPUTER
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#24364B]/75">
            <a href="#overview" className="hover:text-[#24364B] transition-colors whitespace-nowrap shrink-0">
              Overview
            </a>
            <a href="#stages" className="hover:text-[#24364B] transition-colors whitespace-nowrap shrink-0">
              Hunt Format
            </a>
            <a href="#guidelines" className="hover:text-[#24364B] transition-colors whitespace-nowrap shrink-0">
              Guidelines
            </a>
          </nav>

          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-[#24364B] border border-[#24364B]/25 rounded-lg hover:bg-[#24364B] hover:text-[#F7F7F3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            Admin Login
          </button>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section id="overview" className="max-w-6xl mx-auto px-5 sm:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7 flex flex-col justify-center"
            >
              <p className="text-xs sm:text-sm font-semibold tracking-[0.2em] uppercase text-[#9F7624] mb-4">
                HITECH COMPUTER PRESENTS
              </p>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-bold tracking-tight leading-[1.1] text-[#24364B] text-balance mb-5">
                HITECH TREASURE HUNT 2027
              </h1>

              <p className="text-lg sm:text-xl font-medium text-[#24364B]/90 italic mb-6">
                &ldquo;{eventSettings.eventTagline || 'Every Clue Has a Secret. Every Secret Has an Answer.'}&rdquo;
              </p>

              <p className="text-sm sm:text-base text-[#24364B]/75 leading-relaxed max-w-xl mb-8">
                {eventSettings.eventIntro}
              </p>

              {isPausedOrMaintenance && (
                <div className="mb-7 p-4 rounded-xl bg-white border border-[#D6A84F] text-sm text-[#24364B]">
                  <p className="font-semibold mb-1">
                    {eventSettings.maintenanceMode
                      ? 'Event Notice: Maintenance Mode Active'
                      : 'Event Notice: Access Temporarily Paused'}
                  </p>
                  <p className="text-[#24364B]/75 leading-relaxed">
                    {eventSettings.maintenanceMessage}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-4">
                {activeTeam ? (
                  <>
                    <button
                      type="button"
                      onClick={onResumeHunt}
                      className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#24364B] text-[#F7F7F3] text-sm font-semibold tracking-wide rounded-lg hover:bg-[#1B2939] transition-colors shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      RESUME AS {activeTeam.teamName.toUpperCase()}
                      <ArrowRight className="w-4 h-4 text-[#D6A84F]" />
                    </button>
                    <button
                      type="button"
                      onClick={onStartHunt}
                      className="px-5 py-3.5 text-sm font-medium text-[#24364B] border border-[#24364B]/20 rounded-lg hover:bg-[#24364B]/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Switch Team
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={onStartHunt}
                    className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#24364B] text-[#F7F7F3] text-sm font-semibold tracking-wide rounded-lg hover:bg-[#1B2939] transition-colors shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    START TREASURE HUNT
                    <ArrowRight className="w-4 h-4 text-[#D6A84F]" />
                  </button>
                )}
              </div>

              <div className="mt-8 pt-6 border-t border-[#24364B]/12 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#24364B]/65">
                <span>Official College Event</span>
                <span aria-hidden="true">·</span>
                <span>Admin-Verified Team Access Only</span>
                <span aria-hidden="true">·</span>
                <span>Five Sequential Puzzles &amp; Final Mystery</span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5 flex flex-col"
            >
              <div className="flex-1 bg-white border border-[#24364B]/12 rounded-2xl overflow-hidden shadow-xs flex flex-col">
                <div className="flex-1 min-h-[280px] bg-white p-4 sm:p-6 flex items-center justify-center">
                  <img
                    src="/assets/aistudio/WhatsApp_Image_2026-12-16_at_18.50.24_dcbff7c7.jpeg"
                    alt="HI-TECH TALENT EXPO - 2027 Treasure Hunt official crest by HITECH COMPUTER"
                    referrerPolicy="no-referrer"
                    className="w-full max-w-[360px] aspect-square object-contain mx-auto select-none"
                  />
                </div>
                <div className="px-5 py-4 bg-white border-t border-[#24364B]/10 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#24364B]">Edition 2027</p>
                    <p className="text-xs text-[#24364B]/60">Official Digital Cipher Challenge</p>
                  </div>
                  <span className="text-xs font-mono tabular-nums font-semibold text-[#9F7624]">
                    05 STAGES + FINALE
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Event Structure */}
        <section id="stages" className="border-t border-[#24364B]/10 bg-white">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#9F7624] mb-2">
                Competition Architecture
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#24364B] text-balance">
                How the Treasure Hunt Works
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-10">
              <div className="pt-5 border-t-2 border-[#D6A84F]">
                <p className="text-xs font-mono font-semibold text-[#9F7624] mb-2">01</p>
                <h3 className="text-lg font-semibold text-[#24364B] mb-2">
                  Team Credential Verification
                </h3>
                <p className="text-sm text-[#24364B]/75 leading-relaxed">
                  There is no public registration. Participating teams log in exclusively with the unique Team Name and Access Code issued by the event administrator.
                </p>
              </div>

              <div className="pt-5 border-t-2 border-[#24364B]/20">
                <p className="text-xs font-mono font-semibold text-[#9F7624] mb-2">02</p>
                <h3 className="text-lg font-semibold text-[#24364B] mb-2">
                  Five Sequential Cipher Stages
                </h3>
                <p className="text-sm text-[#24364B]/75 leading-relaxed">
                  Solve four Direction-Based Letter Grids and one Sudoku Logic Puzzle in strict sequence. Each verified password unlocks the next stage independently for your team.
                </p>
              </div>

              <div className="pt-5 border-t-2 border-[#24364B]/20">
                <p className="text-xs font-mono font-semibold text-[#9F7624] mb-2">03</p>
                <h3 className="text-lg font-semibold text-[#24364B] mb-2">
                  The Final Mystery &amp; Victory
                </h3>
                <p className="text-sm text-[#24364B]/75 leading-relaxed">
                  Completing Puzzle 5 reveals The Final Mystery dossier. Deduce and submit the final key to reach the official Victory screen and live event countdown.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Guidelines */}
        <section id="guidelines" className="border-t border-[#24364B]/10 bg-[#F7F7F3]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-4">
                <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#9F7624] mb-2">
                  Fair Play &amp; Integrity
                </p>
                <h2 className="text-2xl font-bold text-[#24364B]">Participant Guidelines</h2>
              </div>
              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm text-[#24364B]/80 leading-relaxed">
                <div>
                  <p className="font-semibold text-[#24364B] mb-1">Independent Team Progress</p>
                  <p>
                    Your team&apos;s unlocked stages are saved securely in real time. Refreshing or reopening the page automatically resumes where your team left off.
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-[#24364B] mb-1">Confidential Access Codes</p>
                  <p>
                    Do not share your team access code or unlocked stage passwords with other teams. Administrators monitor progress across all participating teams.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#24364B]/12 bg-[#24364B] text-[#F7F7F3]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#F7F7F3]/75">
          <span>© 2027 HITECH COMPUTER · HITECH TREASURE HUNT 2027</span>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="text-[#D6A84F] hover:underline font-medium cursor-pointer"
          >
            Event Committee Admin Login
          </button>
        </div>
      </footer>
    </div>
  );
}
