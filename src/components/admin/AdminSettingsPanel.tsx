import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  ShieldAlert,
  Trash2,
  UserCheck,
  Wrench,
} from 'lucide-react';
import type { EventSettingsDoc, EventStatus, TeamDoc } from '../../types';
import {
  adminAddAuthorizedEmail,
  adminRemoveAuthorizedEmail,
  adminResetAllTeamsProgress,
  adminSaveEventSettings,
  subscribeAuthorizedAdminEmails,
} from '../../lib/firestoreService';

interface AdminSettingsPanelProps {
  adminEmail: string;
  eventSettings: EventSettingsDoc;
  teams: TeamDoc[];
}

export function AdminSettingsPanel({
  adminEmail,
  eventSettings,
  teams,
}: AdminSettingsPanelProps) {
  const [status, setStatus] = useState<EventStatus>(eventSettings.status);
  const [maintenanceMode, setMaintenanceMode] = useState(eventSettings.maintenanceMode);
  const [teamLoginEnabled, setTeamLoginEnabled] = useState(eventSettings.teamLoginEnabled);
  const [participantAccessEnabled, setParticipantAccessEnabled] = useState(
    eventSettings.participantAccessEnabled
  );
  const [maintenanceMessage, setMaintenanceMessage] = useState(eventSettings.maintenanceMessage);
  const [eventTagline, setEventTagline] = useState(eventSettings.eventTagline);
  const [eventIntro, setEventIntro] = useState(eventSettings.eventIntro);
  const [synced, setSynced] = useState(false);

  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [showResetAllModal, setShowResetAllModal] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');
  const [resettingAll, setResettingAll] = useState(false);

  const [authorizedEmails, setAuthorizedEmails] = useState<
    Array<{ email: string; addedBy: string; role: string }>
  >([]);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [addingAdmin, setAddingAdmin] = useState(false);

  useEffect(() => {
    const unsub = subscribeAuthorizedAdminEmails(setAuthorizedEmails);
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!synced) {
      setStatus(eventSettings.status);
      setMaintenanceMode(eventSettings.maintenanceMode);
      setTeamLoginEnabled(eventSettings.teamLoginEnabled);
      setParticipantAccessEnabled(eventSettings.participantAccessEnabled);
      setMaintenanceMessage(eventSettings.maintenanceMessage);
      setEventTagline(eventSettings.eventTagline);
      setEventIntro(eventSettings.eventIntro);
      setSynced(true);
    }
  }, [eventSettings, synced]);

  const persist = async (
    next: Omit<EventSettingsDoc, 'updatedAt'>,
    confirmationMessage: string
  ) => {
    setSaving(true);
    setNotice(null);
    try {
      await adminSaveEventSettings(next);
      setStatus(next.status);
      setMaintenanceMode(next.maintenanceMode);
      setTeamLoginEnabled(next.teamLoginEnabled);
      setParticipantAccessEnabled(next.participantAccessEnabled);
      setNotice(confirmationMessage);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to update event settings.');
    } finally {
      setSaving(false);
    }
  };

  const buildPayload = (overrides: Partial<Omit<EventSettingsDoc, 'updatedAt'>> = {}) => ({
    status,
    maintenanceMode,
    teamLoginEnabled,
    participantAccessEnabled,
    maintenanceMessage,
    eventTagline,
    eventIntro,
    ...overrides,
  });

  const handleResetAll = async () => {
    if (resetConfirmText.trim() !== 'RESET ALL') return;
    setResettingAll(true);
    setNotice(null);
    try {
      await adminResetAllTeamsProgress(teams);
      setNotice(`Reset progress for all ${teams.length} teams cleanly.`);
      setShowResetAllModal(false);
      setResetConfirmText('');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to reset all teams.');
    } finally {
      setResettingAll(false);
    }
  };

  const handleAddAdminEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminEmail.trim()) return;
    setAddingAdmin(true);
    setNotice(null);
    try {
      await adminAddAuthorizedEmail(newAdminEmail, adminEmail);
      setNotice(`Authorized "${newAdminEmail.trim().toLowerCase()}" as an Event Administrator.`);
      setNewAdminEmail('');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not add administrator email.');
    } finally {
      setAddingAdmin(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#24364B]/10 pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9F7624] mb-1">
          Event Settings &amp; Temporary Hosting Controls
        </p>
        <h1 className="text-2xl font-bold text-[#24364B]">Lifecycle, Access &amp; Safety Controls</h1>
        <p className="text-xs text-[#24364B]/65 mt-1">
          Pausing, enabling maintenance mode, or disabling participant access preserves 100% of stored team, puzzle, and progress records.
        </p>
      </div>

      {notice && (
        <div className="px-4 py-3 rounded-lg bg-[#D6A84F]/15 border border-[#D6A84F] text-xs font-medium text-[#24364B]">
          {notice}
        </div>
      )}

      {/* Quick Operational Controls */}
      <div className="bg-white border border-[#24364B]/12 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#24364B]">Instant Event Lifecycle Controls</h2>
            <p className="text-xs text-[#24364B]/65 mt-0.5">
              Current state: <strong className="uppercase text-[#9F7624]">{status}</strong> ·
              Maintenance: <strong>{maintenanceMode ? 'ON' : 'OFF'}</strong> · Participant Access:{' '}
              <strong>{participantAccessEnabled ? 'ENABLED' : 'DISABLED'}</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              persist(
                buildPayload({
                  status: 'active',
                  maintenanceMode: false,
                  teamLoginEnabled: true,
                  participantAccessEnabled: true,
                }),
                'Event started and live for participants.'
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#24364B] text-[#F7F7F3] text-xs font-semibold hover:bg-[#1B2939] cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 text-[#D6A84F]" />
            Start / Resume Event
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() =>
              persist(
                buildPayload({ status: 'paused' }),
                'Event paused. All team progress remains safely stored in Firestore.'
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#24364B]/25 text-xs font-semibold text-[#24364B] hover:bg-[#24364B]/5 cursor-pointer"
          >
            <Pause className="w-3.5 h-3.5" />
            Pause Event
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() =>
              persist(
                buildPayload({ maintenanceMode: !maintenanceMode }),
                !maintenanceMode
                  ? 'Maintenance Mode enabled. Database records are preserved.'
                  : 'Maintenance Mode turned off.'
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#24364B]/25 text-xs font-semibold text-[#24364B] hover:bg-[#24364B]/5 cursor-pointer"
          >
            <Wrench className="w-3.5 h-3.5 text-[#9F7624]" />
            {maintenanceMode ? 'Disable Maintenance Mode' : 'Enable Maintenance Mode'}
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() =>
              persist(
                buildPayload({
                  participantAccessEnabled: false,
                  teamLoginEnabled: false,
                  status: 'ended',
                }),
                'Emergency shutdown activated: all participant access disabled with zero data deleted.'
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D6A84F] bg-[#D6A84F]/15 text-xs font-semibold text-[#24364B] hover:bg-[#D6A84F]/25 cursor-pointer"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            Emergency Disable Participant Access
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#24364B]/10">
          <label className="flex items-start gap-3 p-3.5 rounded-lg bg-[#F7F7F3] cursor-pointer">
            <input
              type="checkbox"
              checked={teamLoginEnabled}
              onChange={(e) => setTeamLoginEnabled(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-[#24364B]"
            />
            <div>
              <p className="text-xs font-semibold text-[#24364B]">Enable Team Login</p>
              <p className="text-[11px] text-[#24364B]/65 mt-0.5">
                Allow registered teams to sign in with their Team Name and Access Code.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 p-3.5 rounded-lg bg-[#F7F7F3] cursor-pointer">
            <input
              type="checkbox"
              checked={participantAccessEnabled}
              onChange={(e) => setParticipantAccessEnabled(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-[#24364B]"
            />
            <div>
              <p className="text-xs font-semibold text-[#24364B]">Enable Participant Access</p>
              <p className="text-[11px] text-[#24364B]/65 mt-0.5">
                When disabled, participants cannot open puzzles or submit answers (data preserved).
              </p>
            </div>
          </label>
        </div>
      </div>

      {/* Messaging & Draft / Publish */}
      <div className="bg-white border border-[#24364B]/12 rounded-xl p-6 space-y-4">
        <h2 className="text-sm font-semibold text-[#24364B]">Event Messaging &amp; Maintenance Copy</h2>

        <div>
          <label className="block text-xs font-medium text-[#24364B]/75 mb-1.5">
            Home Page Tagline
          </label>
          <input
            type="text"
            maxLength={200}
            value={eventTagline}
            onChange={(e) => setEventTagline(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 text-sm text-[#24364B]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#24364B]/75 mb-1.5">
            Home Page Introduction
          </label>
          <textarea
            rows={3}
            maxLength={1200}
            value={eventIntro}
            onChange={(e) => setEventIntro(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 text-sm text-[#24364B]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#24364B]/75 mb-1.5">
            Pause / Maintenance Banner Message
          </label>
          <textarea
            rows={2}
            maxLength={400}
            value={maintenanceMessage}
            onChange={(e) => setMaintenanceMessage(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 text-sm text-[#24364B]"
          />
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              persist(buildPayload({ status: 'draft' }), 'Saved event configuration as Draft.')
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#24364B]/25 text-xs font-semibold text-[#24364B] hover:bg-[#24364B]/5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Save as Draft
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => persist(buildPayload(), 'Published all event settings changes.')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#24364B] text-[#F7F7F3] text-xs font-semibold hover:bg-[#1B2939] cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-[#D6A84F]" />
            Publish Changes
          </button>
        </div>
      </div>

      {/* Authorized Administrators */}
      <div className="bg-white border border-[#24364B]/12 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-[#D6A84F]" />
          <h2 className="text-sm font-semibold text-[#24364B]">Authorized Administrators</h2>
        </div>
        <p className="text-xs text-[#24364B]/70 leading-relaxed">
          Super Admin <span className="font-mono text-[#24364B]">parthpise67@gmail.com</span> is always authorized. Add additional committee Google emails below so they can sign in to the Admin Dashboard.
        </p>

        <form onSubmit={handleAddAdminEmail} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="email"
            required
            value={newAdminEmail}
            onChange={(e) => setNewAdminEmail(e.target.value)}
            placeholder="committee.member@gmail.com"
            className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 text-sm text-[#24364B]"
          />
          <button
            type="submit"
            disabled={addingAdmin}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#24364B] text-[#F7F7F3] text-xs font-semibold hover:bg-[#1B2939] disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#D6A84F]" />
            {addingAdmin ? 'Adding...' : 'Authorize Email'}
          </button>
        </form>

        {authorizedEmails.length > 0 && (
          <div className="divide-y divide-[#24364B]/10 border border-[#24364B]/10 rounded-lg overflow-hidden">
            {authorizedEmails.map((entry) => (
              <div
                key={entry.email}
                className="px-4 py-2.5 bg-[#F7F7F3]/60 flex items-center justify-between gap-3 text-xs"
              >
                <span className="font-mono text-[#24364B]">{entry.email}</span>
                <button
                  type="button"
                  onClick={() => adminRemoveAuthorizedEmail(entry.email)}
                  className="inline-flex items-center gap-1 text-[#24364B]/70 hover:text-[#24364B] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Danger Zone: Reset All Teams Progress */}
      <div className="bg-white border border-[#24364B]/20 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#9F7624] shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm font-semibold text-[#24364B]">Reset All Team Progress</h2>
            <p className="text-xs text-[#24364B]/70 mt-0.5">
              Clears solved stages and final completion for all {teams.length} teams while keeping team names, access codes, puzzles, and story intact.
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={teams.length === 0}
          onClick={() => setShowResetAllModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#24364B] text-xs font-semibold text-[#24364B] hover:bg-[#24364B] hover:text-[#F7F7F3] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset All Progress
        </button>
      </div>

      {/* Temporary Live Deployment & Post-Event Takedown Guide */}
      <div className="bg-white border border-[#24364B]/12 rounded-xl p-6 space-y-3 text-xs text-[#24364B]/80 leading-relaxed">
        <h2 className="text-sm font-semibold text-[#24364B]">
          Temporary Event Deployment &amp; Post-Event Unpublish Guide
        </h2>
        <ol className="list-decimal pl-5 space-y-2">
          <li>
            <strong>Before the event:</strong> Upload all 5 original puzzle images in <em>Puzzle Manager</em>, configure all 6 passwords in <em>Password Manager</em>, author and publish <em>The Final Mystery</em>, and create your participating teams in <em>Team Management</em>.
          </li>
          <li>
            <strong>Publishing temporarily:</strong> Use AI Studio&apos;s <em>Deploy / Share App</em> option (or run <code className="font-mono bg-[#F7F7F3] px-1.5 py-0.5 rounded">npm run build &amp;&amp; npm start</code> on Cloud Run / Node 22) and share the public URL with teams.
          </li>
          <li>
            <strong>During breaks or emergencies:</strong> Click <em>Pause Event</em>, <em>Maintenance Mode</em>, or <em>Emergency Disable Participant Access</em> above. Cloud Firestore security rules immediately reject participant writes while preserving 100% of stored teams and progress.
          </li>
          <li>
            <strong>Removing public access after the event:</strong> First click <em>Emergency Disable Participant Access</em> so no further logins occur while keeping leaderboard records available to admins. To remove the public site completely, unpublish/delete the Cloud Run deployment from AI Studio or Google Cloud Console — your Firestore records remain safely archived until you choose to delete them.
          </li>
        </ol>
      </div>

      {showResetAllModal && (
        <div className="fixed inset-0 z-50 bg-[#24364B]/65 flex items-center justify-center p-4">
          <div className="bg-white border border-[#24364B]/15 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-[#24364B]">Confirm Reset All Team Progress</h3>
            <p className="text-xs text-[#24364B]/75 leading-relaxed">
              This resets progress for all {teams.length} teams back to Stage 1. Type{' '}
              <strong className="font-mono text-[#24364B]">RESET ALL</strong> below to confirm.
            </p>
            <input
              type="text"
              value={resetConfirmText}
              onChange={(e) => setResetConfirmText(e.target.value)}
              placeholder="Type RESET ALL"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 font-mono text-sm text-[#24364B]"
            />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowResetAllModal(false);
                  setResetConfirmText('');
                }}
                className="flex-1 py-2.5 rounded-lg border border-[#24364B]/20 text-xs font-semibold text-[#24364B] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={resetConfirmText.trim() !== 'RESET ALL' || resettingAll}
                onClick={handleResetAll}
                className="flex-1 py-2.5 rounded-lg bg-[#24364B] text-[#F7F7F3] text-xs font-semibold disabled:opacity-40 cursor-pointer"
              >
                {resettingAll ? 'Resetting...' : 'Reset All Teams'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
