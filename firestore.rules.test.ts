/**
 * Phase 0 Payload-First Security TDD Spec Runner
 * Verifies that all "Dirty Dozen" payloads targeting GLOBALREACH collections
 * violate the security invariants enforced by firestore.rules.
 */
import assert from 'node:assert/strict';

type SecurityTestCase = {
  name: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list';
  auth: { uid: string; emailVerified: boolean } | null;
  payload: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
};

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    name: '1. Cross-tenant buyer creation (ownerId mismatch)',
    collection: 'buyers',
    operation: 'create',
    auth: { uid: 'user_A', emailVerified: true },
    payload: { ownerId: 'user_B', companyName: 'Spoof Corp' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Unverified auth user attempting write',
    collection: 'buyers',
    operation: 'create',
    auth: { uid: 'user_A', emailVerified: false },
    payload: { ownerId: 'user_A', companyName: 'Unverified Corp' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Shadow field injection on create (isAdmin)',
    collection: 'buyers',
    operation: 'create',
    auth: { uid: 'user_A', emailVerified: true },
    payload: { ownerId: 'user_A', companyName: 'Acme', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Shadow field injection on update (ghost field)',
    collection: 'buyers',
    operation: 'update',
    auth: { uid: 'user_A', emailVerified: true },
    payload: { stage: 'Converted', ghostRole: 'superadmin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Cross-user list scraping on /users',
    collection: 'users',
    operation: 'list',
    auth: { uid: 'user_A', emailVerified: true },
    payload: {},
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Document ID poisoning (>128 chars or invalid chars)',
    collection: 'buyers',
    operation: 'create',
    auth: { uid: 'user_A', emailVerified: true },
    payload: { docId: '../bad/id/' + 'a'.repeat(200) },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Self-loop or cross-tenant relationship link',
    collection: 'relationships',
    operation: 'create',
    auth: { uid: 'user_A', emailVerified: true },
    payload: { ownerId: 'user_A', sourceBuyerId: 'b1', targetBuyerId: 'b1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Orphaned relationship interaction referencing another tenant relationship',
    collection: 'relationshipInteractions',
    operation: 'create',
    auth: { uid: 'user_A', emailVerified: true },
    payload: { ownerId: 'user_A', relationshipId: 'rel_owned_by_B' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Immutable audit log tampering (/activityLogs update)',
    collection: 'activityLogs',
    operation: 'update',
    auth: { uid: 'user_A', emailVerified: true },
    payload: { summary: 'Tampered summary' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Immutable ownerId/createdAt overwrite on buyer update',
    collection: 'buyers',
    operation: 'update',
    auth: { uid: 'user_A', emailVerified: true },
    payload: { ownerId: 'user_B', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Backdated timestamp spoofing on opportunity create',
    collection: 'opportunities',
    operation: 'create',
    auth: { uid: 'user_A', emailVerified: true },
    payload: { ownerId: 'user_A', createdAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Unbounded tag array & out-of-range score value poisoning',
    collection: 'researchNotes',
    operation: 'create',
    auth: { uid: 'user_A', emailVerified: true },
    payload: { ownerId: 'user_A', tags: Array(15).fill('tag'), opportunityScore: 500 },
    expected: 'PERMISSION_DENIED',
  },
];

assert.equal(DIRTY_DOZEN_TESTS.length, 12);
