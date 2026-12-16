# Security Specification — TubeBusiness AI Studio

## 1. Data Invariants
1. Every user-owned document (`projects`, `generations`, `downloads`, `channelItems`, `businessPromos`) must belong to `request.auth.uid` on creation (`ownerId == request.auth.uid`) and never transfer ownership on update.
2. Users cannot self-assign `role: "admin"`, upgrade their own `plan`, or unblock themselves (`status: "active"`) on `/users/{uid}`.
3. PII (`users/{uid}`) is strictly readable only by the document owner or a verified admin.
4. `paymentRecords` cannot be fabricated by non-admin clients; only admins can create or modify payment records.
5. `siteConfig` documents are publicly readable for storefront/tool metadata, and writable strictly by verified admins.
6. Every document ID matches `^[a-zA-Z0-9_\-]+$` and every string enforces explicit max length bounds.
7. All `createdAt` and `updatedAt` timestamps must equal `request.time`.

## 2. Adversarial Payloads ("Dirty Dozen")
1. Unauthenticated write to `/projects/p1` -> DENIED.
2. Unverified email user writing to `/projects/p1` -> DENIED.
3. User A creating `/users/userA` with `role: "admin"` -> DENIED.
4. User A updating `/users/userA` with `plan: "business"` -> DENIED.
5. User A updating `/users/userA` with `status: "active"` when blocked -> DENIED.
6. User A reading `/users/userB` (PII leak) -> DENIED.
7. User A listing `/users` collection -> DENIED.
8. User A creating `/projects/p1` with `ownerId: "userB"` -> DENIED.
9. User A updating `/projects/p1` to inject shadow field `isVerified: true` -> DENIED.
10. User A writing 200-char ID `/projects/<200 chars>` -> DENIED.
11. User A creating `/paymentRecords/pay1` with `status: "succeeded"` -> DENIED.
12. User A writing `/siteConfig/plans` -> DENIED.
