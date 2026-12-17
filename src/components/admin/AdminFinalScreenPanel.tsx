import React, { useEffect, useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import type { CountdownSettingsDoc } from '../../types';
import {
  adminSaveCountdownSettings,
  DEFAULT_MARATHI_MESSAGE,
} from '../../lib/firestoreService';
import { VictoryView } from '../VictoryView';

interface AdminFinalScreenPanelProps {
  countdownSettings: CountdownSettingsDoc;
}

export function AdminFinalScreenPanel({ countdownSettings }: AdminFinalScreenPanelProps) {
  const [endingMessage, setEndingMessage] = useState(countdownSettings.endingMessage);
  const [targetDate, setTargetDate] = useState(countdownSettings.targetDate);
  const [targetTime, setTargetTime] = useState(countdownSettings.targetTime);
  const [celebrationEnabled, setCelebrationEnabled] = useState(
    countdownSettings.celebrationEnabled
  );
  const [initialized, setInitialized] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!initialized) {
      setEndingMessage(countdownSettings.endingMessage || DEFAULT_MARATHI_MESSAGE);
      setTargetDate(countdownSettings.targetDate || '2027-01-15');
      setTargetTime(countdownSettings.targetTime || '09:00');
      setCelebrationEnabled(countdownSettings.celebrationEnabled);
      setInitialized(true);
    }
  }, [countdownSettings, initialized]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      await adminSaveCountdownSettings({
        endingMessage,
        targetDate,
        targetTime,
        celebrationEnabled,
      });
      setNotice('Final Victory screen and countdown settings published.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to save countdown settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#24364B]/10 pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9F7624] mb-1">
          Final Screen Manager
        </p>
        <h1 className="text-2xl font-bold text-[#24364B]">
          Marathi Victory Message &amp; Live Countdown
        </h1>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white border border-[#24364B]/12 rounded-xl p-6 space-y-5"
      >
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-[#24364B]/80">
              Ending Victory Message
            </label>
            <button
              type="button"
              onClick={() => setEndingMessage(DEFAULT_MARATHI_MESSAGE)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#9F7624] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Restore Exact Marathi Message
            </button>
          </div>
          <textarea
            rows={2}
            maxLength={500}
            value={endingMessage}
            onChange={(e) => setEndingMessage(e.target.value)}
            lang="mr"
            style={{ fontFamily: 'var(--font-devanagari)' }}
            className="w-full px-4 py-3 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 text-lg text-[#24364B] focus:bg-white focus:border-[#24364B] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#24364B]/80 mb-1.5">
              Countdown Target Date
            </label>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 font-mono text-sm text-[#24364B]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#24364B]/80 mb-1.5">
              Countdown Target Time
            </label>
            <input
              type="time"
              value={targetTime}
              onChange={(e) => setTargetTime(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 font-mono text-sm text-[#24364B]"
            />
          </div>

          <label className="inline-flex items-center gap-2.5 py-2.5 text-sm font-medium text-[#24364B] cursor-pointer">
            <input
              type="checkbox"
              checked={celebrationEnabled}
              onChange={(e) => setCelebrationEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#24364B]"
            />
            Celebration Confetti On
          </label>
        </div>

        {notice && (
          <div className="px-4 py-2.5 rounded-lg bg-[#D6A84F]/15 border border-[#D6A84F] text-xs font-medium text-[#24364B]">
            {notice}
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#24364B] text-[#F7F7F3] text-sm font-semibold hover:bg-[#1B2939] disabled:opacity-50 cursor-pointer"
        >
          <Save className="w-4 h-4 text-[#D6A84F]" />
          {saving ? 'Saving...' : 'Save Victory Screen Settings'}
        </button>
      </form>

      {/* Live Preview */}
      <div className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9F7624]">
          Live Ending Screen Preview
        </h2>
        <VictoryView
          teamName="Preview Team"
          isPreview
          settings={{
            endingMessage,
            targetDate,
            targetTime,
            celebrationEnabled,
          }}
        />
      </div>
    </div>
  );
}
