import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import type { PuzzleStageDoc, TeamDoc, TeamProgressDoc } from '../../types';
import {
  adminCreateTeam,
  adminDeleteTeam,
  adminResetTeamProgress,
  adminToggleTeamActive,
  adminUpdateTeam,
} from '../../lib/firestoreService';
import { generateUniqueAccessCode } from '../../lib/crypto';

interface AdminTeamsPanelProps {
  teams: TeamDoc[];
  progressList: TeamProgressDoc[];
  puzzles: PuzzleStageDoc[];
}

export function AdminTeamsPanel({ teams, progressList, puzzles }: AdminTeamsPanelProps) {
  const [teamName, setTeamName] = useState('');
  const [accessCode, setAccessCode] = useState(() => generateUniqueAccessCode());
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'disabled' | 'completed'>('all');
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [editingTeam, setEditingTeam] = useState<TeamDoc | null>(null);
  const [editName, setEditName] = useState('');
  const [editCode, setEditCode] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [inspectTeamId, setInspectTeamId] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    type: 'reset' | 'delete';
    team: TeamDoc;
  } | null>(null);

  const enabledPuzzles = useMemo(() => puzzles.filter((p) => p.enabled), [puzzles]);
  const progressByTeamId = useMemo(
    () => new Map(progressList.map((p) => [p.teamId, p])),
    [progressList]
  );

  const filteredTeams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return teams.filter((team) => {
      if (q && !team.teamName.toLowerCase().includes(q)) return false;
      const prog = progressByTeamId.get(team.teamId);
      if (statusFilter === 'active' && !team.isActive) return false;
      if (statusFilter === 'disabled' && team.isActive) return false;
      if (statusFilter === 'completed' && !prog?.finalCompleted) return false;
      return true;
    });
  }, [teams, searchQuery, statusFilter, progressByTeamId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setCreating(true);
    try {
      await adminCreateTeam(teamName, accessCode, teams);
      setNotice({ type: 'ok', text: `Team "${teamName.trim()}" created successfully.` });
      setTeamName('');
      setAccessCode(generateUniqueAccessCode());
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not create team.',
      });
    } finally {
      setCreating(false);
    }
  };

  const handleCopyCode = async (team: TeamDoc) => {
    try {
      await navigator.clipboard.writeText(
        `Team Name: ${team.teamName}\nAccess Code: ${team.accessCode}`
      );
      setCopiedId(team.teamId);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setNotice({ type: 'err', text: 'Clipboard copy blocked by browser.' });
    }
  };

  const openEditModal = (team: TeamDoc) => {
    setEditingTeam(team);
    setEditName(team.teamName);
    setEditCode(team.accessCode);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTeam) return;
    setSavingEdit(true);
    setNotice(null);
    try {
      await adminUpdateTeam(editingTeam, editName, editCode, teams);
      setNotice({ type: 'ok', text: `Updated team "${editName.trim()}".` });
      setEditingTeam(null);
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to update team.',
      });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmExecute = async () => {
    if (!confirmAction) return;
    setNotice(null);
    try {
      if (confirmAction.type === 'reset') {
        await adminResetTeamProgress(confirmAction.team.progressKey);
        setNotice({
          type: 'ok',
          text: `Progress reset for team "${confirmAction.team.teamName}".`,
        });
      } else {
        await adminDeleteTeam(confirmAction.team);
        setNotice({
          type: 'ok',
          text: `Team "${confirmAction.team.teamName}" permanently deleted.`,
        });
      }
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Action failed.',
      });
    } finally {
      setConfirmAction(null);
    }
  };

  const inspectedTeam = teams.find((t) => t.teamId === inspectTeamId) || null;
  const inspectedProgress = inspectedTeam ? progressByTeamId.get(inspectedTeam.teamId) : null;

  return (
    <div className="space-y-7">
      <div className="border-b border-[#24364B]/10 pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9F7624] mb-1">
          Team Management
        </p>
        <h1 className="text-2xl font-bold text-[#24364B]">Registered Teams &amp; Access Codes</h1>
        <p className="text-xs text-[#24364B]/65 mt-1">
          Only teams created here can log in. Public self-registration is permanently disabled.
        </p>
      </div>

      {/* Create New Team Form */}
      <form
        onSubmit={handleCreate}
        className="bg-white border border-[#24364B]/12 rounded-xl p-5 sm:p-6"
      >
        <h2 className="text-sm font-semibold text-[#24364B] mb-4">Create New Team</h2>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-5">
            <label
              htmlFor="new-team-name"
              className="block text-xs font-medium text-[#24364B]/75 mb-1.5"
            >
              Team Name
            </label>
            <input
              id="new-team-name"
              type="text"
              required
              maxLength={80}
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder="e.g. Cipher Hawks"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 text-sm text-[#24364B] focus:bg-white focus:border-[#24364B] focus:outline-none"
            />
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor="new-team-code"
              className="block text-xs font-medium text-[#24364B]/75 mb-1.5"
            >
              Unique Access Code (Auto or Manual)
            </label>
            <div className="flex gap-2">
              <input
                id="new-team-code"
                type="text"
                required
                maxLength={64}
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value)}
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 font-mono text-sm text-[#24364B] focus:bg-white focus:border-[#24364B] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setAccessCode(generateUniqueAccessCode())}
                title="Generate new random access code"
                className="px-3 py-2.5 rounded-lg border border-[#24364B]/20 text-[#24364B] hover:bg-[#24364B]/5 cursor-pointer shrink-0"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="md:col-span-3">
            <button
              type="submit"
              disabled={creating}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#24364B] text-[#F7F7F3] text-sm font-semibold hover:bg-[#1B2939] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#D6A84F]" />
              {creating ? 'Creating...' : 'Add Team'}
            </button>
          </div>
        </div>

        {notice && (
          <div
            className={`mt-4 px-4 py-2.5 rounded-lg text-xs font-medium border ${
              notice.type === 'ok'
                ? 'bg-[#D6A84F]/15 border-[#D6A84F] text-[#24364B]'
                : 'bg-[#24364B]/6 border-[#24364B]/30 text-[#24364B]'
            }`}
          >
            {notice.text}
          </div>
        )}
      </form>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#24364B]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search teams by name..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-white border border-[#24364B]/18 text-sm text-[#24364B] focus:border-[#24364B] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-white border border-[#24364B]/12 rounded-lg self-start">
          {(['all', 'active', 'disabled', 'completed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer ${
                statusFilter === tab
                  ? 'bg-[#24364B] text-[#F7F7F3]'
                  : 'text-[#24364B]/70 hover:text-[#24364B]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Team Management Table */}
      <div className="bg-white border border-[#24364B]/12 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#24364B]/12 bg-[#F7F7F3]/75 text-xs font-semibold uppercase tracking-wider text-[#24364B]/70">
                <th className="py-3.5 px-4">Team Name</th>
                <th className="py-3.5 px-4">Access Code</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Progress</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#24364B]/10 text-sm">
              {filteredTeams.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 px-4 text-center text-sm text-[#24364B]/60">
                    {teams.length === 0
                      ? 'No teams registered yet. Use the form above to create your first team.'
                      : 'No teams match your current search or filter.'}
                  </td>
                </tr>
              ) : (
                filteredTeams.map((team) => {
                  const prog = progressByTeamId.get(team.teamId);
                  const solvedCount = prog
                    ? enabledPuzzles.filter((p) => prog.completedStageIds.includes(p.stageId)).length
                    : 0;
                  const revealed = Boolean(revealedIds[team.teamId]);
                  const maskedCode =
                    team.accessCode.length > 4
                      ? `${'•'.repeat(Math.min(8, team.accessCode.length - 2))}${team.accessCode.slice(-2)}`
                      : '••••••';

                  return (
                    <tr key={team.teamId} className="hover:bg-[#F7F7F3]/50 transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-[#24364B]">
                        <button
                          type="button"
                          onClick={() => setInspectTeamId(team.teamId)}
                          className="text-left hover:text-[#9F7624] underline-offset-2 hover:underline cursor-pointer"
                        >
                          {team.teamName}
                        </button>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="inline-flex items-center gap-2 font-mono text-xs tabular-nums">
                          <span className="text-[#24364B]">
                            {revealed ? team.accessCode : maskedCode}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedIds((prev) => ({
                                ...prev,
                                [team.teamId]: !prev[team.teamId],
                              }))
                            }
                            aria-label={revealed ? 'Mask code' : 'Reveal code'}
                            title={revealed ? 'Hide code' : 'Reveal code'}
                            className="p-1 text-[#24364B]/60 hover:text-[#24364B] cursor-pointer"
                          >
                            {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopyCode(team)}
                            aria-label="Copy team credentials"
                            title="Copy Team Name & Access Code"
                            className="p-1 text-[#24364B]/60 hover:text-[#9F7624] cursor-pointer"
                          >
                            {copiedId === team.teamId ? (
                              <Check className="w-3.5 h-3.5 text-[#9F7624]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-xs font-medium">
                        {team.isActive ? (
                          <span className="text-[#24364B]">Active</span>
                        ) : (
                          <span className="text-[#24364B]/50">Disabled</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-[#24364B]/80">
                        {prog?.finalCompleted ? (
                          <span className="font-semibold text-[#9F7624]">
                            Completed Hunt ({solvedCount}/{enabledPuzzles.length} + Final)
                          </span>
                        ) : (
                          <span>
                            {solvedCount}/{enabledPuzzles.length} Puzzles
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(team)}
                            title="Edit team name or code"
                            className="p-2 rounded-md text-[#24364B]/70 hover:text-[#24364B] hover:bg-[#24364B]/8 cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => adminToggleTeamActive(team, !team.isActive)}
                            title={team.isActive ? 'Deactivate team' : 'Activate team'}
                            className="p-2 rounded-md text-[#24364B]/70 hover:text-[#24364B] hover:bg-[#24364B]/8 cursor-pointer"
                          >
                            {team.isActive ? (
                              <UserX className="w-4 h-4" />
                            ) : (
                              <UserCheck className="w-4 h-4 text-[#9F7624]" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmAction({ type: 'reset', team })}
                            title="Reset team progress"
                            className="p-2 rounded-md text-[#24364B]/70 hover:text-[#9F7624] hover:bg-[#24364B]/8 cursor-pointer"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmAction({ type: 'delete', team })}
                            title="Delete team"
                            className="p-2 rounded-md text-[#24364B]/70 hover:text-[#24364B] hover:bg-[#24364B]/8 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Individual Team Progress Detail Modal */}
      {inspectedTeam && (
        <div className="fixed inset-0 z-50 bg-[#24364B]/60 flex items-center justify-center p-4">
          <div className="bg-white border border-[#24364B]/15 rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#24364B]">{inspectedTeam.teamName}</h3>
              <button
                type="button"
                onClick={() => setInspectTeamId(null)}
                className="p-1.5 text-[#24364B]/60 hover:text-[#24364B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#24364B]/65 mb-4">
              Status: {inspectedTeam.isActive ? 'Active' : 'Disabled'} · Final Mystery:{' '}
              {inspectedProgress?.finalCompleted ? 'Completed' : 'Pending'}
            </p>
            <div className="space-y-2 mb-5">
              {enabledPuzzles.map((stage, idx) => {
                const done = inspectedProgress?.completedStageIds.includes(stage.stageId);
                return (
                  <div
                    key={stage.stageId}
                    className="flex items-center justify-between py-2 px-3 rounded-lg bg-[#F7F7F3] text-xs"
                  >
                    <span className="font-medium text-[#24364B]">
                      {idx + 1}. {stage.title}
                    </span>
                    <span className={done ? 'font-semibold text-[#9F7624]' : 'text-[#24364B]/50'}>
                      {done ? 'Solved' : 'Locked / Pending'}
                    </span>
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setInspectTeamId(null)}
              className="w-full py-2.5 rounded-lg bg-[#24364B] text-[#F7F7F3] text-xs font-semibold cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Edit Team Modal */}
      {editingTeam && (
        <div className="fixed inset-0 z-50 bg-[#24364B]/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white border border-[#24364B]/15 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#24364B]">Edit Team</h3>
              <button
                type="button"
                onClick={() => setEditingTeam(null)}
                className="p-1.5 text-[#24364B]/60 hover:text-[#24364B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#24364B]/75 mb-1.5">
                Team Name
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 text-sm text-[#24364B]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#24364B]/75 mb-1.5">
                Access Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  maxLength={64}
                  value={editCode}
                  onChange={(e) => setEditCode(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 font-mono text-sm text-[#24364B]"
                />
                <button
                  type="button"
                  onClick={() => setEditCode(generateUniqueAccessCode())}
                  className="px-3 rounded-lg border border-[#24364B]/20 text-[#24364B] hover:bg-[#24364B]/5 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingTeam(null)}
                className="flex-1 py-2.5 rounded-lg border border-[#24364B]/20 text-xs font-semibold text-[#24364B] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="flex-1 py-2.5 rounded-lg bg-[#24364B] text-[#F7F7F3] text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                {savingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 bg-[#24364B]/60 flex items-center justify-center p-4">
          <div className="bg-white border border-[#24364B]/15 rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-[#24364B] mb-2">
              {confirmAction.type === 'reset' ? 'Reset Team Progress?' : 'Delete Team Permanently?'}
            </h3>
            <p className="text-sm text-[#24364B]/75 mb-6 leading-relaxed">
              {confirmAction.type === 'reset'
                ? `This will clear all completed puzzle stages and final mystery completion for "${confirmAction.team.teamName}" and return them to Puzzle 1.`
                : `This will permanently remove "${confirmAction.team.teamName}", revoke its access code, and delete its progress record.`}
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="flex-1 py-2.5 rounded-lg border border-[#24364B]/20 text-xs font-semibold text-[#24364B] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmExecute}
                className="flex-1 py-2.5 rounded-lg bg-[#24364B] text-[#F7F7F3] text-xs font-semibold cursor-pointer"
              >
                {confirmAction.type === 'reset' ? 'Confirm Reset' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
