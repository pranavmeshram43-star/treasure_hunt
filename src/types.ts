import type { Timestamp } from 'firebase/firestore';

export type EventStatus = 'draft' | 'active' | 'paused' | 'ended';
export type PuzzleType = 'direction_grid' | 'sudoku' | 'custom';

export interface AdminUserDoc {
  uid: string;
  email: string;
  displayName?: string;
  role: 'superadmin' | 'admin';
  createdAt?: Timestamp | null;
}

export interface TeamDoc {
  teamId: string;
  teamName: string;
  normalizedName: string;
  accessCode: string;
  credHash: string;
  progressKey: string;
  isActive: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface TeamSession {
  teamId: string;
  teamName: string;
  progressKey: string;
}

export interface TeamProgressDoc {
  teamId: string;
  teamName: string;
  isActive: boolean;
  completedStageIds: string[];
  currentStageNumber: number;
  finalCompleted: boolean;
  lastProofSecretId: string;
  startedAt?: Timestamp | null;
  completedAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
  progressKey?: string;
}

export interface PuzzleStageDoc {
  stageId: string;
  order: number;
  title: string;
  subtitle: string;
  puzzleType: PuzzleType;
  instructions: string;
  imageAssetId: string;
  imageUrl: string;
  hintText: string;
  hintPublished: boolean;
  enabled: boolean;
  updatedAt?: Timestamp | null;
}

export interface PuzzlePasswordMetaDoc {
  stageId: string;
  stageType: 'puzzle' | 'final';
  isConfigured: boolean;
  activeSecretId: string;
  updatedAt?: Timestamp | null;
}

export interface StorySection {
  id: string;
  heading: string;
  body: string;
}

export interface StoryContentDoc {
  title: string;
  subtitle: string;
  sections: StorySection[];
  isPublished: boolean;
  updatedAt?: Timestamp | null;
}

export interface StoryImageDoc {
  imageId: string;
  order: number;
  caption: string;
  imageAssetId: string;
  imageUrl: string;
  published: boolean;
  updatedAt?: Timestamp | null;
}

export interface MediaAssetDoc {
  assetId: string;
  mimeType: string;
  dataUrl: string;
  fileName: string;
  width: number;
  height: number;
  createdAt?: Timestamp | null;
}

export interface EventSettingsDoc {
  status: EventStatus;
  maintenanceMode: boolean;
  teamLoginEnabled: boolean;
  participantAccessEnabled: boolean;
  maintenanceMessage: string;
  eventTagline: string;
  eventIntro: string;
  updatedAt?: Timestamp | null;
}

export interface CountdownSettingsDoc {
  endingMessage: string;
  targetDate: string;
  targetTime: string;
  celebrationEnabled: boolean;
  updatedAt?: Timestamp | null;
}

export type AppView =
  | 'home'
  | 'team-login'
  | 'team-welcome'
  | 'game'
  | 'admin-login'
  | 'admin-dashboard';

export type AdminSection =
  | 'overview'
  | 'teams'
  | 'puzzles'
  | 'passwords'
  | 'hints'
  | 'story'
  | 'final-screen'
  | 'leaderboard'
  | 'settings';
