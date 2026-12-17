import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import type { EventSettingsDoc, TeamProgressDoc, TeamSession } from '../types';
import { loginTeam } from '../lib/firestoreService';

interface TeamLoginPageProps {
  eventSettings: EventSettingsDoc;
  onBackHome: () => void;
  onOpenAdmin: () => void;
  onLoginSuccess: (session: TeamSession, progress: TeamProgressDoc) => void;
}

export function TeamLoginPage({
  eventSettings,
  onBackHome,
  onOpenAdmin,
  onLoginSuccess,
}: TeamLoginPageProps) {
  const [teamName, setTeamName] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isBlocked =
    eventSettings.maintenanceMode ||
    !eventSettings.teamLoginEnabled ||
    !eventSettings.participantAccessEnabled ||
    eventSettings.status !== 'active';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!teamName.trim() || !accessCode.trim()) {
      setError('Invalid Team Name or Access Code.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await loginTeam(teamName, accessCode);
      onLoginSuccess(result.session, result.progress);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid Team Name or Access Code.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F7F3] text-[#24364B] flex flex-col">
      <header className="bg-[#F7F7F3] border-b border-[#24364B]/10">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#24364B]/80 hover:text-[#24364B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Home
          </button>

          <span className="text-sm font-bold tracking-tight text-[#24364B] hidden sm:inline whitespace-nowrap">
            HITECH TREASURE HUNT 2027
          </span>

          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#24364B] hover:text-[#9F7624] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            Admin Login
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-5 py-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-md"
        >
          <div className="bg-white border border-[#24364B]/12 rounded-2xl shadow-xs overflow-hidden">
            <div className="h-1.5 bg-[#D6A84F]" />

            <div className="p-7 sm:p-9">
              <div className="mb-7">
                <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#9F7624] mb-2">
                  Authorized Participant Access
                </p>
                <h1 className="text-2xl font-bold text-[#24364B] mb-1.5">Team Login</h1>
                <p className="text-sm text-[#24364B]/70 leading-relaxed">
                  Enter the Team Name and Access Code provided by the event administrator.
                </p>
              </div>

              {isBlocked && (
                <div className="mb-6 p-4 rounded-xl bg-[#F7F7F3] border border-[#D6A84F] text-sm text-[#24364B]">
                  <p className="font-semibold mb-1">Team Login Currently Unavailable</p>
                  <p className="text-xs text-[#24364B]/75 leading-relaxed">
                    {eventSettings.maintenanceMode
                      ? eventSettings.maintenanceMessage
                      : 'The event administrator has temporarily paused team access.'}
                  </p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                <div>
                  <label
                    htmlFor="team-name"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#24364B]/80 mb-2"
                  >
                    Team Name
                  </label>
                  <input
                    id="team-name"
                    type="text"
                    autoComplete="username"
                    maxLength={80}
                    required
                    disabled={submitting || isBlocked}
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    placeholder="Enter your official Team Name"
                    className="w-full px-4 py-3 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 text-sm text-[#24364B] placeholder:text-[#24364B]/40 focus:bg-white focus:border-[#24364B] focus:outline-none transition-colors disabled:opacity-60"
                  />
                </div>

                <div>
                  <label
                    htmlFor="access-code"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#24364B]/80 mb-2"
                  >
                    Team Access Code
                  </label>
                  <div className="relative">
                    <input
                      id="access-code"
                      type={showCode ? 'text' : 'password'}
                      autoComplete="current-password"
                      maxLength={64}
                      required
                      disabled={submitting || isBlocked}
                      value={accessCode}
                      onChange={(e) => setAccessCode(e.target.value)}
                      placeholder="Enter your unique Access Code"
                      className="w-full pl-4 pr-11 py-3 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 font-mono text-sm text-[#24364B] placeholder:font-sans placeholder:text-[#24364B]/40 focus:bg-white focus:border-[#24364B] focus:outline-none transition-colors disabled:opacity-60"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCode((s) => !s)}
                      aria-label={showCode ? 'Hide access code' : 'Show access code'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#24364B]/60 hover:text-[#24364B] cursor-pointer"
                    >
                      {showCode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-lg bg-[#24364B]/6 border border-[#24364B]/25 text-xs font-medium text-[#24364B]"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || isBlocked}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-[#24364B] text-[#F7F7F3] text-sm font-semibold tracking-wide hover:bg-[#1B2939] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <KeyRound className="w-4 h-4 text-[#D6A84F]" />
                  {submitting ? 'VERIFYING CREDENTIALS...' : 'LOGIN & START'}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-[#24364B]/10 flex items-start gap-2.5 text-xs text-[#24364B]/65">
                <Lock className="w-4 h-4 text-[#D6A84F] shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  Public signup is disabled. Only teams registered by the HITECH COMPUTER administrator can participate.
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
