import { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import type { PuzzlePasswordMetaDoc, PuzzleStageDoc } from '../../types';
import { adminSetStagePassword } from '../../lib/firestoreService';
import { deriveStagePasswordHash } from '../../lib/crypto';

interface AdminPasswordsPanelProps {
  puzzles: PuzzleStageDoc[];
  passwordMeta: Record<string, PuzzlePasswordMetaDoc>;
}

export function AdminPasswordsPanel({ puzzles, passwordMeta }: AdminPasswordsPanelProps) {
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [visible, setVisible] = useState<Record<string, boolean>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<Record<string, string>>({});

  // Optional non-exposing verification tester
  const [testStageId, setTestStageId] = useState<string>(puzzles[0]?.stageId || 'final_story');
  const [testCandidate, setTestCandidate] = useState('');
  const [testResult, setTestResult] = useState<string | null>(null);

  const items: Array<{ stageId: string; stageType: 'puzzle' | 'final'; label: string; sub: string }> = [
    ...puzzles.map((p, idx) => ({
      stageId: p.stageId,
      stageType: 'puzzle' as const,
      label: `Puzzle ${idx + 1} Password`,
      sub: p.title,
    })),
    {
      stageId: 'final_story',
      stageType: 'final',
      label: 'Final Story Password',
      sub: 'Unlocks the official Marathi Victory Screen & Countdown',
    },
  ];

  const handleSave = async (stageId: string, stageType: 'puzzle' | 'final') => {
    const val = (inputs[stageId] || '').trim();
    if (!val) {
      setStatusMsg((prev) => ({ ...prev, [stageId]: 'Enter a password before saving.' }));
      return;
    }
    setSavingId(stageId);
    setStatusMsg((prev) => ({ ...prev, [stageId]: '' }));
    try {
      const prevSecretId = passwordMeta[stageId]?.activeSecretId;
      await adminSetStagePassword(stageId, stageType, val, prevSecretId);
      // Clear plaintext input immediately after hashing & saving
      setInputs((prev) => ({ ...prev, [stageId]: '' }));
      setStatusMsg((prev) => ({
        ...prev,
        [stageId]: 'Password hash updated securely. Plaintext is never stored.',
      }));
    } catch (err) {
      setStatusMsg((prev) => ({
        ...prev,
        [stageId]: err instanceof Error ? err.message : 'Failed to save password.',
      }));
    } finally {
      setSavingId(null);
    }
  };

  const handleTestVerify = async () => {
    setTestResult(null);
    const meta = passwordMeta[testStageId];
    if (!meta?.isConfigured || !meta.activeSecretId) {
      setTestResult('No password has been configured for this stage yet.');
      return;
    }
    const candidateHash = await deriveStagePasswordHash(testStageId, testCandidate);
    if (candidateHash === meta.activeSecretId) {
      setTestResult('Match verified — this candidate unlocks the selected stage.');
    } else {
      setTestResult('No match — candidate does not match the stored SHA-256 hash.');
    }
  };

  return (
    <div className="space-y-7">
      <div className="border-b border-[#24364B]/10 pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9F7624] mb-1">
          Password Manager
        </p>
        <h1 className="text-2xl font-bold text-[#24364B]">Stage &amp; Final Story Passwords</h1>
        <p className="text-xs text-[#24364B]/65 mt-1 leading-relaxed max-w-2xl">
          Zero default or hardcoded passwords exist. Every password you set here is converted into an irreversible SHA-256 cryptographic hash and verified directly by Cloud Firestore security rules. Comparisons ignore leading/trailing spaces and letter casing.
        </p>
      </div>

      <div className="space-y-4">
        {items.map((item) => {
          const meta = passwordMeta[item.stageId];
          const isConfigured = Boolean(meta?.isConfigured);
          const isShown = Boolean(visible[item.stageId]);

          return (
            <div
              key={item.stageId}
              className="bg-white border border-[#24364B]/12 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="min-w-0 lg:w-5/12">
                <div className="flex items-center gap-2 mb-1">
                  {isConfigured ? (
                    <CheckCircle2 className="w-4 h-4 text-[#9F7624] shrink-0" />
                  ) : (
                    <Lock className="w-4 h-4 text-[#24364B]/40 shrink-0" />
                  )}
                  <h2 className="text-sm font-bold text-[#24364B]">{item.label}</h2>
                </div>
                <p className="text-xs text-[#24364B]/65 truncate">{item.sub}</p>
                <p className="text-[11px] font-medium mt-1 text-[#9F7624]">
                  {isConfigured ? 'Hash configured · Enter new password to replace' : 'Not configured yet'}
                </p>
              </div>

              <div className="lg:w-7/12 space-y-2">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <input
                      type={isShown ? 'text' : 'password'}
                      value={inputs[item.stageId] || ''}
                      onChange={(e) =>
                        setInputs((prev) => ({ ...prev, [item.stageId]: e.target.value }))
                      }
                      placeholder={
                        isConfigured ? 'Enter new password to update' : 'Enter password to configure'
                      }
                      maxLength={160}
                      autoComplete="new-password"
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 text-sm text-[#24364B] focus:bg-white focus:border-[#24364B] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setVisible((prev) => ({ ...prev, [item.stageId]: !prev[item.stageId] }))
                      }
                      aria-label={isShown ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#24364B]/55 hover:text-[#24364B] cursor-pointer"
                    >
                      {isShown ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={savingId === item.stageId}
                    onClick={() => handleSave(item.stageId, item.stageType)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#24364B] text-[#F7F7F3] text-xs font-semibold hover:bg-[#1B2939] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-[#D6A84F]" />
                    {savingId === item.stageId
                      ? 'Saving...'
                      : isConfigured
                        ? 'Update Password'
                        : 'Set Password'}
                  </button>
                </div>

                {statusMsg[item.stageId] && (
                  <p className="text-xs font-medium text-[#9F7624]">{statusMsg[item.stageId]}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Admin Verification Tester */}
      <div className="bg-white border border-[#24364B]/12 rounded-xl p-5 sm:p-6">
        <div className="flex items-center gap-2 mb-3">
          <ShieldCheck className="w-4 h-4 text-[#D6A84F]" />
          <h3 className="text-sm font-semibold text-[#24364B]">Verify Configured Password</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <select
            value={testStageId}
            onChange={(e) => setTestStageId(e.target.value)}
            className="sm:col-span-4 px-3 py-2.5 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 text-xs text-[#24364B]"
          >
            {items.map((item) => (
              <option key={item.stageId} value={item.stageId}>
                {item.label}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={testCandidate}
            onChange={(e) => setTestCandidate(e.target.value)}
            placeholder="Type answer to test against saved hash"
            className="sm:col-span-5 px-3.5 py-2.5 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 text-sm text-[#24364B]"
          />
          <button
            type="button"
            onClick={handleTestVerify}
            className="sm:col-span-3 px-4 py-2.5 rounded-lg border border-[#24364B]/25 text-xs font-semibold text-[#24364B] hover:bg-[#24364B]/5 cursor-pointer"
          >
            Test Answer
          </button>
        </div>
        {testResult && (
          <p className="mt-3 text-xs font-medium text-[#24364B]">{testResult}</p>
        )}
      </div>
    </div>
  );
}
