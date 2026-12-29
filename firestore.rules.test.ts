// Security Rules Verification Matrix for fvk.cult (/users/{userId})
// Documents the 12 adversarial payloads from security_spec.md and expected outcomes.
// Run with @firebase/rules-unit-testing when a local Firestore emulator is installed.

export const DIRTY_DOZEN_CASES = [
  { name: 'Unauthenticated read', op: 'get', path: 'users/user_abc', auth: null, expected: 'PERMISSION_DENIED' },
  { name: 'Cross-user PII read', op: 'get', path: 'users/user_victim', auth: { uid: 'user_attacker', email: 'attacker@gmail.com', email_verified: true }, expected: 'PERMISSION_DENIED' },
  { name: 'Collection list scraping', op: 'list', path: 'users', auth: { uid: 'user_abc', email: 'abc@gmail.com', email_verified: true }, expected: 'PERMISSION_DENIED' },
  { name: 'Unverified email create', op: 'create', path: 'users/user_abc', auth: { uid: 'user_abc', email: 'abc@gmail.com', email_verified: false }, expected: 'PERMISSION_DENIED' },
  { name: 'Owner UID spoofing', op: 'create', path: 'users/user_abc', auth: { uid: 'user_abc', email: 'abc@gmail.com', email_verified: true }, patch: { uid: 'other_user' }, expected: 'PERMISSION_DENIED' },
  { name: 'Email spoofing', op: 'create', path: 'users/user_abc', auth: { uid: 'user_abc', email: 'real@gmail.com', email_verified: true }, patch: { email: 'spoof@evil.com' }, expected: 'PERMISSION_DENIED' },
  { name: 'Shadow field injection', op: 'create', path: 'users/user_abc', auth: { uid: 'user_abc', email: 'abc@gmail.com', email_verified: true }, patch: { isAdmin: true }, expected: 'PERMISSION_DENIED' },
  { name: 'Client-forged timestamp', op: 'create', path: 'users/user_abc', auth: { uid: 'user_abc', email: 'abc@gmail.com', email_verified: true }, patch: { createdAt: '2020-01-01T00:00:00Z' }, expected: 'PERMISSION_DENIED' },
  { name: 'Oversized fullName', op: 'update', path: 'users/user_abc', auth: { uid: 'user_abc', email: 'abc@gmail.com', email_verified: true }, patch: { fullName: 'A'.repeat(500) }, expected: 'PERMISSION_DENIED' },
  { name: 'Invalid city enum', op: 'update', path: 'users/user_abc', auth: { uid: 'user_abc', email: 'abc@gmail.com', email_verified: true }, patch: { city: 'Atlantis' }, expected: 'PERMISSION_DENIED' },
  { name: 'Mutating immutable email', op: 'update', path: 'users/user_abc', auth: { uid: 'user_abc', email: 'abc@gmail.com', email_verified: true }, patch: { email: 'new@gmail.com' }, expected: 'PERMISSION_DENIED' },
  { name: 'Poisoned document ID', op: 'create', path: 'users/bad$id..with.chars', auth: { uid: 'bad$id..with.chars', email: 'abc@gmail.com', email_verified: true }, expected: 'PERMISSION_DENIED' }
];
