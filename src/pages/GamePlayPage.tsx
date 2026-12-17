import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Lock,
  LogOut,
  PauseCircle,
  Send,
} from 'lucide-react';
import type {
  CountdownSettingsDoc,
  EventSettingsDoc,
  PuzzleStageDoc,
  StoryContentDoc,
  StoryImageDoc,
  TeamProgressDoc,
  TeamSession,
} from '../types';
import {
  loadPublishedStory,
  verifyAndUnlockFinalVictory,
  verifyAndUnlockPuzzle,
} from '../lib/firestoreService';
import { ZoomableImage } from '../components/ZoomableImage';
import { VictoryView } from '../components/VictoryView';

interface GamePlayPageProps {
  session: TeamSession;
  progress: TeamProgressDoc | null;
  puzzles: PuzzleStageDoc[];
  eventSettings: EventSettingsDoc;
  countdownSettings: CountdownSettingsDoc;
  onLogout: () => void;
}

export function GamePlayPage({
  session,
  progress,
  puzzles,
  eventSettings,
  countdownSettings,
  onLogout,
}: GamePlayPageProps) {
  const [answerInput, setAnswerInput] = useState('');
  const [finalInput, setFinalInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [unlockBanner, setUnlockBanner] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);

  const [storyLoading, setStoryLoading] = useState(false);
  const [storyContent, setStoryContent] = useState<StoryContentDoc | null>(null);
  const [storyImages, setStoryImages] = useState<StoryImageDoc[]>([]);

  const completedIds = progress?.completedStageIds || [];
  const nextStage = puzzles.find((stage) => !completedIds.includes(stage.stageId)) || null;
  const allPuzzlesCompleted = puzzles.length > 0 && !nextStage;
  const isFinalVictory = Boolean(progress?.finalCompleted);

  const totalSteps = puzzles.length + 1; // Puzzles + Final Mystery
  const completedSteps = isFinalVictory
    ? totalSteps
    : Math.min(puzzles.length, completedIds.filter((id) => puzzles.some((p) => p.stageId === id)).length);
  const progressPercent = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

  // Reset input & hint toggle whenever the active puzzle changes
  useEffect(() => {
    setAnswerInput('');
    setFeedbackError(null);
    setShowHint(false);
  }, [nextStage?.stageId]);

  // Fetch The Final Mystery ONLY once all puzzles are completed (strict stage gating)
  useEffect(() => {
    if (!allPuzzlesCompleted || isFinalVictory) return;
    let active = true;
    setStoryLoading(true);
    loadPublishedStory()
      .then((res) => {
        if (!active) return;
        setStoryContent(res.content);
        setStoryImages(res.images);
        setStoryLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setStoryContent(null);
        setStoryImages([]);
        setStoryLoading(false);
      });
    return () => {
      active = false;
    };
  }, [allPuzzlesCompleted, isFinalVictory]);

  const handlePuzzleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nextStage || !progress || submitting) return;
    setFeedbackError(null);

    if (!answerInput.trim()) {
      setFeedbackError('Incorrect password! Try again.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await verifyAndUnlockPuzzle(
        session.progressKey,
        progress,
        nextStage.stageId,
        answerInput
      );
      if (!result.success) {
        setFeedbackError(result.message || 'Incorrect password! Try again.');
      } else {
        setAnswerInput('');
        setUnlockBanner(`${nextStage.title} solved — unlocking next stage...`);
        window.setTimeout(() => setUnlockBanner(null), 2200);
      }
    } catch {
      setFeedbackError('Incorrect password! Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!progress || submitting) return;
    setFeedbackError(null);

    if (!finalInput.trim()) {
      setFeedbackError('Incorrect password! Try again.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await verifyAndUnlockFinalVictory(session.progressKey, finalInput);
      if (!result.success) {
        setFeedbackError(result.message || 'Incorrect password! Try again.');
      } else {
        setFinalInput('');
      }
    } catch {
      setFeedbackError('Incorrect password! Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Event-level or team-level access enforcement
  const isEventBlocked =
    eventSettings.maintenanceMode ||
    !eventSettings.participantAccessEnabled ||
    eventSettings.status !== 'active';

  const isTeamDisabled = progress && !progress.isActive;

  return (
    <div className="min-h-screen bg-[#F7F7F3] text-[#24364B] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#24364B] text-[#F7F7F3] border-b border-[#D6A84F]/25">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-sm sm:text-base font-bold tracking-tight whitespace-nowrap shrink-0">
              HITECH TREASURE HUNT 2027
            </span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden sm:flex items-center gap-2 text-xs text-[#F7F7F3]/80">
              <span className="font-semibold text-[#F7F7F3] truncate max-w-[160px]">
                {session.teamName}
              </span>
              <span aria-hidden="true" className="text-[#D6A84F]">·</span>
              <span className="font-mono tabular-nums text-[#D6A84F]">
                {progressPercent}%
              </span>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#F7F7F3]/20 text-xs font-medium text-[#F7F7F3] hover:bg-[#F7F7F3]/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Progress Indicator Bar */}
      <div className="bg-white border-b border-[#24364B]/10">
        <div className={`max-w-6xl mx-auto px-4 sm:px-8 ${isFinalVictory ? 'py-2' : 'py-3'}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5 text-xs">
            <span className="font-semibold text-[#24364B]">
              Team: {session.teamName}
            </span>
            <span className="font-mono tabular-nums text-[#24364B]/70">
              {isFinalVictory
                ? 'All Stages & Final Mystery Completed'
                : allPuzzlesCompleted
                  ? 'Final Stage · The Final Mystery'
                  : `Stage ${Math.min(completedIds.length + 1, puzzles.length)} of ${puzzles.length}`}
            </span>
          </div>

          <div className="h-1.5 w-full rounded-full bg-[#24364B]/10 overflow-hidden">
            <div
              className="h-full bg-[#D6A84F] transition-[width] duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Subtle unlock celebration banner */}
      <AnimatePresence>
        {unlockBanner && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="bg-[#D6A84F] text-[#24364B] px-5 py-3 text-center text-sm font-semibold"
          >
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              {unlockBanner}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main
        className={`flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 ${
          isFinalVictory ? 'py-3 sm:py-5 flex items-center justify-center' : 'py-5 sm:py-6'
        }`}
      >
        {isTeamDisabled ? (
          <div className="max-w-lg mx-auto bg-white border border-[#24364B]/15 rounded-2xl p-8 text-center">
            <Lock className="w-8 h-8 text-[#D6A84F] mx-auto mb-3" />
            <h1 className="text-xl font-bold text-[#24364B] mb-2">Team Account Deactivated</h1>
            <p className="text-sm text-[#24364B]/75 leading-relaxed mb-6">
              Your team account has been temporarily deactivated by the event administrator. All previously completed stages remain saved.
            </p>
            <button
              type="button"
              onClick={onLogout}
              className="px-5 py-2.5 rounded-lg bg-[#24364B] text-[#F7F7F3] text-sm font-medium cursor-pointer"
            >
              Return to Home
            </button>
          </div>
        ) : isEventBlocked ? (
          <div className="max-w-lg mx-auto bg-white border border-[#D6A84F] rounded-2xl p-8 text-center">
            <PauseCircle className="w-9 h-9 text-[#D6A84F] mx-auto mb-3" />
            <h1 className="text-xl font-bold text-[#24364B] mb-2">
              {eventSettings.maintenanceMode ? 'Maintenance Mode Active' : 'Event Temporarily Paused'}
            </h1>
            <p className="text-sm text-[#24364B]/75 leading-relaxed">
              {eventSettings.maintenanceMessage}
            </p>
          </div>
        ) : !progress ? (
          <div className="py-20 text-center text-sm text-[#24364B]/65">
            Loading your team&apos;s verified progress...
          </div>
        ) : isFinalVictory ? (
          <VictoryView teamName={session.teamName} settings={countdownSettings} />
        ) : puzzles.length === 0 ? (
          <div className="max-w-lg mx-auto bg-white border border-[#24364B]/12 rounded-2xl p-8 text-center">
            <h1 className="text-xl font-bold text-[#24364B] mb-2">Puzzles Being Configured</h1>
            <p className="text-sm text-[#24364B]/75">
              No active puzzle stages are currently published. Please wait for the event administrator to enable stages.
            </p>
          </div>
        ) : allPuzzlesCompleted ? (
          /* FINAL MYSTERY STORY */
          <motion.div
            key="final-mystery"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="max-w-3xl mx-auto"
          >
            <div className="bg-white border border-[#24364B]/12 rounded-2xl shadow-xs overflow-hidden">
              <div className="h-1.5 bg-[#D6A84F]" />

              <div className="px-6 py-8 sm:px-10 sm:py-10">
                <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#9F7624] mb-2">
                  All Five Stages Cleared · Final Chapter
                </p>
                <h1 className="text-3xl sm:text-4xl font-bold text-[#24364B] text-balance mb-2">
                  {storyContent?.title || 'THE FINAL MYSTERY'}
                </h1>
                {storyContent?.subtitle && (
                  <p className="text-sm sm:text-base text-[#24364B]/70 mb-8">
                    {storyContent.subtitle}
                  </p>
                )}

                {storyLoading ? (
                  <div className="py-12 text-center text-sm text-[#24364B]/65">
                    Unlocking The Final Mystery archive...
                  </div>
                ) : !storyContent ? (
                  <div className="p-6 rounded-xl bg-[#F7F7F3] border border-[#24364B]/12 text-sm text-[#24364B]/80 leading-relaxed mb-8">
                    The administrator has not published The Final Mystery narrative yet. Once published, the full story and images will appear here.
                  </div>
                ) : (
                  <div className="space-y-8 mb-10">
                    {storyContent.sections.map((section) => (
                      <article key={section.id} className="space-y-3">
                        {section.heading && (
                          <h2 className="text-xl font-semibold text-[#24364B] pt-2 border-t border-[#24364B]/10">
                            {section.heading}
                          </h2>
                        )}
                        <div className="text-[15px] sm:text-base text-[#24364B]/85 leading-[1.8] whitespace-pre-line">
                          {section.body}
                        </div>
                      </article>
                    ))}

                    {storyImages.length > 0 && (
                      <div className="space-y-6 pt-4 border-t border-[#24364B]/10">
                        <h3 className="text-sm font-semibold uppercase tracking-wider text-[#9F7624]">
                          Story Exhibits &amp; Visual Clues
                        </h3>
                        {storyImages.map((img, i) => (
                          <ZoomableImage
                            key={img.imageId}
                            assetId={img.imageAssetId}
                            imageUrl={img.imageUrl}
                            alt={img.caption || `Final Mystery Exhibit ${i + 1}`}
                            caption={img.caption || `Exhibit ${i + 1}`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Final Password Submission */}
                <div className="pt-8 border-t border-[#24364B]/15">
                  <h2 className="text-base sm:text-lg font-bold tracking-wide text-[#24364B] mb-2">
                    ENTER THE FINAL PASSWORD
                  </h2>
                  <p className="text-xs sm:text-sm text-[#24364B]/70 mb-5">
                    Deduce the final key from the mystery above to unlock the official Victory screen.
                  </p>

                  <form onSubmit={handleFinalSubmit} className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      value={finalInput}
                      onChange={(e) => setFinalInput(e.target.value)}
                      placeholder="Enter the final password"
                      maxLength={160}
                      disabled={submitting}
                      className="flex-1 px-4 py-3 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 text-sm text-[#24364B] focus:bg-white focus:border-[#24364B] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#24364B] text-[#F7F7F3] text-sm font-semibold tracking-wide hover:bg-[#1B2939] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Send className="w-4 h-4 text-[#D6A84F]" />
                      {submitting ? 'VERIFYING...' : 'SUBMIT FINAL PASSWORD'}
                    </button>
                  </form>

                  {feedbackError && (
                    <p role="alert" className="mt-3 text-sm font-medium text-[#24364B] bg-[#D6A84F]/20 border border-[#D6A84F] rounded-lg px-4 py-2.5">
                      {feedbackError}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        ) : nextStage ? (
          /* ACTIVE PUZZLE STAGE */
          <motion.div
            key={nextStage.stageId}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#9F7624] mb-1">
                  Stage {String(puzzles.findIndex((p) => p.stageId === nextStage.stageId) + 1).padStart(2, '0')} of{' '}
                  {String(puzzles.length).padStart(2, '0')}
                  {nextStage.subtitle ? ` · ${nextStage.subtitle}` : ''}
                </p>
                <h1 className="text-xl sm:text-2xl font-bold text-[#24364B]">
                  {nextStage.title}
                </h1>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Original Uploaded Puzzle Image (Auto-fits cleanly with zero scrolling) */}
              <div className="lg:col-span-8">
                <ZoomableImage
                  assetId={nextStage.imageAssetId}
                  imageUrl={nextStage.imageUrl}
                  alt={nextStage.title}
                  caption={`${nextStage.title} — Fits screen automatically. Use + or Fullscreen to inspect fine details.`}
                />
              </div>

              {/* Instructions, Optional Hint, and Answer Submission */}
              <div className="lg:col-span-4 space-y-4">
                <div className="bg-white border border-[#24364B]/12 rounded-xl p-5">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[#9F7624] mb-2">
                    Unlock Next Stage
                  </h2>
                  <p className="text-xs text-[#24364B]/70 mb-4 leading-relaxed">
                    Enter the verified answer for this puzzle. Passwords are validated securely on the backend.
                  </p>

                  <form onSubmit={handlePuzzleSubmit} className="space-y-3.5">
                    <div>
                      <label
                        htmlFor="stage-password"
                        className="block text-xs font-semibold text-[#24364B]/80 mb-1.5"
                      >
                        Stage Password
                      </label>
                      <input
                        id="stage-password"
                        type="text"
                        value={answerInput}
                        onChange={(e) => setAnswerInput(e.target.value)}
                        placeholder="Enter puzzle password"
                        maxLength={160}
                        disabled={submitting}
                        autoComplete="off"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 text-sm text-[#24364B] focus:bg-white focus:border-[#24364B] focus:outline-none"
                      />
                    </div>

                    {feedbackError && (
                      <div
                        role="alert"
                        className="px-3.5 py-2.5 rounded-lg bg-[#D6A84F]/20 border border-[#D6A84F] text-xs font-semibold text-[#24364B]"
                      >
                        {feedbackError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#24364B] text-[#F7F7F3] text-sm font-semibold tracking-wide hover:bg-[#1B2939] disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <Send className="w-4 h-4 text-[#D6A84F]" />
                      {submitting ? 'VERIFYING...' : 'SUBMIT ANSWER'}
                    </button>
                  </form>
                </div>

                <div className="bg-white border border-[#24364B]/12 rounded-xl p-5">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[#9F7624] mb-2">
                    Stage Instructions
                  </h2>
                  <p className="text-xs sm:text-sm text-[#24364B]/80 leading-relaxed whitespace-pre-line">
                    {nextStage.instructions || 'Study the puzzle image carefully and submit the decoded password to advance.'}
                  </p>

                  {nextStage.hintPublished && nextStage.hintText.trim() && (
                    <div className="mt-4 pt-4 border-t border-[#24364B]/10">
                      <button
                        type="button"
                        onClick={() => setShowHint((h) => !h)}
                        className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#24364B] hover:text-[#9F7624] transition-colors cursor-pointer"
                      >
                        <HelpCircle className="w-4 h-4 text-[#D6A84F]" />
                        <span>{showHint ? 'Hide Optional Hint' : 'Reveal Optional Hint'}</span>
                        {showHint ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>

                      {showHint && (
                        <div className="mt-3 p-3.5 rounded-lg bg-[#F7F7F3] border border-[#D6A84F]/50 text-xs sm:text-sm text-[#24364B]/85 leading-relaxed">
                          {nextStage.hintText}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        ) : null}
      </main>
    </div>
  );
}
