import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  AdminUserDoc,
  CountdownSettingsDoc,
  EventSettingsDoc,
  MediaAssetDoc,
  PuzzlePasswordMetaDoc,
  PuzzleStageDoc,
  PuzzleType,
  StoryContentDoc,
  StoryImageDoc,
  StorySection,
  TeamDoc,
  TeamProgressDoc,
  TeamSession,
} from '../types';
import {
  createTeamSessionOnServer,
  deriveStagePasswordHash,
  deriveTeamCredHash,
  generateRandomId,
  normalizeTeamName,
  prepareImageUpload,
} from './crypto';

export const DEFAULT_MARATHI_MESSAGE = 'शाब्बास रे पोरा झोप आता भेटू उद्या सकाळी';

export const DEFAULT_EVENT_SETTINGS: Omit<EventSettingsDoc, 'updatedAt'> = {
  status: 'active',
  maintenanceMode: false,
  teamLoginEnabled: true,
  participantAccessEnabled: true,
  maintenanceMessage:
    'HITECH TREASURE HUNT 2027 is temporarily paused by the event committee. All team progress is safely preserved.',
  eventTagline: 'Every Clue Has a Secret. Every Secret Has an Answer.',
  eventIntro:
    'Welcome to the official college-level online Treasure Hunt presented by HITECH COMPUTER. Admin-registered teams progress sequentially through five original cipher and logic puzzles before unlocking the Final Mystery narrative.',
};

export const DEFAULT_COUNTDOWN_SETTINGS: Omit<CountdownSettingsDoc, 'updatedAt'> = {
  endingMessage: DEFAULT_MARATHI_MESSAGE,
  targetDate: '2027-01-15',
  targetTime: '09:00',
  celebrationEnabled: true,
};

export const DEFAULT_PUZZLE_STAGES: Array<Omit<PuzzleStageDoc, 'updatedAt'>> = [
  {
    stageId: 'puzzle_1',
    order: 1,
    title: 'Puzzle 1 — Direction-Based Letter Grid',
    subtitle: 'Stage 01 · Spatial Cipher',
    puzzleType: 'direction_grid',
    instructions:
      'Examine the direction-based letter grid carefully. Trace each directional movement in sequence to reveal the hidden password for Stage 1. Use the zoom controls to inspect fine details.',
    imageAssetId: '',
    imageUrl: '',
    hintText: '',
    hintPublished: false,
    enabled: true,
  },
  {
    stageId: 'puzzle_2',
    order: 2,
    title: 'Puzzle 2 — Direction-Based Letter Grid',
    subtitle: 'Stage 02 · Directional Matrix',
    puzzleType: 'direction_grid',
    instructions:
      'Follow the directional path across the letter matrix carefully. Verify every turn and letter extraction to form the password for Stage 2.',
    imageAssetId: '',
    imageUrl: '',
    hintText: '',
    hintPublished: false,
    enabled: true,
  },
  {
    stageId: 'puzzle_3',
    order: 3,
    title: 'Puzzle 3 — Direction-Based Letter Grid',
    subtitle: 'Stage 03 · Coordinate Sequence',
    puzzleType: 'direction_grid',
    instructions:
      'Decode the directional grid coordinates step by step. Combine the resulting letters accurately to unlock Stage 4.',
    imageAssetId: '',
    imageUrl: '',
    hintText: '',
    hintPublished: false,
    enabled: true,
  },
  {
    stageId: 'puzzle_4',
    order: 4,
    title: 'Puzzle 4 — Direction-Based Letter Grid',
    subtitle: 'Stage 04 · Final Grid Cipher',
    puzzleType: 'direction_grid',
    instructions:
      'Solve the fourth directional letter grid carefully. Precision matters—verify your extracted key before submitting to unlock the final puzzle stage.',
    imageAssetId: '',
    imageUrl: '',
    hintText: '',
    hintPublished: false,
    enabled: true,
  },
  {
    stageId: 'puzzle_5',
    order: 5,
    title: 'Puzzle 5 — Sudoku Puzzle',
    subtitle: 'Stage 05 · Logic Deduction',
    puzzleType: 'sudoku',
    instructions:
      'Complete the Sudoku logic puzzle according to the highlighted rules on the sheet to derive the key that unlocks The Final Mystery.',
    imageAssetId: '',
    imageUrl: '',
    hintText: '',
    hintPublished: false,
    enabled: true,
  },
];

export const DEFAULT_STORY_CONTENT: Omit<StoryContentDoc, 'updatedAt'> = {
  title: 'THE FINAL MYSTERY',
  subtitle: 'Unlocked upon solving all five stages of HITECH TREASURE HUNT 2027',
  sections: [
    {
      id: 'sec_intro',
      heading: 'Chapter I — The Sealed Archive',
      body: 'The administrator will publish the official Final Mystery narrative here for participating teams. Review every clue in the story and attached evidence carefully to deduce the final password.',
    },
  ],
  isPublished: false,
};

// In-memory cache for immutable write-once mediaAssets to minimize Firestore reads
const mediaCache = new Map<string, MediaAssetDoc>();

// ---------------------------------------------------------------------------
// Public & Participant Queries
// ---------------------------------------------------------------------------

export function subscribeEventSettings(
  onUpdate: (settings: EventSettingsDoc) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const ref = doc(db, 'eventSettings', 'main');
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        onUpdate(snap.data() as EventSettingsDoc);
      } else {
        onUpdate({ ...DEFAULT_EVENT_SETTINGS, updatedAt: null });
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, 'eventSettings/main');
      } catch (e) {
        onError?.(e instanceof Error ? e : new Error(String(e)));
      }
    }
  );
}

export function subscribeCountdownSettings(
  onUpdate: (settings: CountdownSettingsDoc) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const ref = doc(db, 'countdownSettings', 'main');
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        onUpdate(snap.data() as CountdownSettingsDoc);
      } else {
        onUpdate({ ...DEFAULT_COUNTDOWN_SETTINGS, updatedAt: null });
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, 'countdownSettings/main');
      } catch (e) {
        onError?.(e instanceof Error ? e : new Error(String(e)));
      }
    }
  );
}

export async function getMediaAsset(assetId: string): Promise<MediaAssetDoc | null> {
  if (!assetId) return null;
  const cached = mediaCache.get(assetId);
  if (cached) return cached;
  try {
    const snap = await getDoc(doc(db, 'mediaAssets', assetId));
    if (!snap.exists()) return null;
    const data = snap.data() as MediaAssetDoc;
    mediaCache.set(assetId, data);
    return data;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `mediaAssets/${assetId}`);
  }
}

export async function loadEnabledPuzzles(): Promise<PuzzleStageDoc[]> {
  try {
    const q = query(
      collection(db, 'puzzleStages'),
      where('enabled', '==', true),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as PuzzleStageDoc)
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'puzzleStages');
  }
}

export async function loadPublishedStory(): Promise<{
  content: StoryContentDoc | null;
  images: StoryImageDoc[];
}> {
  let content: StoryContentDoc | null = null;
  try {
    const contentSnap = await getDoc(doc(db, 'storyContent', 'main'));
    if (contentSnap.exists()) {
      const data = contentSnap.data() as StoryContentDoc;
      if (data.isPublished) content = data;
    }
  } catch {
    // Story not yet published or denied for non-published draft
    content = null;
  }

  let images: StoryImageDoc[] = [];
  if (content) {
    try {
      const q = query(
        collection(db, 'storyImages'),
        where('published', '==', true),
        limit(50)
      );
      const imgSnap = await getDocs(q);
      images = imgSnap.docs
        .map((d) => d.data() as StoryImageDoc)
        .sort((a, b) => a.order - b.order);
    } catch {
      images = [];
    }
  }
  return { content, images };
}

export async function loginTeam(
  teamName: string,
  accessCode: string
): Promise<{ session: TeamSession; progress: TeamProgressDoc }> {
  const cleanName = teamName.trim();
  const cleanCode = accessCode.trim();
  if (cleanName.length < 2 || cleanCode.length < 4) {
    throw new Error('Invalid Team Name or Access Code.');
  }

  // Check event status first so we give clear, accurate feedback
  const settingsSnap = await getDoc(doc(db, 'eventSettings', 'main'));
  if (settingsSnap.exists()) {
    const settings = settingsSnap.data() as EventSettingsDoc;
    if (settings.maintenanceMode) {
      throw new Error(settings.maintenanceMessage || 'The event is currently in maintenance mode.');
    }
    if (!settings.participantAccessEnabled || settings.status !== 'active') {
      throw new Error('The Treasure Hunt is currently paused or not active.');
    }
    if (!settings.teamLoginEnabled) {
      throw new Error('Team login is currently disabled by the event administrator.');
    }
  } else {
    throw new Error('The event has not been activated by the administrator yet.');
  }

  const credHash = await deriveTeamCredHash(cleanName, cleanCode);

  let authSnap;
  try {
    authSnap = await getDoc(doc(db, 'teamAuth', credHash));
  } catch {
    throw new Error('Invalid Team Name or Access Code.');
  }

  if (!authSnap.exists()) {
    throw new Error('Invalid Team Name or Access Code.');
  }

  const authData = authSnap.data() as {
    teamId: string;
    teamName: string;
    progressKey: string;
    isActive: boolean;
  };

  if (!authData.isActive) {
    throw new Error('This team account has been disabled by the administrator.');
  }

  const progressSnap = await getDoc(doc(db, 'teamProgress', authData.progressKey));
  if (!progressSnap.exists()) {
    throw new Error('Team progress record is unavailable. Please contact the administrator.');
  }

  const progress = {
    ...(progressSnap.data() as TeamProgressDoc),
    progressKey: authData.progressKey,
  };

  if (!progress.isActive) {
    throw new Error('This team account has been disabled by the administrator.');
  }

  const session: TeamSession = {
    teamId: authData.teamId,
    teamName: authData.teamName,
    progressKey: authData.progressKey,
  };

  await createTeamSessionOnServer(session);

  return { session, progress };
}

export function subscribeTeamProgress(
  progressKey: string,
  onUpdate: (progress: TeamProgressDoc | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const ref = doc(db, 'teamProgress', progressKey);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onUpdate(null);
      } else {
        onUpdate({ ...(snap.data() as TeamProgressDoc), progressKey });
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, `teamProgress/${progressKey}`);
      } catch (e) {
        onError?.(e instanceof Error ? e : new Error(String(e)));
      }
    }
  );
}

/**
 * Verifies a puzzle password cryptographically against /puzzleSecrets/{hash}
 * and atomically updates /teamProgress/{progressKey}.
 * Cloud Firestore Security Rules independently enforce the exact secret proof,
 * sequential step increment (+1), active event state, and no-replay invariant.
 */
export async function verifyAndUnlockPuzzle(
  progressKey: string,
  currentProgress: TeamProgressDoc,
  stageId: string,
  submittedPassword: string
): Promise<{ success: boolean; message: string }> {
  const trimmed = submittedPassword.trim();
  if (!trimmed) {
    return { success: false, message: 'Incorrect password! Try again.' };
  }

  const secretId = await deriveStagePasswordHash(stageId, trimmed);

  let secretSnap;
  try {
    secretSnap = await getDoc(doc(db, 'puzzleSecrets', secretId));
  } catch {
    return { success: false, message: 'Verification unavailable while event is paused.' };
  }

  if (!secretSnap.exists()) {
    return { success: false, message: 'Incorrect password! Try again.' };
  }

  const secretData = secretSnap.data() as { stageId: string; stageType: string };
  if (secretData.stageId !== stageId || secretData.stageType !== 'puzzle') {
    return { success: false, message: 'Incorrect password! Try again.' };
  }

  if (currentProgress.completedStageIds.includes(stageId)) {
    return { success: true, message: 'Stage already completed.' };
  }

  const nextCompleted = [...currentProgress.completedStageIds, stageId];
  const updatePayload: Record<string, unknown> = {
    completedStageIds: nextCompleted,
    currentStageNumber: currentProgress.currentStageNumber + 1,
    lastProofSecretId: secretId,
    updatedAt: serverTimestamp(),
  };

  if (!currentProgress.startedAt) {
    updatePayload.startedAt = serverTimestamp();
  }

  try {
    await updateDoc(doc(db, 'teamProgress', progressKey), updatePayload);
    return { success: true, message: 'Stage unlocked!' };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `teamProgress/${progressKey}`);
  }
}

export async function verifyAndUnlockFinalVictory(
  progressKey: string,
  submittedPassword: string
): Promise<{ success: boolean; message: string }> {
  const trimmed = submittedPassword.trim();
  if (!trimmed) {
    return { success: false, message: 'Incorrect password! Try again.' };
  }

  const secretId = await deriveStagePasswordHash('final_story', trimmed);

  let secretSnap;
  try {
    secretSnap = await getDoc(doc(db, 'puzzleSecrets', secretId));
  } catch {
    return { success: false, message: 'Verification unavailable while event is paused.' };
  }

  if (!secretSnap.exists()) {
    return { success: false, message: 'Incorrect password! Try again.' };
  }

  const secretData = secretSnap.data() as { stageId: string; stageType: string };
  if (secretData.stageType !== 'final') {
    return { success: false, message: 'Incorrect password! Try again.' };
  }

  try {
    await updateDoc(doc(db, 'teamProgress', progressKey), {
      finalCompleted: true,
      lastProofSecretId: secretId,
      completedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { success: true, message: 'Final Mystery solved!' };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `teamProgress/${progressKey}`);
  }
}

// ---------------------------------------------------------------------------
// Admin Verification & Bootstrap
// ---------------------------------------------------------------------------

export async function checkIsCurrentUserAdmin(
  uid: string,
  email: string | null,
  emailVerified: boolean
): Promise<boolean> {
  const normalized = (email || '').trim().toLowerCase();

  if (normalized === 'parthpise67@gmail.com' && emailVerified) {
    try {
      const ref = doc(db, 'admins', uid);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          uid,
          email: normalized,
          displayName: 'Event Administrator',
          role: 'superadmin',
          createdAt: serverTimestamp(),
        });
      }
    } catch {
      // Already authorized by bootstrapped Super Admin rule
    }
    return true;
  }

  // Check if authorized via /adminEmails allowlist
  if (normalized && emailVerified) {
    try {
      const allowSnap = await getDoc(doc(db, 'adminEmails', normalized));
      if (allowSnap.exists()) {
        try {
          const adminRef = doc(db, 'admins', uid);
          const existingAdmin = await getDoc(adminRef);
          if (!existingAdmin.exists()) {
            await setDoc(adminRef, {
              uid,
              email: normalized,
              displayName: 'Committee Administrator',
              role: 'admin',
              createdAt: serverTimestamp(),
            });
          }
        } catch {
          // Already authorized via adminEmails rule
        }
        return true;
      }
    } catch {
      // Not in allowlist
    }
  }

  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function initializeDefaultEventData(): Promise<void> {
  try {
    const batch = writeBatch(db);

    const eventRef = doc(db, 'eventSettings', 'main');
    const eventSnap = await getDoc(eventRef);
    if (!eventSnap.exists()) {
      batch.set(eventRef, {
        ...DEFAULT_EVENT_SETTINGS,
        updatedAt: serverTimestamp(),
      });
    }

    const countdownRef = doc(db, 'countdownSettings', 'main');
    const countdownSnap = await getDoc(countdownRef);
    if (!countdownSnap.exists()) {
      batch.set(countdownRef, {
        ...DEFAULT_COUNTDOWN_SETTINGS,
        updatedAt: serverTimestamp(),
      });
    }

    const storyRef = doc(db, 'storyContent', 'main');
    const storySnap = await getDoc(storyRef);
    if (!storySnap.exists()) {
      batch.set(storyRef, {
        ...DEFAULT_STORY_CONTENT,
        updatedAt: serverTimestamp(),
      });
    }

    const existingStagesSnap = await getDocs(query(collection(db, 'puzzleStages'), limit(1)));
    if (existingStagesSnap.empty) {
      for (const stage of DEFAULT_PUZZLE_STAGES) {
        batch.set(doc(db, 'puzzleStages', stage.stageId), {
          ...stage,
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'initializeDefaultEventData');
  }
}

// ---------------------------------------------------------------------------
// Admin: Team Management
// ---------------------------------------------------------------------------

export function subscribeAllTeams(
  onUpdate: (teams: TeamDoc[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'teams'), orderBy('createdAt', 'desc'), limit(250));
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(snap.docs.map((d) => d.data() as TeamDoc));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'teams');
      } catch (e) {
        onError?.(e instanceof Error ? e : new Error(String(e)));
      }
    }
  );
}

export function subscribeAllTeamProgress(
  onUpdate: (records: TeamProgressDoc[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'teamProgress'), limit(250));
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(
        snap.docs.map((d) => ({
          ...(d.data() as TeamProgressDoc),
          progressKey: d.id,
        }))
      );
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'teamProgress');
      } catch (e) {
        onError?.(e instanceof Error ? e : new Error(String(e)));
      }
    }
  );
}

export async function adminCreateTeam(
  teamName: string,
  accessCode: string,
  existingTeams: TeamDoc[]
): Promise<void> {
  const cleanName = teamName.trim().replace(/\s+/g, ' ');
  const cleanCode = accessCode.trim();
  const normalizedName = normalizeTeamName(cleanName);

  if (cleanName.length < 2 || cleanName.length > 80) {
    throw new Error('Team Name must be between 2 and 80 characters.');
  }
  if (cleanCode.length < 4 || cleanCode.length > 64) {
    throw new Error('Access Code must be between 4 and 64 characters.');
  }
  if (existingTeams.some((t) => t.normalizedName === normalizedName)) {
    throw new Error('A team with this name already exists.');
  }
  if (existingTeams.some((t) => t.accessCode === cleanCode)) {
    throw new Error('Each team must have its own unique access code.');
  }

  const teamId = generateRandomId('team', 12);
  const progressKey = generateRandomId('prog', 28);
  const credHash = await deriveTeamCredHash(cleanName, cleanCode);

  const batch = writeBatch(db);
  batch.set(doc(db, 'teams', teamId), {
    teamId,
    teamName: cleanName,
    normalizedName,
    accessCode: cleanCode,
    credHash,
    progressKey,
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'teamAuth', credHash), {
    teamId,
    teamName: cleanName,
    progressKey,
    isActive: true,
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'teamProgress', progressKey), {
    teamId,
    teamName: cleanName,
    isActive: true,
    completedStageIds: [],
    currentStageNumber: 1,
    finalCompleted: false,
    lastProofSecretId: '',
    startedAt: null,
    completedAt: null,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `teams/${teamId}`);
  }
}

export async function adminUpdateTeam(
  team: TeamDoc,
  newTeamName: string,
  newAccessCode: string,
  allTeams: TeamDoc[]
): Promise<void> {
  const cleanName = newTeamName.trim().replace(/\s+/g, ' ');
  const cleanCode = newAccessCode.trim();
  const normalizedName = normalizeTeamName(cleanName);

  if (cleanName.length < 2 || cleanName.length > 80) {
    throw new Error('Team Name must be between 2 and 80 characters.');
  }
  if (cleanCode.length < 4 || cleanCode.length > 64) {
    throw new Error('Access Code must be between 4 and 64 characters.');
  }
  if (allTeams.some((t) => t.teamId !== team.teamId && t.normalizedName === normalizedName)) {
    throw new Error('Another team already uses that name.');
  }
  if (allTeams.some((t) => t.teamId !== team.teamId && t.accessCode === cleanCode)) {
    throw new Error('Another team already uses that access code.');
  }

  const newCredHash = await deriveTeamCredHash(cleanName, cleanCode);
  const batch = writeBatch(db);

  if (newCredHash !== team.credHash) {
    batch.delete(doc(db, 'teamAuth', team.credHash));
  }

  batch.set(doc(db, 'teamAuth', newCredHash), {
    teamId: team.teamId,
    teamName: cleanName,
    progressKey: team.progressKey,
    isActive: team.isActive,
    updatedAt: serverTimestamp(),
  });

  batch.update(doc(db, 'teams', team.teamId), {
    teamName: cleanName,
    normalizedName,
    accessCode: cleanCode,
    credHash: newCredHash,
    updatedAt: serverTimestamp(),
  });

  batch.update(doc(db, 'teamProgress', team.progressKey), {
    teamName: cleanName,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `teams/${team.teamId}`);
  }
}

export async function adminToggleTeamActive(team: TeamDoc, isActive: boolean): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'teams', team.teamId), {
    isActive,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'teamAuth', team.credHash), {
    isActive,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'teamProgress', team.progressKey), {
    isActive,
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `teams/${team.teamId}`);
  }
}

export async function adminResetTeamProgress(progressKey: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'teamProgress', progressKey), {
      completedStageIds: [],
      currentStageNumber: 1,
      finalCompleted: false,
      lastProofSecretId: '',
      startedAt: null,
      completedAt: null,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `teamProgress/${progressKey}`);
  }
}

export async function adminResetAllTeamsProgress(teams: TeamDoc[]): Promise<void> {
  const batch = writeBatch(db);
  for (const team of teams) {
    batch.update(doc(db, 'teamProgress', team.progressKey), {
      completedStageIds: [],
      currentStageNumber: 1,
      finalCompleted: false,
      lastProofSecretId: '',
      startedAt: null,
      completedAt: null,
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'teamProgress/*');
  }
}

export async function adminDeleteTeam(team: TeamDoc): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'teams', team.teamId));
  batch.delete(doc(db, 'teamAuth', team.credHash));
  batch.delete(doc(db, 'teamProgress', team.progressKey));
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `teams/${team.teamId}`);
  }
}

// ---------------------------------------------------------------------------
// Admin: Puzzle & Media Management
// ---------------------------------------------------------------------------

export function subscribeAllPuzzleStages(
  onUpdate: (stages: PuzzleStageDoc[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'puzzleStages'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const stages = snap.docs
        .map((d) => d.data() as PuzzleStageDoc)
        .sort((a, b) => a.order - b.order);
      onUpdate(stages);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'puzzleStages');
      } catch (e) {
        onError?.(e instanceof Error ? e : new Error(String(e)));
      }
    }
  );
}

export async function adminUploadMediaAsset(file: File): Promise<string> {
  const prepared = await prepareImageUpload(file);
  const assetId = generateRandomId('img', 16);
  const payload: MediaAssetDoc = {
    assetId,
    mimeType: prepared.mimeType,
    dataUrl: prepared.dataUrl,
    fileName: prepared.fileName,
    width: prepared.width,
    height: prepared.height,
  };
  try {
    await setDoc(doc(db, 'mediaAssets', assetId), {
      ...payload,
      createdAt: serverTimestamp(),
    });
    mediaCache.set(assetId, payload);
    return assetId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `mediaAssets/${assetId}`);
  }
}

export async function adminSavePuzzleStage(
  stage: Omit<PuzzleStageDoc, 'updatedAt'>
): Promise<void> {
  try {
    await setDoc(doc(db, 'puzzleStages', stage.stageId), {
      ...stage,
      title: stage.title.trim().slice(0, 140),
      subtitle: stage.subtitle.trim().slice(0, 140),
      instructions: stage.instructions.slice(0, 4000),
      hintText: stage.hintText.slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `puzzleStages/${stage.stageId}`);
  }
}

export async function adminCreateCustomPuzzleStage(
  order: number,
  title: string,
  puzzleType: PuzzleType
): Promise<void> {
  const stageId = generateRandomId('puzzle', 8);
  await adminSavePuzzleStage({
    stageId,
    order,
    title: title.trim() || `Puzzle ${order}`,
    subtitle: `Stage ${String(order).padStart(2, '0')} · Custom Challenge`,
    puzzleType,
    instructions: 'Analyze the puzzle carefully and enter the answer below to unlock the next stage.',
    imageAssetId: '',
    imageUrl: '',
    hintText: '',
    hintPublished: false,
    enabled: true,
  });
}

export async function adminReorderPuzzleStages(orderedStages: PuzzleStageDoc[]): Promise<void> {
  const batch = writeBatch(db);
  orderedStages.forEach((stage, index) => {
    batch.update(doc(db, 'puzzleStages', stage.stageId), {
      order: index + 1,
      updatedAt: serverTimestamp(),
    });
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'puzzleStages/reorder');
  }
}

export async function adminDeletePuzzleStage(stage: PuzzleStageDoc): Promise<void> {
  try {
    await deleteDoc(doc(db, 'puzzleStages', stage.stageId));
    if (stage.imageAssetId) {
      await deleteDoc(doc(db, 'mediaAssets', stage.imageAssetId)).catch(() => {});
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `puzzleStages/${stage.stageId}`);
  }
}

// ---------------------------------------------------------------------------
// Admin: Password Manager (Zero hardcoded passwords, pure SHA-256 secrets)
// ---------------------------------------------------------------------------

export function subscribePasswordMeta(
  onUpdate: (meta: Record<string, PuzzlePasswordMetaDoc>) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'puzzlePasswordMeta'), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      const map: Record<string, PuzzlePasswordMetaDoc> = {};
      snap.docs.forEach((d) => {
        const data = d.data() as PuzzlePasswordMetaDoc;
        map[data.stageId] = data;
      });
      onUpdate(map);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'puzzlePasswordMeta');
      } catch (e) {
        onError?.(e instanceof Error ? e : new Error(String(e)));
      }
    }
  );
}

export async function adminSetStagePassword(
  stageId: string,
  stageType: 'puzzle' | 'final',
  newPlaintextPassword: string,
  previousSecretId?: string
): Promise<void> {
  const trimmed = newPlaintextPassword.trim();
  if (trimmed.length < 1 || trimmed.length > 160) {
    throw new Error('Password must be between 1 and 160 characters.');
  }

  const secretId = await deriveStagePasswordHash(stageId, trimmed);
  const batch = writeBatch(db);

  if (previousSecretId && previousSecretId !== secretId) {
    batch.delete(doc(db, 'puzzleSecrets', previousSecretId));
  }

  batch.set(doc(db, 'puzzleSecrets', secretId), {
    secretId,
    stageId,
    stageType,
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'puzzlePasswordMeta', stageId), {
    stageId,
    stageType,
    isConfigured: true,
    activeSecretId: secretId,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `puzzleSecrets/${stageId}`);
  }
}

// ---------------------------------------------------------------------------
// Admin: Final Mystery Story & Images
// ---------------------------------------------------------------------------

export function subscribeAdminStory(
  onContent: (content: StoryContentDoc) => void,
  onImages: (images: StoryImageDoc[]) => void
): Unsubscribe {
  const unsub1 = onSnapshot(
    doc(db, 'storyContent', 'main'),
    (snap) => {
      if (snap.exists()) {
        onContent(snap.data() as StoryContentDoc);
      } else {
        onContent({ ...DEFAULT_STORY_CONTENT, updatedAt: null });
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, 'storyContent/main');
    }
  );

  const unsub2 = onSnapshot(
    query(collection(db, 'storyImages'), limit(50)),
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as StoryImageDoc)
        .sort((a, b) => a.order - b.order);
      onImages(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'storyImages');
    }
  );

  return () => {
    unsub1();
    unsub2();
  };
}

export async function adminSaveStoryContent(
  title: string,
  subtitle: string,
  sections: StorySection[],
  isPublished: boolean,
  storyImages: StoryImageDoc[]
): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(db, 'storyContent', 'main'), {
    title: title.trim().slice(0, 160) || 'THE FINAL MYSTERY',
    subtitle: subtitle.trim().slice(0, 240),
    sections: sections.slice(0, 40).map((s) => ({
      id: s.id,
      heading: s.heading.slice(0, 160),
      body: s.body.slice(0, 4000),
    })),
    isPublished,
    updatedAt: serverTimestamp(),
  });

  // Keep storyImages published status synchronized with story publish state
  for (const img of storyImages) {
    batch.update(doc(db, 'storyImages', img.imageId), {
      published: isPublished,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'storyContent/main');
  }
}

export async function adminAddStoryImage(
  file: File,
  caption: string,
  order: number,
  published: boolean
): Promise<void> {
  const imageAssetId = await adminUploadMediaAsset(file);
  const imageId = generateRandomId('simg', 12);
  try {
    await setDoc(doc(db, 'storyImages', imageId), {
      imageId,
      order,
      caption: caption.trim().slice(0, 240),
      imageAssetId,
      imageUrl: '',
      published,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `storyImages/${imageId}`);
  }
}

export async function adminReplaceStoryImage(
  existing: StoryImageDoc,
  file: File
): Promise<void> {
  const newAssetId = await adminUploadMediaAsset(file);
  try {
    await updateDoc(doc(db, 'storyImages', existing.imageId), {
      imageAssetId: newAssetId,
      imageUrl: '',
      updatedAt: serverTimestamp(),
    });
    if (existing.imageAssetId) {
      await deleteDoc(doc(db, 'mediaAssets', existing.imageAssetId)).catch(() => {});
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `storyImages/${existing.imageId}`);
  }
}

export async function adminUpdateStoryImageCaption(
  imageId: string,
  caption: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'storyImages', imageId), {
      caption: caption.trim().slice(0, 240),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `storyImages/${imageId}`);
  }
}

export async function adminReorderStoryImages(ordered: StoryImageDoc[]): Promise<void> {
  const batch = writeBatch(db);
  ordered.forEach((img, index) => {
    batch.update(doc(db, 'storyImages', img.imageId), {
      order: index,
      updatedAt: serverTimestamp(),
    });
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'storyImages/reorder');
  }
}

export async function adminDeleteStoryImage(img: StoryImageDoc): Promise<void> {
  try {
    await deleteDoc(doc(db, 'storyImages', img.imageId));
    if (img.imageAssetId) {
      await deleteDoc(doc(db, 'mediaAssets', img.imageAssetId)).catch(() => {});
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `storyImages/${img.imageId}`);
  }
}

// ---------------------------------------------------------------------------
// Admin: Event & Countdown Settings
// ---------------------------------------------------------------------------

export async function adminSaveEventSettings(
  settings: Omit<EventSettingsDoc, 'updatedAt'>
): Promise<void> {
  try {
    await setDoc(doc(db, 'eventSettings', 'main'), {
      ...settings,
      maintenanceMessage: settings.maintenanceMessage.slice(0, 400),
      eventTagline: settings.eventTagline.slice(0, 200),
      eventIntro: settings.eventIntro.slice(0, 1200),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'eventSettings/main');
  }
}

export async function adminSaveCountdownSettings(
  settings: Omit<CountdownSettingsDoc, 'updatedAt'>
): Promise<void> {
  try {
    await setDoc(doc(db, 'countdownSettings', 'main'), {
      endingMessage: settings.endingMessage.trim().slice(0, 500) || DEFAULT_MARATHI_MESSAGE,
      targetDate: settings.targetDate.slice(0, 32),
      targetTime: settings.targetTime.slice(0, 32),
      celebrationEnabled: settings.celebrationEnabled,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'countdownSettings/main');
  }
}

export async function adminListAdmins(): Promise<AdminUserDoc[]> {
  try {
    const snap = await getDocs(query(collection(db, 'admins'), limit(50)));
    return snap.docs.map((d) => d.data() as AdminUserDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admins');
  }
}

export function subscribeAuthorizedAdminEmails(
  onUpdate: (emails: Array<{ email: string; addedBy: string; role: string }>) => void
): Unsubscribe {
  const q = query(collection(db, 'adminEmails'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(
        snap.docs.map((d) => d.data() as { email: string; addedBy: string; role: string })
      );
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'adminEmails');
    }
  );
}

export async function adminAddAuthorizedEmail(
  rawEmail: string,
  addedByEmail: string
): Promise<void> {
  const normalized = rawEmail.trim().toLowerCase();
  if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(normalized) || normalized.length > 254) {
    throw new Error('Please enter a valid email address.');
  }
  try {
    await setDoc(doc(db, 'adminEmails', normalized), {
      email: normalized,
      addedBy: (addedByEmail || 'parthpise67@gmail.com').slice(0, 254),
      role: 'admin',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `adminEmails/${normalized}`);
  }
}

export async function adminRemoveAuthorizedEmail(email: string): Promise<void> {
  const normalized = email.trim().toLowerCase();
  try {
    await deleteDoc(doc(db, 'adminEmails', normalized));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `adminEmails/${normalized}`);
  }
}
