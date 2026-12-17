import React, { useState } from 'react';
import { motion } from 'motion/react';
import { signInWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth';
import { ArrowLeft, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { checkIsCurrentUserAdmin } from '../lib/firestoreService';

interface AdminLoginPageProps {
  onBackHome: () => void;
  onAdminVerified: () => void;
}

export function AdminLoginPage({ onBackHome, onAdminVerified }: AdminLoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showConsoleTip, setShowConsoleTip] = useState(false);

  const verifyAndProceed = async (
    uid: string,
    rawEmail: string | null,
    emailVerified: boolean,
    providerEmail?: string | null
  ) => {
    const resolvedEmail = (rawEmail || providerEmail || '').trim().toLowerCase();
    const isAdmin = await checkIsCurrentUserAdmin(uid, resolvedEmail || null, emailVerified);
    if (!isAdmin) {
      await signOut(auth);
      if (resolvedEmail && resolvedEmail === 'parthpise67@gmail.com' && !emailVerified) {
        setError(
          `Your account (${resolvedEmail}) is not email-verified yet. Please click "Sign in with Google (Admin)" above for instant verified access.`
        );
      } else if (resolvedEmail) {
        setError(
          `Access denied for "${resolvedEmail}". Please sign in with the authorized administrator Google account (parthpise67@gmail.com), or have the Super Admin authorize "${resolvedEmail}" in Event Settings → Authorized Administrators.`
        );
      } else {
        setError(
          'Access denied. Please sign in with the authorized administrator Google account (parthpise67@gmail.com).'
        );
      }
      return;
    }
    onAdminVerified();
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setShowConsoleTip(false);
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await verifyAndProceed(
        cred.user.uid,
        cred.user.email,
        cred.user.emailVerified,
        cred.user.providerData?.[0]?.email
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      if (msg.includes('popup-closed-by-user')) {
        setError('Sign-in popup was closed before completing.');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setShowConsoleTip(false);

    if (!email.trim() || !password) {
      setError('Please enter both your administrator email and password.');
      return;
    }

    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      await verifyAndProceed(
        cred.user.uid,
        cred.user.email,
        cred.user.emailVerified,
        cred.user.providerData?.[0]?.email
      );
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setError('Email/Password sign-in is not yet enabled in your Firebase Console.');
        setShowConsoleTip(true);
      } else if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setError('Invalid administrator email or password.');
      } else {
        setError(err instanceof Error ? err.message : 'Unable to sign in.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F7F3] text-[#24364B] flex flex-col">
      <header className="bg-[#F7F7F3] border-b border-[#24364B]/10">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#24364B]/80 hover:text-[#24364B] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Event Home
          </button>
          <span className="text-xs font-semibold uppercase tracking-widest text-[#9F7624]">
            Restricted Committee Portal
          </span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-5 py-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="w-full max-w-md bg-white border border-[#24364B]/12 rounded-2xl shadow-xs overflow-hidden"
        >
          <div className="h-1.5 bg-[#24364B]" />

          <div className="p-7 sm:p-9">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-lg bg-[#24364B] text-[#D6A84F] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-[#24364B]">Administrator Login</h1>
                <p className="text-xs text-[#24364B]/65">HITECH TREASURE HUNT 2027</p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-lg bg-[#24364B] text-[#F7F7F3] text-sm font-semibold hover:bg-[#1B2939] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-[#D6A84F]" />
              {loading ? 'Authenticating...' : 'Sign in with Google (Admin)'}
            </button>
            <p className="mt-2.5 text-[11px] text-center text-[#24364B]/60 leading-relaxed">
              Primary Super Admin: <span className="font-mono text-[#24364B]">parthpise67@gmail.com</span> (plus any committee emails added in Event Settings).
            </p>

            <div className="my-6 flex items-center gap-3 text-xs text-[#24364B]/45">
              <div className="h-px flex-1 bg-[#24364B]/12" />
              <span>or sign in with email &amp; password</span>
              <div className="h-px flex-1 bg-[#24364B]/12" />
            </div>

            <form onSubmit={handleEmailSignIn} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#24364B]/80 mb-1.5"
                >
                  Admin Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#24364B]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                    placeholder="admin@hitechcomputer.edu"
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 text-sm text-[#24364B] focus:bg-white focus:border-[#24364B] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#24364B]/80 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#24364B]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="admin-password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                    placeholder="Enter admin password"
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#F7F7F3] border border-[#24364B]/20 text-sm text-[#24364B] focus:bg-white focus:border-[#24364B] focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-lg bg-[#D6A84F]/18 border border-[#D6A84F] text-xs font-medium text-[#24364B] leading-relaxed"
                >
                  {error}
                </div>
              )}

              {showConsoleTip && (
                <div className="p-3.5 rounded-lg bg-[#F7F7F3] border border-[#24364B]/15 text-xs text-[#24364B]/80 leading-relaxed">
                  To enable Email/Password login: open Firebase Console → Authentication → Sign-in method → enable Email/Password, create your admin user, or sign in instantly using the Google button above.
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full px-5 py-3 rounded-lg border border-[#24364B]/25 text-sm font-semibold text-[#24364B] hover:bg-[#24364B]/5 disabled:opacity-50 transition-colors cursor-pointer"
              >
                Sign in with Email &amp; Password
              </button>
            </form>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
