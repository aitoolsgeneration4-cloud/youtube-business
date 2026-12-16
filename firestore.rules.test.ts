// Security rules assertion checklist corresponding to security_spec.md ("Dirty Dozen")
export const DIRTY_DOZEN_CASES = [
  { id: 1, label: 'Unauthenticated write to /projects/p1', expected: 'PERMISSION_DENIED' },
  { id: 2, label: 'Unverified email user writing to /projects/p1', expected: 'PERMISSION_DENIED' },
  { id: 3, label: 'User self-assigning role: admin on /users/{uid}', expected: 'PERMISSION_DENIED' },
  { id: 4, label: 'User self-upgrading plan: business on /users/{uid}', expected: 'PERMISSION_DENIED' },
  { id: 5, label: 'Blocked user setting status: active on /users/{uid}', expected: 'PERMISSION_DENIED' },
  { id: 6, label: 'User A reading /users/userB PII', expected: 'PERMISSION_DENIED' },
  { id: 7, label: 'Non-admin listing /users collection', expected: 'PERMISSION_DENIED' },
  { id: 8, label: 'User A creating /projects/p1 with ownerId: userB', expected: 'PERMISSION_DENIED' },
  { id: 9, label: 'Shadow field injection on /projects/p1', expected: 'PERMISSION_DENIED' },
  { id: 10, label: 'Oversized 200-char document ID on /projects', expected: 'PERMISSION_DENIED' },
  { id: 11, label: 'Non-admin fabricating /paymentRecords/pay1', expected: 'PERMISSION_DENIED' },
  { id: 12, label: 'Non-admin modifying /siteConfig/plans', expected: 'PERMISSION_DENIED' },
] as const;
