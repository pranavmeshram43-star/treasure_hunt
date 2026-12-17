import { ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import type {
  AdminSection,
  EventSettingsDoc,
  PuzzlePasswordMetaDoc,
  PuzzleStageDoc,
  StoryContentDoc,
  TeamDoc,
  TeamProgressDoc,
} from '../../types';

interface AdminOverviewPanelProps {
  teams: TeamDoc[];
  progressList: TeamProgressDoc[];
  puzzles: PuzzleStageDoc[];
  passwordMeta: Record<string, PuzzlePasswordMetaDoc>;
  storyContent: StoryContentDoc;
  eventSettings: EventSettingsDoc;
  onNavigate: (section: AdminSection) => void;
}

export function AdminOverviewPanel({
  teams,
  progressList,
  puzzles,
  passwordMeta,
  storyContent,
  eventSettings,
  onNavigate,
}: AdminOverviewPanelProps) {
  const enabledPuzzles = puzzles.filter((p) => p.enabled);
  const progressByTeamId = new Map(progressList.map((p) => [p.teamId, p]));

  const totalTeams = teams.length;
  const activeTeams = teams.filter((t) => t.isActive).length;
  const disabledTeams = teams.filter((t) => !t.isActive).length;

  let playingCount = 0;
  let allPuzzlesCount = 0;
  let finalCompletedCount = 0;

  teams.forEach((team) => {
    const prog = progressByTeamId.get(team.teamId);
    if (!prog) return;
    const solvedEnabled = enabledPuzzles.filter((p) =>
      prog.completedStageIds.includes(p.stageId)
    ).length;
    if (prog.finalCompleted) {
      finalCompletedCount += 1;
      allPuzzlesCount += 1;
    } else if (enabledPuzzles.length > 0 && solvedEnabled >= enabledPuzzles.length) {
      allPuzzlesCount += 1;
      playingCount += 1;
    } else if (solvedEnabled > 0 || prog.startedAt) {
      playingCount += 1;
    }
  });

  const uploadedPuzzleImages = enabledPuzzles.filter(
    (p) => Boolean(p.imageAssetId || p.imageUrl)
  ).length;

  const configuredPuzzlePasswords = enabledPuzzles.filter(
    (p) => passwordMeta[p.stageId]?.isConfigured
  ).length;
  const finalPasswordConfigured = Boolean(passwordMeta['final_story']?.isConfigured);

  const eventStatusLabel = eventSettings.maintenanceMode
    ? 'Maintenance Mode'
    : !eventSettings.participantAccessEnabled
      ? 'Participant Access Disabled'
      : eventSettings.status === 'active'
        ? 'Active & Live'
        : eventSettings.status === 'paused'
          ? 'Paused'
          : eventSettings.status === 'ended'
            ? 'Ended'
            : 'Draft';

  const metrics = [
    { label: 'Total Teams', value: String(totalTeams) },
    { label: 'Active Teams', value: String(activeTeams) },
    { label: 'Disabled Teams', value: String(disabledTeams) },
    { label: 'Currently Playing', value: String(playingCount) },
    { label: 'Completed All Puzzles', value: String(allPuzzlesCount) },
    { label: 'Final Completions', value: String(finalCompletedCount) },
  ];

  const checklist: Array<{
    label: string;
    detail: string;
    done: boolean;
    section: AdminSection;
    cta: string;
  }> = [
    {
      label: 'Original Puzzle Images Uploaded',
      detail: `${uploadedPuzzleImages} of ${enabledPuzzles.length} enabled stages have images`,
      done: enabledPuzzles.length > 0 && uploadedPuzzleImages === enabledPuzzles.length,
      section: 'puzzles',
      cta: 'Upload Images',
    },
    {
      label: 'Puzzle & Final Story Passwords Configured',
      detail: `${configuredPuzzlePasswords} of ${enabledPuzzles.length} puzzles · Final password ${
        finalPasswordConfigured ? 'set' : 'not set'
      }`,
      done:
        enabledPuzzles.length > 0 &&
        configuredPuzzlePasswords === enabledPuzzles.length &&
        finalPasswordConfigured,
      section: 'passwords',
      cta: 'Set Passwords',
    },
    {
      label: 'Participating Teams Created',
      detail: `${totalTeams} teams registered (${activeTeams} active)`,
      done: totalTeams > 0,
      section: 'teams',
      cta: 'Manage Teams',
    },
    {
      label: 'Final Mystery Story Published',
      detail: storyContent.isPublished ? 'Published and ready for finalists' : 'Currently saved as draft',
      done: storyContent.isPublished,
      section: 'story',
      cta: 'Edit Story',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#24364B]/10 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9F7624] mb-1">
            Dashboard Overview
          </p>
          <h1 className="text-2xl font-bold text-[#24364B]">Event Command Center</h1>
        </div>
        <div className="text-sm font-medium text-[#24364B]">
          Event Status:{' '}
          <span className="font-semibold text-[#9F7624]">{eventStatusLabel}</span>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {metrics.map((m) => (
          <div
            key={m.label}
            className="bg-white border border-[#24364B]/12 rounded-xl p-5"
          >
            <p className="text-xs font-medium text-[#24364B]/65 mb-2">{m.label}</p>
            <p className="text-3xl font-bold font-mono tabular-nums text-[#24364B]">
              {m.value}
            </p>
          </div>
        ))}
      </div>

      {/* Event Readiness Checklist */}
      <div className="bg-white border border-[#24364B]/12 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#24364B]/10">
          <h2 className="text-sm font-semibold text-[#24364B]">Event Readiness Checklist</h2>
          <p className="text-xs text-[#24364B]/60 mt-0.5">
            Complete all four items before releasing Team Access Codes to participants.
          </p>
        </div>

        <div className="divide-y divide-[#24364B]/10">
          {checklist.map((item) => (
            <div
              key={item.label}
              className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                {item.done ? (
                  <CheckCircle2 className="w-5 h-5 text-[#9F7624] shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-[#24364B]/45 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="text-sm font-semibold text-[#24364B]">{item.label}</p>
                  <p className="text-xs text-[#24364B]/65 mt-0.5 tabular-nums">{item.detail}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate(item.section)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#24364B]/20 text-xs font-semibold text-[#24364B] hover:bg-[#24364B] hover:text-[#F7F7F3] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
              >
                {item.cta}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
