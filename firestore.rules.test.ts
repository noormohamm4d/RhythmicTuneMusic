import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BLUEPRINT_LIMITS, validatePlaylistInput, validateSongUpload } from './src/utils/musicLogic';

const RULES_PATH = path.resolve(process.cwd(), 'firestore.rules');
const DRAFT_PATH = path.resolve(process.cwd(), 'DRAFT_firestore.rules');

function loadRulesSource(): string {
  const target = fs.existsSync(RULES_PATH) ? RULES_PATH : DRAFT_PATH;
  return fs.readFileSync(target, 'utf8');
}

test('Firestore rules enforce global default-deny, verified auth, and all 3 blueprint collections', () => {
  const rules = loadRulesSource();
  assert.match(rules, /rules_version\s*=\s*'2';/);
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
  assert.match(rules, /request\.auth\.token\.email_verified == true/);
  assert.match(rules, /match \/users\/\{userId\}/);
  assert.match(rules, /match \/songs\/\{songId\}/);
  assert.match(rules, /match \/playlists\/\{playlistId\}/);
  assert.match(rules, /function isValidUserProfile\(data\)/);
  assert.match(rules, /function isValidSong\(data\)/);
  assert.match(rules, /function isValidPlaylist\(data\)/);
  assert.match(rules, /allow list: if false;/); // PII isolation on /users
});

test('Dirty Dozen payloads are blocked by schema validation and rules invariants', () => {
  const rules = loadRulesSource();

  // 1. Shadow field injection blocked by hasOnly
  assert.match(rules, /data\.keys\(\)\.hasOnly\(\[/);
  // 2. Identity spoofing blocked by ownerId == request.auth.uid
  assert.match(rules, /data\.ownerId == request\.auth\.uid/);
  // 3. Unverified email blocked
  assert.match(rules, /isVerifiedUser\(\)/);

  // 4 & 5. XSS / Data URI URLs rejected
  const xssSong = validateSongUpload({
    title: 'Track',
    artist: 'Artist',
    album: 'Album',
    genre: 'Lo-Fi',
    duration: 30,
    coverUrl: 'data:text/html,<script>alert(1)</script>',
    audioUrl: 'javascript:alert(1)',
  });
  assert.ok(xssSong.audioUrl);
  assert.ok(xssSong.coverUrl);

  // 6 & 7. Oversized title & invalid genre rejected
  const oversized = validateSongUpload({
    title: 'A'.repeat(BLUEPRINT_LIMITS.SONG_TITLE_MAX + 5),
    artist: 'Artist',
    album: 'Album',
    genre: 'InjectedGenre',
    duration: 30,
    coverUrl: '',
    audioUrl: '/api/audio/midnight-echo',
  });
  assert.ok(oversized.title);
  assert.ok(oversized.genre);

  // 8 & 9. Playlist array bounds & element type guard present in rules
  assert.match(rules, /data\.songIds\.size\(\) <= 50/);
  assert.match(rules, /data\.songIds\[0\] is string/);

  // 10 & 11. Immutability & server timestamp rules present
  assert.match(rules, /incoming\(\)\.ownerId == existing\(\)\.ownerId/);
  assert.match(rules, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);
  assert.match(rules, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rules, /incoming\(\)\.updatedAt == request\.time/);

  // 12. Playlist input validation rejects bad coverUrl & oversized name
  const badPlaylist = validatePlaylistInput({
    name: 'X'.repeat(BLUEPRINT_LIMITS.PLAYLIST_NAME_MAX + 1),
    description: 'ok',
    coverUrl: 'javascript:alert(1)',
  });
  assert.ok(badPlaylist.name);
  assert.ok(badPlaylist.coverUrl);
});
