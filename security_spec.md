# RhythmicTunes Security Specification

## 1. Data Invariants

1. **Private User Profiles (`/users/{userId}`)**:
   - Contains PII (`email`, `displayName`, `photoURL`).
   - Only the authenticated, email-verified user whose `request.auth.uid == userId` may `get`, `create`, `update`, or `delete` their profile.
   - Collection-wide `list` is strictly forbidden.
   - `uid` and `createdAt` are immutable after creation; timestamps must equal `request.time`.
2. **User-Uploaded Songs (`/songs/{songId}`)**:
   - Every song document must belong to a verified authenticated owner (`ownerId == request.auth.uid`).
   - `get`, `list`, `update`, and `delete` strictly require `resource.data.ownerId == request.auth.uid`.
   - `audioUrl` must match `^(https?://|/api/audio/)` and `coverUrl` must match `^$|^(https?://|/src/assets/images/)`.
   - `genre` must belong to the explicit 12-value enum allowlist; `duration` must be a number between 1 and 7200.
   - `ownerId` and `createdAt` are immutable; no shadow fields are accepted.
3. **User Playlists (`/playlists/{playlistId}`)**:
   - Strictly scoped to `resource.data.ownerId == request.auth.uid` on `get`, `list`, `update`, and `delete`.
   - `songIds` is strictly bounded to at most 50 string elements with element-type guard.
   - `ownerId` and `createdAt` are immutable; timestamps must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Shadow Field Injection on Song Create**: Valid song payload + `"isAdmin": true`.
2. **Identity Spoofing on Song Create**: `ownerId` set to another user's UID (`"victim_uid"`).
3. **Unverified Email Write**: Authenticated token with `email_verified: false`.
4. **JavaScript XSS Audio URL**: `audioUrl: "javascript:alert(1)"`.
5. **Data URI Cover Poisoning**: `coverUrl: "data:text/html,<script>alert(1)</script>"`.
6. **Oversized Title Resource Poisoning**: `title` with 500 characters (> 120 max).
7. **Invalid Genre Injection**: `genre: "ArbitrarySQL; DROP TABLE"`.
8. **Playlist Array Bomb**: `songIds` array with 51+ entries (> 50 max).
9. **Playlist Non-String Array Element**: `songIds: [12345]`.
10. **Immutable Owner Tampering on Playlist Update**: Changing `ownerId` from attacker to victim.
11. **Client-Forged Timestamp**: Setting `createdAt` to an arbitrary past date instead of `request.time`.
12. **Cross-User PII Read**: Authenticated User B attempting `get` on `/users/userA` or `list` on `/users`.
