# GLOBALREACH Firestore Security Specification (Phase 0 TDD)

## 1. Core Data Invariants
1. **Strict Single-Tenant Per-User Isolation (`ownerId == request.auth.uid`)**: Every record in `buyers`, `opportunities`, `relationships`, `relationshipInteractions`, `tasks`, `workflowRules`, `notifications`, `communicationDrafts`, `researchCollections`, `researchNotes`, `customKpis`, `exportHistory`, and `activityLogs` MUST carry `ownerId == request.auth.uid`. Users can never read, list, create, update, or delete another user's records.
2. **PII Isolation**: `/users/{userId}` contains `email` and workspace preferences. `allow get` is strictly restricted to `userId == request.auth.uid`, and `allow list` is explicitly `false`.
3. **Referential Integrity on Create**:
   - `relationshipInteractions` MUST verify via `exists()` and `get()` that `relationshipId` exists and belongs to `request.auth.uid`.
   - `relationships` MUST verify that `sourceBuyerId` and `targetBuyerId` exist in `/buyers`, belong to `request.auth.uid`, and are not identical (`sourceBuyerId != targetBuyerId`).
   - `opportunities` with non-empty `relatedBuyerId` MUST verify the referenced buyer exists and belongs to `request.auth.uid`.
   - `researchNotes` with non-empty `collectionId` MUST verify the referenced collection exists and belongs to `request.auth.uid`.
4. **Immutable Ownership & Audit Logs**: `ownerId` and `createdAt` are immutable across all updates (`incoming().ownerId == existing().ownerId && incoming().createdAt == existing().createdAt`). `activityLogs`, `exportHistory`, and `relationshipInteractions` are append-only (`allow update: if false`).
5. **Temporal Integrity**: All `createdAt` fields MUST equal `request.time` on creation, and all `updatedAt` fields MUST equal `request.time` on both creation and update.
6. **Verified Auth & Volumetric Bounds**: All writes require `request.auth != null && request.auth.token.email_verified == true`. All document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and every string and array (`tags.size() <= 10`) is strictly length-bounded.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-Tenant Buyer Creation**: Authenticated User A creates `/buyers/b1` with `ownerId: "user_B"` -> `PERMISSION_DENIED`.
2. **Unverified Token Write**: Authenticated user with `email_verified: false` attempts to create a buyer -> `PERMISSION_DENIED`.
3. **Shadow Field Injection on Create**: Valid buyer create payload plus `"isAdmin": true` -> `PERMISSION_DENIED` (`hasOnly` check).
4. **Shadow Field Injection on Update**: Owner updates `/buyers/b1` with `stage: "Converted"` plus `"extraField": "hacked"` -> `PERMISSION_DENIED` (`affectedKeys().hasOnly(...)`).
5. **Cross-User List Scraping**: User A runs `list` on `/buyers` or `/users` -> `/users` `list` returns `PERMISSION_DENIED`; `/buyers` `list` fails unless filtered to `resource.data.ownerId == request.auth.uid`.
6. **ID Poisoning**: Creating `/buyers/` with a 300-character ID or invalid characters (`../etc`) -> `PERMISSION_DENIED` (`isValidId`).
7. **Self-Loop / Orphaned Relationship**: Creating `/relationships/r1` where `sourceBuyerId == targetBuyerId` or `targetBuyerId` belongs to User B -> `PERMISSION_DENIED`.
8. **Orphaned Relationship Interaction**: Creating `/relationshipInteractions/ri1` pointing to a `relationshipId` owned by User B -> `PERMISSION_DENIED`.
9. **Audit Log Tampering**: Updating `/activityLogs/log1` or `/exportHistory/exp1` -> `PERMISSION_DENIED` (`allow update: if false`).
10. **Immutable Field Overwrite**: Updating `/buyers/b1` while changing `ownerId` or `createdAt` -> `PERMISSION_DENIED`.
11. **Backdated Timestamp Spoofing**: Creating `/opportunities/o1` with a client-supplied past timestamp instead of `request.time` -> `PERMISSION_DENIED`.
12. **Unbounded Tag Array / Value Poisoning**: Creating `/researchNotes/n1` with 15 tags (`> 10`), non-string `tags[0]`, or `score: 500` -> `PERMISSION_DENIED`.
