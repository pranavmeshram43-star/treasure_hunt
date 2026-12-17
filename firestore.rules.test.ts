/**
 * Security Rules Verification Suite — HITECH TREASURE HUNT 2027
 * Documents the 12 adversarial payloads ("Dirty Dozen") enforced by firestore.rules.
 */
export interface SecurityTestCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actor: 'anonymous' | 'participant' | 'spoofed_admin' | 'non_admin_user';
  expected: 'PERMISSION_DENIED';
  enforcedBy: string;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Self-Registration Attack',
    collection: '/teams/rogue_team',
    operation: 'create',
    actor: 'anonymous',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isAdmin() required on /teams create',
  },
  {
    id: 2,
    name: 'Team Enumeration Attack',
    collection: '/teamAuth',
    operation: 'list',
    actor: 'participant',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'allow list: if isAdmin() on /teamAuth and /teams',
  },
  {
    id: 3,
    name: 'Password Hash Scraping',
    collection: '/puzzleSecrets',
    operation: 'list',
    actor: 'participant',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'allow list: if isAdmin() on /puzzleSecrets and /puzzlePasswordMeta',
  },
  {
    id: 4,
    name: 'Stage Skipping Attack',
    collection: '/teamProgress/{progressKey}',
    operation: 'update',
    actor: 'participant',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().currentStageNumber == existing().currentStageNumber + 1',
  },
  {
    id: 5,
    name: 'Fake Proof Attack',
    collection: '/teamProgress/{progressKey}',
    operation: 'update',
    actor: 'participant',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'exists(/databases/$(database)/documents/puzzleSecrets/$(incoming().lastProofSecretId))',
  },
  {
    id: 6,
    name: 'Password Replay Attack',
    collection: '/teamProgress/{progressKey}',
    operation: 'update',
    actor: 'participant',
    expected: 'PERMISSION_DENIED',
    enforcedBy: '!(secret.stageId in existing().completedStageIds)',
  },
  {
    id: 7,
    name: 'Victory Bypass Attack',
    collection: '/teamProgress/{progressKey}',
    operation: 'update',
    actor: 'participant',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidFinalVictoryTransition() requires secret.stageType == final',
  },
  {
    id: 8,
    name: 'Shadow Field Injection',
    collection: '/teamProgress/{progressKey}',
    operation: 'update',
    actor: 'participant',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidTeamProgress(incoming()) enforces strict keys().hasOnly()',
  },
  {
    id: 9,
    name: 'Paused Event Tampering',
    collection: '/teamProgress/{progressKey}',
    operation: 'update',
    actor: 'participant',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isEventLiveForParticipants() checks status == active && participantAccessEnabled && !maintenanceMode',
  },
  {
    id: 10,
    name: 'Admin Role Escalation',
    collection: '/admins/{uid}',
    operation: 'create',
    actor: 'non_admin_user',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isAdmin() required on /admins create',
  },
  {
    id: 11,
    name: 'Unverified Admin Email Spoof',
    collection: '/teams',
    operation: 'list',
    actor: 'spoofed_admin',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'request.auth.token.email_verified == true in isAdmin()',
  },
  {
    id: 12,
    name: 'Resource Poisoning / ID Injection',
    collection: '/puzzleStages/{oversizedId}',
    operation: 'get',
    actor: 'anonymous',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidId() limits ID length <= 128 and enforces ^[a-zA-Z0-9_\\-]+$',
  },
];
