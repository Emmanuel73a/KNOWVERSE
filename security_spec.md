# KNOWVERSE Firestore Security Specification

## 1. Data Invariants
1. **User Profile Isolation (PII Protection)**: A user profile at `/users/{userId}` holds `email`, `displayName`, learning metrics, and notification preferences. Only the authenticated owner (`request.auth.uid == userId`) can read, create, or update their profile. Listing `/users` is denied.
2. **Ownership Sync for Subcollections**: Documents in `/users/{userId}/bookmarks/{discoveryId}`, `/users/{userId}/progress/{discoveryId}`, and `/users/{userId}/flashcards/{cardId}` must have `userId == request.auth.uid == path userId`. No other user may read or write them.
3. **Immutable Identity & Timestamps**: `uid`, `userId`, `discoveryId`, `authorUid`, and `createdAt` cannot be modified after creation. Server time (`request.time`) is required for `createdAt`, `updatedAt`, and `savedAt`.
4. **Shared Library Integrity**: Published discoveries at `/discoveries/{discoveryId}` require verified signed-in authorship (`authorUid == request.auth.uid`), bounded array/string sizes, valid enum categories, and are append-only (no arbitrary overwrite by other users; only creator can delete their own `ai_generated` discovery).
5. **No Shadow Fields**: Every `create` verifies exact `hasAll` and `hasOnly` keys. Every `update` validates `isValid[Entity](incoming())` and `affectedKeys().hasOnly(...)`.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Cross-user profile read**: User B attempts `get /users/userA`. Expected: `PERMISSION_DENIED`.
2. **User collection scrape**: User B attempts `list /users`. Expected: `PERMISSION_DENIED`.
3. **Shadow field on profile**: User A updates `/users/userA` adding `isAdmin: true`. Expected: `PERMISSION_DENIED`.
4. **UID spoofing on bookmark**: User A creates `/users/userA/bookmarks/disc-1` with `userId: "userB"`. Expected: `PERMISSION_DENIED`.
5. **Client timestamp forgery**: User A creates `/users/userA/progress/disc-1` with `updatedAt: "2020-01-01T00:00:00Z"`. Expected: `PERMISSION_DENIED`.
6. **Oversized note poisoning**: User A writes a 50,000-character string into `progress.note`. Expected: `PERMISSION_DENIED`.
7. **ID poisoning**: User A writes to `/users/userA/bookmarks/a$b;drop`. Expected: `PERMISSION_DENIED`.
8. **Invalid category enum**: User A creates a discovery with `categoryId: "astrology"`. Expected: `PERMISSION_DENIED`.
9. **Spoofed discovery author**: User A creates `/discoveries/ai-1` with `authorUid: "userB"`. Expected: `PERMISSION_DENIED`.
10. **Unauthorized discovery edit**: User B attempts to `update /discoveries/ai-1`. Expected: `PERMISSION_DENIED`.
11. **Unverified email write**: User with `email_verified: false` attempts `create /discoveries/ai-2`. Expected: `PERMISSION_DENIED`.
12. **Unbounded array injection**: User A updates `preferredCategories` with 15 items. Expected: `PERMISSION_DENIED`.
