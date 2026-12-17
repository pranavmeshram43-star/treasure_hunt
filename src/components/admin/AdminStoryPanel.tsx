import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  Globe,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { StoryContentDoc, StoryImageDoc, StorySection } from '../../types';
import {
  adminAddStoryImage,
  adminDeleteStoryImage,
  adminReorderStoryImages,
  adminReplaceStoryImage,
  adminSaveStoryContent,
  adminUpdateStoryImageCaption,
} from '../../lib/firestoreService';
import { generateRandomId } from '../../lib/crypto';
import { MediaImage } from '../MediaImage';
import { ZoomableImage } from '../ZoomableImage';

interface AdminStoryPanelProps {
  storyContent: StoryContentDoc;
  storyImages: StoryImageDoc[];
}

export function AdminStoryPanel({ storyContent, storyImages }: AdminStoryPanelProps) {
  const [title, setTitle] = useState(storyContent.title);
  const [subtitle, setSubtitle] = useState(storyContent.subtitle);
  const [sections, setSections] = useState<StorySection[]>(storyContent.sections);
  const [initialized, setInitialized] = useState(false);

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [newCaption, setNewCaption] = useState('');
  const [captionEdits, setCaptionEdits] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    if (!initialized) {
      setTitle(storyContent.title);
      setSubtitle(storyContent.subtitle);
      setSections(storyContent.sections);
      setInitialized(true);
    }
  }, [storyContent, initialized]);

  const addSection = () => {
    setSections((prev) => [
      ...prev,
      {
        id: generateRandomId('sec', 8),
        heading: `Chapter ${prev.length + 1}`,
        body: '',
      },
    ]);
  };

  const updateSection = (id: string, patch: Partial<StorySection>) => {
    setSections((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const removeSection = (id: string) => {
    setSections((prev) => prev.filter((s) => s.id !== id));
  };

  const moveSection = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    setSections(copy);
  };

  const handleSave = async (publishState: boolean) => {
    setSaving(true);
    setNotice(null);
    try {
      await adminSaveStoryContent(title, subtitle, sections, publishState, storyImages);
      setNotice(
        publishState
          ? 'Final Mystery Story published! Teams clearing all five puzzles can now read it.'
          : 'Story saved as Draft (unpublished from participants).'
      );
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to save story.');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    setNotice(null);
    try {
      let nextOrder = storyImages.length;
      for (const file of Array.from(files)) {
        await adminAddStoryImage(
          file,
          newCaption.trim() || file.name.replace(/\.[^.]+$/, ''),
          nextOrder,
          storyContent.isPublished
        );
        nextOrder += 1;
      }
      setNewCaption('');
      setNotice(`Uploaded ${files.length} story image(s).`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleReplaceImage = async (img: StoryImageDoc, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setNotice(null);
    try {
      await adminReplaceStoryImage(img, file);
      setNotice('Story image replaced.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not replace image.');
    }
  };

  const handleMoveImage = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= storyImages.length) return;
    const copy = [...storyImages];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    await adminReorderStoryImages(copy);
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#24364B]/10 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9F7624] mb-1">
            Story Manager
          </p>
          <h1 className="text-2xl font-bold text-[#24364B]">The Final Mystery</h1>
          <p className="text-xs text-[#24364B]/65 mt-1">
            Status:{' '}
            <span className="font-semibold text-[#9F7624]">
              {storyContent.isPublished ? 'Published' : 'Draft (Hidden from Participants)'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPreview(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#24364B]/25 text-xs font-semibold text-[#24364B] hover:bg-[#24364B]/5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            Preview Story
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(false)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#24364B]/25 text-xs font-semibold text-[#24364B] hover:bg-[#24364B]/5 disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {storyContent.isPublished ? 'Unpublish / Save Draft' : 'Save Draft'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#24364B] text-[#F7F7F3] text-xs font-semibold hover:bg-[#1B2939] disabled:opacity-50 cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-[#D6A84F]" />
            {saving ? 'Saving...' : 'Publish Story'}
          </button>
        </div>
      </div>

      {notice && (
        <div className="px-4 py-3 rounded-lg bg-[#D6A84F]/15 border border-[#D6A84F] text-xs font-medium text-[#24364B]">
          {notice}
        </div>
      )}

      {/* Story Header & Chapters */}
      <div className="bg-white border border-[#24364B]/12 rounded-xl p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#24364B]/75 mb-1.5">
              Story Title
            </label>
            <input
              type="text"
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 text-sm font-semibold text-[#24364B]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#24364B]/75 mb-1.5">
              Story Subtitle
            </label>
            <input
              type="text"
              maxLength={240}
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 text-sm text-[#24364B]"
            />
          </div>
        </div>

        <div className="space-y-4 pt-3 border-t border-[#24364B]/10">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#24364B]">
              Story Sections (Headings &amp; Paragraphs)
            </h2>
            <button
              type="button"
              onClick={addSection}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#24364B]/20 text-xs font-semibold text-[#24364B] hover:bg-[#24364B]/5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#9F7624]" />
              Add Section
            </button>
          </div>

          {sections.map((sec, idx) => (
            <div
              key={sec.id}
              className="p-4 rounded-xl bg-[#F7F7F3] border border-[#24364B]/12 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  maxLength={160}
                  value={sec.heading}
                  onChange={(e) => updateSection(sec.id, { heading: e.target.value })}
                  placeholder="Section heading"
                  className="flex-1 px-3 py-2 rounded-lg bg-white border border-[#24364B]/15 text-sm font-semibold text-[#24364B]"
                />
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => moveSection(idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 text-[#24364B]/65 hover:text-[#24364B] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSection(idx, 1)}
                    disabled={idx === sections.length - 1}
                    className="p-1.5 text-[#24364B]/65 hover:text-[#24364B] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  {sections.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeSection(sec.id)}
                      className="p-1.5 text-[#24364B]/65 hover:text-[#24364B] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <textarea
                rows={4}
                maxLength={4000}
                value={sec.body}
                onChange={(e) => updateSection(sec.id, { body: e.target.value })}
                placeholder="Write story paragraphs here..."
                className="w-full px-3 py-2.5 rounded-lg bg-white border border-[#24364B]/15 text-sm text-[#24364B] leading-relaxed"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Multiple Story Images Manager */}
      <div className="bg-white border border-[#24364B]/12 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[#24364B]">
              Story Images ({storyImages.length})
            </h2>
            <p className="text-xs text-[#24364B]/60 mt-0.5">
              Upload multiple images, edit captions, replace files, or rearrange display order.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={newCaption}
              onChange={(e) => setNewCaption(e.target.value)}
              placeholder="Optional caption for next upload"
              maxLength={240}
              className="px-3 py-2 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 text-xs text-[#24364B]"
            />
            <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#24364B] text-[#F7F7F3] text-xs font-semibold hover:bg-[#1B2939] cursor-pointer whitespace-nowrap">
              <Upload className="w-3.5 h-3.5 text-[#D6A84F]" />
              {uploading ? 'Uploading...' : 'Upload Image(s)'}
              <input
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp"
                onChange={handleUploadImage}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {storyImages.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#24364B]/60 bg-[#F7F7F3] rounded-xl border border-dashed border-[#24364B]/20">
            No story images uploaded yet. Upload exhibits or clues above to display beneath the story.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {storyImages.map((img, idx) => (
              <div
                key={img.imageId}
                className="border border-[#24364B]/12 rounded-xl overflow-hidden bg-[#F7F7F3] flex flex-col"
              >
                <MediaImage
                  assetId={img.imageAssetId}
                  imageUrl={img.imageUrl}
                  alt={img.caption || `Story Image ${idx + 1}`}
                  className="w-full h-48 object-contain bg-white border-b border-[#24364B]/10"
                />

                <div className="p-3.5 space-y-2.5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={captionEdits[img.imageId] ?? img.caption}
                      onChange={(e) =>
                        setCaptionEdits((prev) => ({ ...prev, [img.imageId]: e.target.value }))
                      }
                      onBlur={() => {
                        const edited = captionEdits[img.imageId];
                        if (edited !== undefined && edited !== img.caption) {
                          void adminUpdateStoryImageCaption(img.imageId, edited);
                        }
                      }}
                      placeholder="Image caption"
                      className="flex-1 px-2.5 py-1.5 rounded-md bg-white border border-[#24364B]/15 text-xs text-[#24364B]"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-[#24364B]/65">
                      Order #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMoveImage(idx, -1)}
                        disabled={idx === 0}
                        className="p-1.5 rounded bg-white border border-[#24364B]/15 text-[#24364B] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveImage(idx, 1)}
                        disabled={idx === storyImages.length - 1}
                        className="p-1.5 rounded bg-white border border-[#24364B]/15 text-[#24364B] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <label
                        title="Replace image"
                        className="p-1.5 rounded bg-white border border-[#24364B]/15 text-[#24364B] cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={(e) => handleReplaceImage(img, e)}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => adminDeleteStoryImage(img)}
                        title="Delete image"
                        className="p-1.5 rounded bg-white border border-[#24364B]/15 text-[#24364B] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Story Live Preview Modal */}
      {showPreview && (
        <div className="fixed inset-0 z-50 bg-[#24364B]/75 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#F7F7F3] rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#24364B]/15">
              <span className="text-xs font-semibold uppercase tracking-widest text-[#9F7624]">
                Participant Reader Preview
              </span>
              <button
                type="button"
                onClick={() => setShowPreview(false)}
                className="p-2 rounded-lg bg-white border border-[#24364B]/15 text-[#24364B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-white border border-[#24364B]/12 rounded-2xl p-6 sm:p-10 space-y-6">
              <div>
                <h2 className="text-3xl font-bold text-[#24364B] mb-2">{title}</h2>
                {subtitle && <p className="text-sm text-[#24364B]/70">{subtitle}</p>}
              </div>

              {sections.map((sec) => (
                <div key={sec.id} className="space-y-2 pt-3 border-t border-[#24364B]/10">
                  {sec.heading && (
                    <h3 className="text-lg font-semibold text-[#24364B]">{sec.heading}</h3>
                  )}
                  <p className="text-sm text-[#24364B]/85 leading-[1.8] whitespace-pre-line">
                    {sec.body}
                  </p>
                </div>
              ))}

              {storyImages.length > 0 && (
                <div className="space-y-5 pt-4 border-t border-[#24364B]/10">
                  {storyImages.map((img, i) => (
                    <ZoomableImage
                      key={img.imageId}
                      assetId={img.imageAssetId}
                      imageUrl={img.imageUrl}
                      alt={img.caption || `Story Exhibit ${i + 1}`}
                      caption={img.caption}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
