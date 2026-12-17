import { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CalendarClock, Sparkles } from 'lucide-react';
import type { CountdownSettingsDoc } from '../types';
import { DEFAULT_MARATHI_MESSAGE } from '../lib/firestoreService';

const VICTORY_CREST_IMAGE =
  '/assets/aistudio/WhatsApp_Image_2026-12-16_at_18.50.24_dcbff7c7.jpeg';

interface VictoryViewProps {
  teamName: string;
  settings: CountdownSettingsDoc;
  isPreview?: boolean;
}

interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isReached: boolean;
}

function computeTimeRemaining(targetDate: string, targetTime: string): TimeRemaining {
  const safeDate = targetDate || '2027-01-15';
  const safeTime = targetTime || '09:00';
  const targetMs = new Date(`${safeDate}T${safeTime}:00`).getTime();
  if (Number.isNaN(targetMs)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isReached: true };
  }
  const diff = targetMs - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isReached: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, isReached: false };
}

const SPARK_POSITIONS = [
  { x: -112, y: -56, delay: 0.15, size: 6 },
  { x: 114, y: -48, delay: 0.35, size: 7 },
  { x: -124, y: 28, delay: 0.55, size: 5 },
  { x: 126, y: 34, delay: 0.75, size: 6 },
  { x: -78, y: -102, delay: 0.45, size: 5 },
  { x: 82, y: -98, delay: 0.65, size: 5 },
];

export function VictoryView({ teamName, settings, isPreview = false }: VictoryViewProps) {
  const [remaining, setRemaining] = useState<TimeRemaining>(() =>
    computeTimeRemaining(settings.targetDate, settings.targetTime)
  );
  const [imgFailed, setImgFailed] = useState(false);
  const [replayKey, setReplayKey] = useState(0);
  const confettiFiredRef = useRef(false);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    setRemaining(computeTimeRemaining(settings.targetDate, settings.targetTime));
    const timer = window.setInterval(() => {
      setRemaining(computeTimeRemaining(settings.targetDate, settings.targetTime));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [settings.targetDate, settings.targetTime]);

  useEffect(() => {
    if (!settings.celebrationEnabled || shouldReduceMotion) return;
    if (confettiFiredRef.current && !isPreview && replayKey === 0) return;
    confettiFiredRef.current = true;

    const palette = ['#D6A84F', '#24364B', '#F7F7F3'];

    // Dual-cannon salute inspired by the Treasure Hunt crest
    confetti({
      particleCount: 45,
      angle: 60,
      spread: 58,
      origin: { x: 0.15, y: 0.65 },
      colors: palette,
      scalar: 0.95,
      disableForReducedMotion: true,
    });
    confetti({
      particleCount: 45,
      angle: 120,
      spread: 58,
      origin: { x: 0.85, y: 0.65 },
      colors: palette,
      scalar: 0.95,
      disableForReducedMotion: true,
    });

    const t1 = window.setTimeout(() => {
      confetti({
        particleCount: 65,
        spread: 88,
        origin: { x: 0.5, y: 0.45 },
        colors: palette,
        scalar: 0.9,
        disableForReducedMotion: true,
      });
    }, 420);

    const t2 = window.setTimeout(() => {
      confetti({
        particleCount: 35,
        angle: 70,
        spread: 55,
        origin: { x: 0.25, y: 0.7 },
        colors: palette,
        scalar: 0.85,
        disableForReducedMotion: true,
      });
      confetti({
        particleCount: 35,
        angle: 110,
        spread: 55,
        origin: { x: 0.75, y: 0.7 },
        colors: palette,
        scalar: 0.85,
        disableForReducedMotion: true,
      });
    }, 850);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [settings.celebrationEnabled, isPreview, replayKey, shouldReduceMotion]);

  const pad = (n: number) => String(n).padStart(2, '0');
  const endingMessage = settings.endingMessage?.trim() || DEFAULT_MARATHI_MESSAGE;
  const animateMotion = settings.celebrationEnabled && !shouldReduceMotion;

  const containerVariants = {
    hidden: { opacity: 0, y: 24, scale: 0.97 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.55,
        ease: [0.16, 1, 0.3, 1] as const,
        when: 'beforeChildren' as const,
        staggerChildren: 0.11,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 18 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
        ease: [0.16, 1, 0.3, 1] as const,
      },
    },
  };

  return (
    <motion.div
      key={replayKey}
      variants={containerVariants}
      initial={shouldReduceMotion ? false : 'hidden'}
      animate="visible"
      className="w-full max-w-5xl mx-auto"
    >
      <div className="relative bg-[#24364B] text-[#F7F7F3] rounded-2xl border border-[#D6A84F]/45 shadow-xl overflow-hidden">
        {/* Animated Gold Crown Bar */}
        <motion.div
          initial={shouldReduceMotion ? false : { scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          className="h-1.5 w-full bg-[#D6A84F] origin-center"
        />

        {/* Subtle Radial Ambient Depth (strictly Navy & Gold) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_25%_50%,rgba(214,168,79,0.16),transparent_60%)]"
        />

        <div className="relative px-4 py-4 sm:px-8 sm:py-6 lg:px-10 lg:py-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 sm:gap-6 lg:gap-9 items-center">
            {/* Left Column: Ceremonial Crest Reveal */}
            <div className="md:col-span-5 flex items-center justify-center">
              <motion.div
                variants={{
                  hidden: { opacity: 0, scale: 0.65, rotate: -6 },
                  visible: {
                    opacity: 1,
                    scale: 1,
                    rotate: 0,
                    transition: {
                      type: 'spring',
                      stiffness: 155,
                      damping: 16,
                      mass: 0.9,
                    },
                  },
                }}
                className="relative w-36 h-36 sm:w-48 sm:h-48 lg:w-60 lg:h-60 flex items-center justify-center"
              >
                {/* Pulsing Gold Aura Ring */}
                {animateMotion && (
                  <motion.div
                    aria-hidden="true"
                    animate={{ scale: [1, 1.07, 1], opacity: [0.35, 0.65, 0.35] }}
                    transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute inset-0 rounded-full border border-[#D6A84F]/45"
                  />
                )}

                {/* Slowly Rotating Segmented Orbital Gold Ring */}
                {animateMotion && (
                  <motion.div
                    aria-hidden="true"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
                    className="absolute -inset-2 sm:-inset-2.5 rounded-full border border-dashed border-[#D6A84F]/55"
                  />
                )}

                {/* Floating Golden Spark Accents */}
                {animateMotion &&
                  SPARK_POSITIONS.map((spark, i) => (
                    <motion.span
                      key={i}
                      aria-hidden="true"
                      initial={{ opacity: 0, scale: 0 }}
                      animate={{
                        opacity: [0, 0.95, 0],
                        scale: [0.4, 1.15, 0.4],
                        y: [spark.y, spark.y - 12, spark.y],
                      }}
                      transition={{
                        duration: 2.8,
                        delay: spark.delay,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                      style={{
                        left: '50%',
                        top: '50%',
                        x: spark.x,
                        width: spark.size,
                        height: spark.size,
                      }}
                      className="hidden sm:block absolute rounded-full bg-[#D6A84F]"
                    />
                  ))}

                {/* Main Circular Medallion Frame */}
                <motion.div
                  animate={animateMotion ? { y: [0, -5, 0] } : undefined}
                  transition={
                    animateMotion
                      ? { duration: 4, repeat: Infinity, ease: 'easeInOut' }
                      : undefined
                  }
                  whileHover={shouldReduceMotion ? undefined : { scale: 1.04 }}
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                  className="relative w-32 h-32 sm:w-44 sm:h-44 lg:w-56 lg:h-56 rounded-full p-1 sm:p-1.5 bg-gradient-to-b from-[#D6A84F] via-[#D6A84F]/70 to-[#9F7624] shadow-[0_14px_38px_rgba(0,0,0,0.45)] cursor-default"
                >
                  <div className="w-full h-full rounded-full overflow-hidden bg-[#F7F7F3] flex items-center justify-center">
                    {!imgFailed ? (
                      <img
                        src={VICTORY_CREST_IMAGE}
                        alt="HI-TECH TALENT EXPO 2027 Treasure Hunt Crest"
                        referrerPolicy="no-referrer"
                        onError={() => setImgFailed(true)}
                        className="w-full h-full object-cover scale-[1.01] select-none"
                      />
                    ) : (
                      <div className="p-4 text-center text-[#24364B]">
                        <Sparkles className="w-6 h-6 text-[#D6A84F] mx-auto mb-1.5" />
                        <p className="text-[11px] font-bold uppercase tracking-wider">
                          HI-TECH TALENT EXPO 2027
                        </p>
                      </div>
                    )}
                  </div>
                </motion.div>
              </motion.div>
            </div>

            {/* Right Column: Congratulations, Marathi Victory Message & Live Countdown */}
            <div className="md:col-span-7 text-center md:text-left">
              <motion.p
                variants={itemVariants}
                className="text-[10px] sm:text-xs font-semibold tracking-[0.2em] uppercase text-[#D6A84F] mb-1 sm:mb-2"
              >
                HITECH TREASURE HUNT 2027 · Final Mystery Completed
              </motion.p>

              <motion.div variants={itemVariants} className="mb-1.5 sm:mb-2.5">
                <p className="text-sm sm:text-base text-[#F7F7F3]/90">
                  Congratulations,{' '}
                  <span className="font-bold text-[#D6A84F] tracking-wide">{teamName}</span>!
                </p>
              </motion.div>

              <motion.h1
                variants={{
                  hidden: { opacity: 0, y: 16, filter: 'blur(6px)' },
                  visible: {
                    opacity: 1,
                    y: 0,
                    filter: 'blur(0px)',
                    transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] },
                  },
                }}
                lang="mr"
                className="text-xl sm:text-3xl lg:text-[2.1rem] font-semibold leading-snug text-[#F7F7F3] text-balance"
                style={{ fontFamily: 'var(--font-devanagari)' }}
              >
                {endingMessage}
              </motion.h1>

              <motion.div
                initial={shouldReduceMotion ? false : { scaleX: 0, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 1 }}
                transition={{ duration: 0.7, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="h-px w-full bg-[#F7F7F3]/15 my-3 sm:my-4 origin-left"
              />

              <motion.div variants={itemVariants}>
                <div className="inline-flex items-center gap-2 text-[11px] sm:text-xs text-[#D6A84F] tracking-wider uppercase mb-2 sm:mb-2.5">
                  <CalendarClock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>Countdown</span>
                </div>

                <div className="grid grid-cols-4 gap-2 sm:gap-3">
                  {[
                    { label: 'DAYS', value: pad(remaining.days) },
                    { label: 'HOURS', value: pad(remaining.hours) },
                    { label: 'MINUTES', value: pad(remaining.minutes) },
                    { label: 'SECONDS', value: pad(remaining.seconds) },
                  ].map((unit, idx) => (
                    <motion.div
                      key={unit.label}
                      initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.45,
                        delay: 0.35 + idx * 0.08,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="relative flex flex-col items-center"
                    >
                      <div className="w-full py-2 sm:py-3 px-1.5 sm:px-2 rounded-xl bg-[#1B2939] border border-[#D6A84F]/30 overflow-hidden text-center">
                        <AnimatePresence mode="popLayout" initial={false}>
                          <motion.span
                            key={unit.value}
                            initial={shouldReduceMotion ? false : { y: -10, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            exit={shouldReduceMotion ? undefined : { y: 10, opacity: 0 }}
                            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                            className="block font-mono tabular-nums text-lg sm:text-3xl font-semibold text-[#F7F7F3]"
                          >
                            {unit.value}
                          </motion.span>
                        </AnimatePresence>
                      </div>
                      <span className="mt-1 sm:mt-1.5 text-[9px] sm:text-[11px] font-medium tracking-widest text-[#D6A84F]">
                        {unit.label}
                      </span>
                      {idx < 3 && (
                        <span
                          aria-hidden="true"
                          className="hidden sm:block absolute -right-2 top-2.5 text-xl font-mono text-[#D6A84F]/60"
                        >
                          :
                        </span>
                      )}
                    </motion.div>
                  ))}
                </div>

                <div className="mt-2.5 sm:mt-4 flex flex-wrap items-center justify-center md:justify-between gap-2 sm:gap-3">
                  <p className="text-[11px] sm:text-xs font-mono tabular-nums text-[#F7F7F3]/65">
                    {remaining.isReached
                      ? 'Target time reached.'
                      : `Target Schedule: ${settings.targetDate} · ${settings.targetTime}`}
                  </p>

                  {settings.celebrationEnabled && !shouldReduceMotion && (
                    <button
                      type="button"
                      onClick={() => setReplayKey((k) => k + 1)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#D6A84F]/35 text-[11px] font-medium text-[#D6A84F] hover:bg-[#D6A84F]/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" />
                      Replay Celebration
                    </button>
                  )}
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
