import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth } from './firebase';
import type {
  AppView,
  CountdownSettingsDoc,
  EventSettingsDoc,
  PuzzleStageDoc,
  TeamProgressDoc,
  TeamSession,
} from './types';
import {
  checkIsCurrentUserAdmin,
  DEFAULT_COUNTDOWN_SETTINGS,
  DEFAULT_EVENT_SETTINGS,
  loadEnabledPuzzles,
  subscribeCountdownSettings,
  subscribeEventSettings,
  subscribeTeamProgress,
} from './lib/firestoreService';
import {
  clearTeamSessionOnServer,
  restoreTeamSessionFromServer,
} from './lib/crypto';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomePage } from './pages/HomePage';
import { TeamLoginPage } from './pages/TeamLoginPage';
import { TeamWelcomePage } from './pages/TeamWelcomePage';
import { GamePlayPage } from './pages/GamePlayPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

function MainApp() {
  const [view, setView] = useState<AppView>('home');

  // Firebase Auth state for Admin RBAC
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // Team session & independent real-time progress
  const [sessionBootstrapped, setSessionBootstrapped] = useState(false);
  const [teamSession, setTeamSession] = useState<TeamSession | null>(null);
  const [teamProgress, setTeamProgress] = useState<TeamProgressDoc | null>(null);
  const [enabledPuzzles, setEnabledPuzzles] = useState<PuzzleStageDoc[]>([]);

  // Live Event & Countdown Settings
  const [eventSettings, setEventSettings] = useState<EventSettingsDoc>({
    ...DEFAULT_EVENT_SETTINGS,
    updatedAt: null,
  });
  const [countdownSettings, setCountdownSettings] = useState<CountdownSettingsDoc>({
    ...DEFAULT_COUNTDOWN_SETTINGS,
    updatedAt: null,
  });

  // Subscribe to Event Settings & Countdown Settings
  useEffect(() => {
    const unsubEvent = subscribeEventSettings(setEventSettings);
    const unsubCountdown = subscribeCountdownSettings(setCountdownSettings);
    return () => {
      unsubEvent();
      unsubCountdown();
    };
  }, []);

  // Auth Readiness Gate for Admin access
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        const resolvedEmail = user.email || user.providerData?.[0]?.email || null;
        const verified = await checkIsCurrentUserAdmin(
          user.uid,
          resolvedEmail,
          user.emailVerified
        );
        setIsAdmin(verified);
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Restore verified HttpOnly signed team session on refresh / tab reopen
  useEffect(() => {
    let active = true;
    restoreTeamSessionFromServer()
      .then((restored) => {
        if (!active) return;
        if (restored) {
          setTeamSession(restored);
          // Automatically resume game if URL path was /game or returning participant
          if (window.location.pathname === '/game') {
            setView('game');
          }
        }
        setSessionBootstrapped(true);
      })
      .catch(() => {
        if (active) setSessionBootstrapped(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Subscribe to active team's isolated progress document
  useEffect(() => {
    if (!teamSession?.progressKey) {
      setTeamProgress(null);
      return;
    }
    const unsub = subscribeTeamProgress(teamSession.progressKey, (prog) => {
      setTeamProgress(prog);
    });
    return unsub;
  }, [teamSession?.progressKey]);

  // Load enabled puzzle stages whenever entering welcome or game view
  useEffect(() => {
    if (view !== 'game' && view !== 'team-welcome') return;
    let active = true;
    loadEnabledPuzzles()
      .then((list) => {
        if (active) setEnabledPuzzles(list);
      })
      .catch(() => {
        if (active) setEnabledPuzzles([]);
      });
    return () => {
      active = false;
    };
  }, [view, teamProgress?.currentStageNumber]);

  // Guard direct URL bypass attempts (keep URL clean and route strictly through verified state)
  useEffect(() => {
    if (window.location.pathname === '/admin') {
      setView(isAdmin ? 'admin-dashboard' : 'admin-login');
    } else if (window.location.pathname === '/login') {
      setView('team-login');
    }
  }, [isAdmin]);

  const navigate = (next: AppView) => {
    setView(next);
    const pathMap: Record<AppView, string> = {
      home: '/',
      'team-login': '/login',
      'team-welcome': '/welcome',
      game: '/game',
      'admin-login': '/admin',
      'admin-dashboard': '/admin',
    };
    window.history.replaceState({}, '', pathMap[next]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTeamLogout = async () => {
    await clearTeamSessionOnServer();
    setTeamSession(null);
    setTeamProgress(null);
    navigate('home');
  };

  const handleAdminLogout = async () => {
    await signOut(auth);
    setIsAdmin(false);
    navigate('home');
  };

  const handleOpenAdmin = () => {
    if (authReady && isAdmin) {
      navigate('admin-dashboard');
    } else {
      navigate('admin-login');
    }
  };

  if (!sessionBootstrapped && view === 'game') {
    return (
      <div className="min-h-screen bg-[#F7F7F3] flex items-center justify-center text-sm text-[#24364B]/70">
        Restoring verified session...
      </div>
    );
  }

  if (view === 'admin-dashboard') {
    if (!authReady) {
      return (
        <div className="min-h-screen bg-[#F7F7F3] flex items-center justify-center text-sm text-[#24364B]/70">
          Verifying administrator credentials...
        </div>
      );
    }
    if (!isAdmin || !firebaseUser) {
      return (
        <AdminLoginPage
          onBackHome={() => navigate('home')}
          onAdminVerified={() => {
            setIsAdmin(true);
            navigate('admin-dashboard');
          }}
        />
      );
    }
    return (
      <AdminDashboardPage
        adminEmail={firebaseUser.email || 'Administrator'}
        eventSettings={eventSettings}
        countdownSettings={countdownSettings}
        onExitToSite={() => navigate('home')}
        onAdminLogout={handleAdminLogout}
      />
    );
  }

  if (view === 'admin-login') {
    return (
      <AdminLoginPage
        onBackHome={() => navigate('home')}
        onAdminVerified={() => {
          setIsAdmin(true);
          navigate('admin-dashboard');
        }}
      />
    );
  }

  if (view === 'team-login') {
    return (
      <TeamLoginPage
        eventSettings={eventSettings}
        onBackHome={() => navigate('home')}
        onOpenAdmin={handleOpenAdmin}
        onLoginSuccess={(session, progress) => {
          setTeamSession(session);
          setTeamProgress(progress);
          navigate('team-welcome');
        }}
      />
    );
  }

  if (view === 'team-welcome' && teamSession) {
    return (
      <TeamWelcomePage
        session={teamSession}
        progress={teamProgress}
        totalStages={enabledPuzzles.length || 5}
        onEnterHunt={() => navigate('game')}
        onLogout={handleTeamLogout}
      />
    );
  }

  if (view === 'game' && teamSession) {
    return (
      <GamePlayPage
        session={teamSession}
        progress={teamProgress}
        puzzles={enabledPuzzles}
        eventSettings={eventSettings}
        countdownSettings={countdownSettings}
        onLogout={handleTeamLogout}
      />
    );
  }

  return (
    <HomePage
      eventSettings={eventSettings}
      activeTeam={teamSession}
      onStartHunt={() => navigate('team-login')}
      onResumeHunt={() => navigate('game')}
      onOpenAdmin={handleOpenAdmin}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
