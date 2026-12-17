import { useState } from 'react';
import { HelpCircle, Save, Trash2 } from 'lucide-react';
import type { PuzzleStageDoc } from '../../types';
import { adminSavePuzzleStage } from '../../lib/firestoreService';

interface AdminHintsPanelProps {
  puzzles: PuzzleStageDoc[];
}

export function AdminHintsPanel({ puzzles }: AdminHintsPanelProps) {
  const [drafts, setDrafts] = useState<Record<string, { text: string; published: boolean }>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const getDraft = (stage: PuzzleStageDoc) =>
    drafts[stage.stageId] || { text: stage.hintText, published: stage.hintPublished };

  const updateDraft = (stage: PuzzleStageDoc, patch: Partial<{ text: string; published: boolean }>) => {
    const current = getDraft(stage);
    setDrafts((prev) => ({
      ...prev,
      [stage.stageId]: { ...current, ...patch },
    }));
  };

  const handleSave = async (stage: PuzzleStageDoc) => {
    const draft = getDraft(stage);
    setSavingId(stage.stageId);
    setNotice(null);
    try {
      await adminSavePuzzleStage({
        ...stage,
        hintText: draft.text.trim(),
        hintPublished: draft.text.trim().length > 0 ? draft.published : false,
      });
      setNotice(`Saved hint settings for "${stage.title}".`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to update hint.');
    } finally {
      setSavingId(null);
    }
  };

  const handleClear = async (stage: PuzzleStageDoc) => {
    setSavingId(stage.stageId);
    setNotice(null);
    try {
      await adminSavePuzzleStage({
        ...stage,
        hintText: '',
        hintPublished: false,
      });
      setDrafts((prev) => ({
        ...prev,
        [stage.stageId]: { text: '', published: false },
      }));
      setNotice(`Deleted hint for "${stage.title}".`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to delete hint.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-7">
      <div className="border-b border-[#24364B]/10 pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9F7624] mb-1">
          Hint Manager
        </p>
        <h1 className="text-2xl font-bold text-[#24364B]">Stage Hints &amp; Publication</h1>
        <p className="text-xs text-[#24364B]/65 mt-1">
          Draft hints ahead of time and publish them selectively during the event if teams get stuck.
        </p>
      </div>

      {notice && (
        <div className="px-4 py-3 rounded-lg bg-[#D6A84F]/15 border border-[#D6A84F] text-xs font-medium text-[#24364B]">
          {notice}
        </div>
      )}

      <div className="space-y-4">
        {puzzles.map((stage, idx) => {
          const draft = getDraft(stage);
          return (
            <div
              key={stage.stageId}
              className="bg-white border border-[#24364B]/12 rounded-xl p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-[#D6A84F]" />
                  <h2 className="text-sm font-bold text-[#24364B]">
                    Stage {idx + 1}: {stage.title}
                  </h2>
                </div>
                <span className="text-xs font-medium text-[#9F7624]">
                  {stage.hintPublished && stage.hintText.trim()
                    ? 'Published to Participants'
                    : stage.hintText.trim()
                      ? 'Saved as Draft'
                      : 'No Hint Configured'}
                </span>
              </div>

              <textarea
                rows={3}
                maxLength={1000}
                value={draft.text}
                onChange={(e) => updateDraft(stage, { text: e.target.value })}
                placeholder="Write an optional hint for this puzzle stage..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 text-sm text-[#24364B] focus:bg-white focus:border-[#24364B] focus:outline-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#24364B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.published}
                    onChange={(e) => updateDraft(stage, { published: e.target.checked })}
                    className="w-4 h-4 accent-[#24364B]"
                  />
                  Publish hint to participants
                </label>

                <div className="flex items-center gap-2">
                  {(stage.hintText || draft.text) && (
                    <button
                      type="button"
                      disabled={savingId === stage.stageId}
                      onClick={() => handleClear(stage)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#24364B]/20 text-xs font-medium text-[#24364B]/80 hover:bg-[#24364B]/5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete Hint
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={savingId === stage.stageId}
                    onClick={() => handleSave(stage)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#24364B] text-[#F7F7F3] text-xs font-semibold hover:bg-[#1B2939] disabled:opacity-50 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5 text-[#D6A84F]" />
                    {savingId === stage.stageId ? 'Saving...' : 'Save Hint'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
