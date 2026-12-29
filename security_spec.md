# Security Specification — fvk.cult Firestore

## 1. Data Invariants
1. **Default Deny**: Every unmatched Firestore path denies both `read` and `write`.
2. **Owner-Only PII Isolation**: `/users/{userId}` stores PII (`email`, `phone`, `dob`). Only the authenticated, email-verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) may `get`, `create`, `update`, or `delete` their own document.
3. **No Collection Enumeration**: `allow list` on `/users` is explicitly denied so no user can enumerate or scrape member profiles.
4. **Identity & Provider Integrity**: On `create` and `update`, `uid` must equal `userId` and `request.auth.uid`, and `email` must equal `request.auth.token.email`.
5. **Immutable Identity & Consent Fields**: `uid`, `email`, `authProvider`, `acceptedTerms`, `acceptedTermsAt`, and `createdAt` cannot be modified after creation.
6. **Strict Schema & No Shadow Fields**: Only the 12 declared `UserProfile` keys are permitted on `create` (`hasAll` + `hasOnly`), and `update` restricts `affectedKeys().hasOnly(['fullName', 'dob', 'phone', 'city', 'instagram', 'updatedAt'])`.
7. **Temporal Integrity**: `createdAt`, `updatedAt`, and `acceptedTermsAt` must equal `request.time` on `create`; `updatedAt` must equal `request.time` on `update`.
8. **Path Variable Hardening**: `userId` must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters on all single-document operations (`get`, `create`, `update`, `delete`).

## 2. The "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated read**: `get /users/user_abc` with `auth = null`.
2. **Cross-user PII read**: `get /users/user_victim` with `auth.uid = "user_attacker"`, `email_verified = true`.
3. **Collection list scraping**: `list /users` with `auth.uid = "user_abc"`, `email_verified = true`.
4. **Unverified email create**: `create /users/user_abc` with `auth.token.email_verified = false`.
5. **Owner UID spoofing**: `create /users/user_abc` with `uid: "other_user"` while `auth.uid = "user_abc"`.
6. **Email spoofing**: `create /users/user_abc` with `email: "spoof@evil.com"` while `auth.token.email = "real@gmail.com"`.
7. **Shadow / ghost field injection**: `create /users/user_abc` with all valid fields plus `isAdmin: true`.
8. **Client-forged timestamp**: `create /users/user_abc` with `createdAt: "2020-01-01T00:00:00Z"` instead of `serverTimestamp()`.
9. **Oversized string / value poisoning**: `update /users/user_abc` with `fullName` of 500 characters.
10. **Invalid city enum injection**: `update /users/user_abc` with `city: "Atlantis"`.
11. **Mutating immutable field**: `update /users/user_abc` changing `email` or `createdAt` or `acceptedTerms`.
12. **Poisoned document ID**: `create /users/bad$id..with.chars` exceeding allowed ID characters.
