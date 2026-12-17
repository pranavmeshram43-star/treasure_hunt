# Security Specification — HITECH TREASURE HUNT 2027

## Data Invariants
1. **No Public Team Registration**: Only authenticated Admins can create, update, deactivate, or delete `/teams`, `/teamAuth`, and `/teamProgress` documents.
2. **Zero Credential Enumeration**: `/teams` and `/puzzlePasswordMeta` are strictly Admin-only. `/teamAuth` and `/puzzleSecrets` strictly deny `list` for non-admins and require exact 64-character lowercase SHA-256 hex document IDs for `get`.
3. **Server-Side Stage Unlock Integrity**: A team updating `/teamProgress/{progressKey}` can ONLY increment `currentStageNumber` by `+1` and append exactly 1 uncompleted `stageId` whose SHA-256 proof document exists in `/puzzleSecrets/{lastProofSecretId}` with `stageType == 'puzzle'`.
4. **Final Victory Lock**: Setting `finalCompleted: true` requires `existing().finalCompleted == false` and a valid `/puzzleSecrets/{lastProofSecretId}` document with `stageType == 'final'`. Once `finalCompleted == true`, non-admin updates are permanently locked.
5. **Event Access Gate**: Non-admin progress writes are rejected unless `/eventSettings/main` has `status == 'active'`, `participantAccessEnabled == true`, and `maintenanceMode == false`.
6. **Email Verification & RBAC**: Bootstrapped admin email requires `email_verified == true`. Non-admins cannot self-assign roles in `/admins`.

## The Dirty Dozen Adversarial Payloads
1. **Self-Registration Attack**: Unauthenticated user tries `create` on `/teams/rogue_team`. Expected: `PERMISSION_DENIED`.
2. **Team Enumeration Attack**: Unauthenticated user runs `list` on `/teamAuth` or `/teams` to scrape valid team credentials. Expected: `PERMISSION_DENIED`.
3. **Password Hash Scraping**: Participant runs `list` on `/puzzleSecrets` or `get` on `/puzzlePasswordMeta/puzzle_1`. Expected: `PERMISSION_DENIED`.
4. **Stage Skipping Attack**: Team at `currentStageNumber: 1` sends `currentStageNumber: 5` on `/teamProgress/{progressKey}`. Expected: `PERMISSION_DENIED`.
5. **Fake Proof Attack**: Team sends random 64-hex `lastProofSecretId` that does not exist in `/puzzleSecrets`. Expected: `PERMISSION_DENIED`.
6. **Password Replay Attack**: Team submits Puzzle 1's valid `secretId` a second time to unlock Puzzle 2 (stageId already in `completedStageIds`). Expected: `PERMISSION_DENIED`.
7. **Victory Bypass Attack**: Team sets `finalCompleted: true` using a `stageType == 'puzzle'` secret instead of `stageType == 'final'`. Expected: `PERMISSION_DENIED`.
8. **Shadow Field Injection**: Team adds `isAdmin: true` or `bonusPoints: 999` during `/teamProgress` update. Expected: `PERMISSION_DENIED`.
9. **Paused Event Tampering**: Team attempts stage unlock while `/eventSettings/main` has `status: 'paused'` or `participantAccessEnabled: false`. Expected: `PERMISSION_DENIED`.
10. **Admin Role Escalation**: Signed-in non-admin user tries `create` on `/admins/{theirUid}` with `role: 'superadmin'`. Expected: `PERMISSION_DENIED`.
11. **Unverified Admin Email Spoof**: Token with `email: 'parthpise67@gmail.com'` and `email_verified: false` tries reading `/teams`. Expected: `PERMISSION_DENIED`.
12. **Resource Poisoning / ID Injection**: Attacker passes 1.5KB junk document ID or oversized 2MB string to `/puzzleStages/{badId}` or `/teamProgress/{badId}`. Expected: `PERMISSION_DENIED`.
