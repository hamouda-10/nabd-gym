# Security Specification — Nabd Pro Gym Management Platform

## 1. Data Invariants
1. Every private club document under `/clubs/{clubId}` and every subcollection document beneath it MUST belong strictly to `ownerId == clubId == request.auth.uid`.
2. Users must be authenticated via verified Google Sign-In (`request.auth != null && request.auth.token.email_verified == true`) for all write operations and private reads.
3. No shadow fields are permitted: every `create` enforces `hasAll` and `hasOnly`, and every `update` enforces `affectedKeys().hasOnly(...)` combined with the full `isValid[Entity](incoming())` helper.
4. Immutable ownership & creation timestamps (`ownerId`, `createdAt`) cannot be modified after creation.
5. `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
6. Document IDs must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
7. Every string and array field has strict upper size bounds to prevent denial-of-wallet resource exhaustion.
8. Public club showcase documents (`/publicClubs/{clubId}`) contain no private member PII or financial ledger data and are readable publicly only when `publicSiteEnabled == true`.
9. Every `allow list` rule explicitly enforces `resource.data.ownerId == request.auth.uid` so queries cannot be broadened by a rogue client.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated read/write**: GET `/clubs/uidA/members/m1` with `auth == null` -> `PERMISSION_DENIED`.
2. **Cross-tenant read**: User B (`uidB`) GET `/clubs/uidA/members/m1` -> `PERMISSION_DENIED`.
3. **Owner spoofing on create**: User A creates `/clubs/uidA/members/m1` with `{ ownerId: "uidB", ... }` -> `PERMISSION_DENIED`.
4. **Shadow field injection**: User A creates `/clubs/uidA/plans/p1` with extra key `isAdmin: true` -> `PERMISSION_DENIED`.
5. **Email unverified bypass**: User with `email_verified: false` attempts write on `/clubs/uidA` -> `PERMISSION_DENIED`.
6. **ID poisoning**: User A writes `/clubs/uidA/members/${"a".repeat(200)}` or `bad/id$` -> `PERMISSION_DENIED`.
7. **Timestamp forgery**: User A creates `/clubs/uidA/expenses/e1` with client `createdAt` != `request.time` -> `PERMISSION_DENIED`.
8. **Immutable field tampering**: User A updates `/clubs/uidA/members/m1` changing `ownerId` or `createdAt` -> `PERMISSION_DENIED`.
9. **Oversized payload**: User A creates `/clubs/uidA/programs/pr1` with `content.size() == 10000` -> `PERMISSION_DENIED`.
10. **Array flooding**: User A writes `/clubs/uidA/classes/c1` with `enrolledIds` of 500 elements -> `PERMISSION_DENIED`.
11. **Value poisoning on update**: User A updates `/clubs/uidA/products/p1` setting `stock: "not-a-number"` or `salePrice: -100` -> `PERMISSION_DENIED`.
12. **Blanket public list scraping**: Unauthenticated user runs `list` on `/publicClubs` -> `PERMISSION_DENIED`.
