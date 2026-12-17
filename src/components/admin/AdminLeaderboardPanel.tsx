import { useMemo } from 'react';
import { Trophy } from 'lucide-react';
import type { PuzzleStageDoc, TeamDoc, TeamProgressDoc } from '../../types';

interface AdminLeaderboardPanelProps {
  teams: TeamDoc[];
  progressList: TeamProgressDoc[];
  puzzles: PuzzleStageDoc[];
}

export function AdminLeaderboardPanel({
  teams,
  progressList,
  puzzles,
}: AdminLeaderboardPanelProps) {
  const enabledPuzzles = useMemo(() => puzzles.filter((p) => p.enabled), [puzzles]);
  const progressByTeamId = useMemo(
    () => new Map(progressList.map((p) => [p.teamId, p])),
    [progressList]
  );

  const ranked = useMemo(() => {
    return teams
      .map((team) => {
        const prog = progressByTeamId.get(team.teamId);
        const solvedCount = prog
          ? enabledPuzzles.filter((p) => prog.completedStageIds.includes(p.stageId)).length
          : 0;
        const completedAtMs = prog?.completedAt ? prog.completedAt.toMillis() : Number.MAX_SAFE_INTEGER;
        const updatedAtMs = prog?.updatedAt ? prog.updatedAt.toMillis() : Number.MAX_SAFE_INTEGER;
        const nextPuzzle = enabledPuzzles.find(
          (p) => !(prog?.completedStageIds || []).includes(p.stageId)
        );
        const currentStageLabel = prog?.finalCompleted
          ? 'Completed'
          : !nextPuzzle && enabledPuzzles.length > 0
            ? 'The Final Mystery'
            : nextPuzzle
              ? `Puzzle ${enabledPuzzles.indexOf(nextPuzzle) + 1}`
              : 'Not Started';

        return {
          team,
          prog,
          solvedCount,
          completedAtMs,
          updatedAtMs,
          currentStageLabel,
        };
      })
      .sort((a, b) => {
        const aFinal = a.prog?.finalCompleted ? 1 : 0;
        const bFinal = b.prog?.finalCompleted ? 1 : 0;
        if (aFinal !== bFinal) return bFinal - aFinal;
        if (aFinal === 1 && a.completedAtMs !== b.completedAtMs) {
          return a.completedAtMs - b.completedAtMs;
        }
        if (a.solvedCount !== b.solvedCount) return b.solvedCount - a.solvedCount;
        return a.updatedAtMs - b.updatedAtMs;
      });
  }, [teams, progressByTeamId, enabledPuzzles]);

  return (
    <div className="space-y-7">
      <div className="border-b border-[#24364B]/10 pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9F7624] mb-1">
          Admin-Only Leaderboard
        </p>
        <h1 className="text-2xl font-bold text-[#24364B]">Live Team Progress &amp; Rankings</h1>
        <p className="text-xs text-[#24364B]/65 mt-1">
          Visible exclusively to event administrators. No access codes or stage passwords are shown.
        </p>
      </div>

      <div className="bg-white border border-[#24364B]/12 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#24364B]/12 bg-[#F7F7F3]/75 text-xs font-semibold uppercase tracking-wider text-[#24364B]/70">
                <th className="py-3.5 px-4">Rank</th>
                <th className="py-3.5 px-4">Team Name</th>
                <th className="py-3.5 px-4">Current Stage</th>
                <th className="py-3.5 px-4">Completed Stages</th>
                <th className="py-3.5 px-4">Final Story</th>
                <th className="py-3.5 px-4">Overall Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#24364B]/10 text-sm">
              {ranked.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 px-4 text-center text-sm text-[#24364B]/60">
                    No teams have been created yet.
                  </td>
                </tr>
              ) : (
                ranked.map((row, idx) => (
                  <tr key={row.team.teamId} className="hover:bg-[#F7F7F3]/50">
                    <td className="py-3.5 px-4 font-mono tabular-nums font-bold text-[#24364B]">
                      <span className="inline-flex items-center gap-1.5">
                        {idx === 0 && row.prog?.finalCompleted && (
                          <Trophy className="w-4 h-4 text-[#D6A84F]" />
                        )}
                        #{idx + 1}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#24364B]">
                      {row.team.teamName}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#24364B]/80">
                      {row.currentStageLabel}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-[#24364B]">
                      {row.solvedCount} / {enabledPuzzles.length}
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {row.prog?.finalCompleted ? (
                        <span className="font-semibold text-[#9F7624]">Solved</span>
                      ) : row.solvedCount >= enabledPuzzles.length && enabledPuzzles.length > 0 ? (
                        <span className="text-[#24364B]">Unlocked</span>
                      ) : (
                        <span className="text-[#24364B]/45">Locked</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium">
                      {row.prog?.finalCompleted ? (
                        <span className="text-[#9F7624] font-semibold">Victory Achieved</span>
                      ) : !row.team.isActive ? (
                        <span className="text-[#24364B]/45">Disabled</span>
                      ) : row.solvedCount > 0 ? (
                        <span className="text-[#24364B]">In Progress</span>
                      ) : (
                        <span className="text-[#24364B]/60">Not Started</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
