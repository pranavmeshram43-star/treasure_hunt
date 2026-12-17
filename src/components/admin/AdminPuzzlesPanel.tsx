import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { PuzzleStageDoc, PuzzleType } from '../../types';
import {
  adminCreateCustomPuzzleStage,
  adminDeletePuzzleStage,
  adminReorderPuzzleStages,
  adminSavePuzzleStage,
  adminUploadMediaAsset,
} from '../../lib/firestoreService';
import { MediaImage } from '../MediaImage';
import { ZoomableImage } from '../ZoomableImage';

interface AdminPuzzlesPanelProps {
  puzzles: PuzzleStageDoc[];
}

export function AdminPuzzlesPanel({ puzzles }: AdminPuzzlesPanelProps) {
  const [selectedId, setSelectedId] = useState<string>(puzzles[0]?.stageId || '');
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<PuzzleType>('direction_grid');
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [previewStage, setPreviewStage] = useState<PuzzleStageDoc | null>(null);

  const activeStage = puzzles.find((p) => p.stageId === selectedId) || puzzles[0] || null;

  const [draftTitle, setDraftTitle] = useState('');
  const [draftSubtitle, setDraftSubtitle] = useState('');
  const [draftType, setDraftType] = useState<PuzzleType>('direction_grid');
  const [draftInstructions, setDraftInstructions] = useState('');
  const [draftEnabled, setDraftEnabled] = useState(true);
  const [loadedStageId, setLoadedStageId] = useState('');

  if (activeStage && activeStage.stageId !== loadedStageId) {
    setLoadedStageId(activeStage.stageId);
    setDraftTitle(activeStage.title);
    setDraftSubtitle(activeStage.subtitle);
    setDraftType(activeStage.puzzleType);
    setDraftInstructions(activeStage.instructions);
    setDraftEnabled(activeStage.enabled);
  }

  const handleImageUpload = async (stage: PuzzleStageDoc, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingId(stage.stageId);
    setNotice(null);
    try {
      const assetId = await adminUploadMediaAsset(file);
      await adminSavePuzzleStage({
        ...stage,
        imageAssetId: assetId,
        imageUrl: '',
      });
      setNotice(`Original puzzle image uploaded for "${stage.title}".`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to upload image.');
    } finally {
      setUploadingId(null);
    }
  };

  const handleDeleteImage = async (stage: PuzzleStageDoc) => {
    setNotice(null);
    try {
      await adminSavePuzzleStage({
        ...stage,
        imageAssetId: '',
        imageUrl: '',
      });
      setNotice(`Removed image from "${stage.title}".`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to remove image.');
    }
  };

  const handleSaveStage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStage) return;
    setSaving(true);
    setNotice(null);
    try {
      await adminSavePuzzleStage({
        ...activeStage,
        title: draftTitle,
        subtitle: draftSubtitle,
        puzzleType: draftType,
        instructions: draftInstructions,
        enabled: draftEnabled,
      });
      setNotice(`Saved changes to "${draftTitle}".`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not save stage.');
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= puzzles.length) return;
    const copy = [...puzzles];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    await adminReorderPuzzleStages(copy);
  };

  const handleAddStage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await adminCreateCustomPuzzleStage(puzzles.length + 1, newTitle.trim(), newType);
    setNewTitle('');
    setNotice('Added new puzzle stage.');
  };

  const handleDeleteStage = async (stage: PuzzleStageDoc) => {
    await adminDeletePuzzleStage(stage);
    const remaining = puzzles.filter((p) => p.stageId !== stage.stageId);
    if (remaining.length > 0) {
      await adminReorderPuzzleStages(remaining);
      setSelectedId(remaining[0].stageId);
    }
    setNotice(`Deleted stage "${stage.title}".`);
  };

  return (
    <div className="space-y-7">
      <div className="border-b border-[#24364B]/10 pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9F7624] mb-1">
          Puzzle Manager
        </p>
        <h1 className="text-2xl font-bold text-[#24364B]">Original Puzzle Sheets &amp; Stage Sequence</h1>
        <p className="text-xs text-[#24364B]/65 mt-1">
          Upload your five original puzzle images verbatim (Direction-Based Letter Grids 1–4 and Sudoku Puzzle 5). Images are never altered or regenerated.
        </p>
      </div>

      {notice && (
        <div className="px-4 py-3 rounded-lg bg-[#D6A84F]/15 border border-[#D6A84F] text-xs font-medium text-[#24364B]">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Stage List & Reordering */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-[#24364B]/12 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-[#24364B]/10 bg-[#F7F7F3]/70 text-xs font-semibold uppercase tracking-wider text-[#24364B]/70">
              Configured Stages ({puzzles.length})
            </div>

            <div className="divide-y divide-[#24364B]/10">
              {puzzles.map((stage, idx) => {
                const isSelected = activeStage?.stageId === stage.stageId;
                const hasImage = Boolean(stage.imageAssetId || stage.imageUrl);
                return (
                  <div
                    key={stage.stageId}
                    className={`p-3.5 flex items-center justify-between gap-2 transition-colors ${
                      isSelected ? 'bg-[#24364B]/6' : 'hover:bg-[#F7F7F3]/60'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(stage.stageId)}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <p className="text-sm font-semibold text-[#24364B] truncate">
                        {idx + 1}. {stage.title}
                      </p>
                      <p className="text-xs text-[#24364B]/60 mt-0.5">
                        {stage.enabled ? 'Enabled' : 'Disabled'} ·{' '}
                        {hasImage ? 'Image uploaded' : 'Awaiting image'}
                      </p>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleMove(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Move stage up"
                        className="p-1.5 rounded text-[#24364B]/65 hover:text-[#24364B] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMove(idx, 1)}
                        disabled={idx === puzzles.length - 1}
                        aria-label="Move stage down"
                        className="p-1.5 rounded text-[#24364B]/65 hover:text-[#24364B] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewStage(stage)}
                        aria-label="Preview puzzle"
                        className="p-1.5 rounded text-[#24364B]/65 hover:text-[#9F7624] cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Add Additional Stage */}
          <form
            onSubmit={handleAddStage}
            className="bg-white border border-[#24364B]/12 rounded-xl p-4 space-y-3"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-[#24364B]/75">
              Add Additional Stage
            </p>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Puzzle 6 — Bonus Cipher"
              maxLength={140}
              className="w-full px-3 py-2 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 text-sm text-[#24364B]"
            />
            <div className="flex gap-2">
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as PuzzleType)}
                className="flex-1 px-3 py-2 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 text-xs text-[#24364B]"
              >
                <option value="direction_grid">Direction-Based Letter Grid</option>
                <option value="sudoku">Sudoku Puzzle</option>
                <option value="custom">Custom Stage</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#24364B] text-[#F7F7F3] text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 text-[#D6A84F]" />
                Add
              </button>
            </div>
          </form>
        </div>

        {/* Selected Stage Editor */}
        {activeStage && (
          <div className="lg:col-span-7 bg-white border border-[#24364B]/12 rounded-xl p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#24364B]/10">
              <div>
                <p className="text-xs font-mono text-[#9F7624]">
                  Stage ID: {activeStage.stageId}
                </p>
                <h2 className="text-lg font-bold text-[#24364B]">{activeStage.title}</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewStage(activeStage)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#24364B]/20 text-xs font-semibold text-[#24364B] hover:bg-[#24364B]/5 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Preview
                </button>
                {puzzles.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleDeleteStage(activeStage)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#24364B]/20 text-xs font-semibold text-[#24364B]/75 hover:bg-[#24364B]/5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                )}
              </div>
            </div>

            {/* Original Puzzle Image Uploader */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#24364B]/75">
                  Original Puzzle Image
                </span>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#24364B] text-[#F7F7F3] text-xs font-semibold hover:bg-[#1B2939] cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#D6A84F]" />
                    {uploadingId === activeStage.stageId
                      ? 'Uploading...'
                      : activeStage.imageAssetId || activeStage.imageUrl
                        ? 'Replace Image'
                        : 'Upload Original Image'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => handleImageUpload(activeStage, e)}
                      className="hidden"
                    />
                  </label>
                  {(activeStage.imageAssetId || activeStage.imageUrl) && (
                    <button
                      type="button"
                      onClick={() => handleDeleteImage(activeStage)}
                      className="px-3 py-2 rounded-lg border border-[#24364B]/20 text-xs font-medium text-[#24364B] hover:bg-[#24364B]/5 cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <MediaImage
                assetId={activeStage.imageAssetId}
                imageUrl={activeStage.imageUrl}
                alt={activeStage.title}
                emptyLabel="Click 'Upload Original Image' to attach the exact puzzle sheet (PNG, JPG, or WebP)."
                className="w-full max-h-72 object-contain rounded-xl border border-[#24364B]/12 bg-[#F7F7F3]"
              />
            </div>

            {/* Stage Metadata Form */}
            <form onSubmit={handleSaveStage} className="space-y-4 pt-2 border-t border-[#24364B]/10">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#24364B]/75 mb-1.5">
                    Puzzle Title
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={140}
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 text-sm text-[#24364B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#24364B]/75 mb-1.5">
                    Stage Subtitle
                  </label>
                  <input
                    type="text"
                    maxLength={140}
                    value={draftSubtitle}
                    onChange={(e) => setDraftSubtitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 text-sm text-[#24364B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-xs font-medium text-[#24364B]/75 mb-1.5">
                    Puzzle Category
                  </label>
                  <select
                    value={draftType}
                    onChange={(e) => setDraftType(e.target.value as PuzzleType)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 text-sm text-[#24364B]"
                  >
                    <option value="direction_grid">Direction-Based Letter Grid</option>
                    <option value="sudoku">Sudoku Puzzle</option>
                    <option value="custom">Custom Stage</option>
                  </select>
                </div>

                <label className="inline-flex items-center gap-2.5 pt-5 text-sm font-medium text-[#24364B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftEnabled}
                    onChange={(e) => setDraftEnabled(e.target.checked)}
                    className="w-4 h-4 accent-[#24364B]"
                  />
                  Stage Enabled for Participants
                </label>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#24364B]/75 mb-1.5">
                  Instructions
                </label>
                <textarea
                  rows={4}
                  maxLength={4000}
                  value={draftInstructions}
                  onChange={(e) => setDraftInstructions(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 text-sm text-[#24364B] leading-relaxed"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#24364B] text-[#F7F7F3] text-sm font-semibold hover:bg-[#1B2939] disabled:opacity-50 cursor-pointer"
              >
                <Save className="w-4 h-4 text-[#D6A84F]" />
                {saving ? 'Saving...' : 'Save Stage Details'}
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Live Preview Modal */}
      {previewStage && (
        <div className="fixed inset-0 z-50 bg-[#24364B]/70 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#F7F7F3] border border-[#24364B]/20 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#9F7624]">
                  Participant Stage Preview
                </p>
                <h3 className="text-xl font-bold text-[#24364B]">{previewStage.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewStage(null)}
                className="p-2 rounded-lg bg-white border border-[#24364B]/15 text-[#24364B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ZoomableImage
              assetId={previewStage.imageAssetId}
              imageUrl={previewStage.imageUrl}
              alt={previewStage.title}
            />
            <div className="bg-white border border-[#24364B]/12 rounded-xl p-4 text-sm text-[#24364B]/80 whitespace-pre-line">
              {previewStage.instructions}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
