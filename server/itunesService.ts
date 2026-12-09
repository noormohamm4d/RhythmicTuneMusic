/**
 * Apple iTunes Search & Lookup API proxy service.
 * Strictly communicates only with https://itunes.apple.com,
 * caches responses in memory, and normalizes tracks into RhythmicTunes Song objects.
 */

export interface NormalizedItunesSong {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  rawGenre?: string;
  artistId?: number;
  collectionId?: number;
  radioReason?: string;
  duration: number;
  coverUrl: string;
  audioUrl: string;
  year?: number;
  isCurated: true;
  source: 'itunes';
  accentTone: string;
}

export interface RadioSeedInput {
  id?: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  rawGenre?: string;
  artistId?: number;
  collectionId?: number;
}

interface RawItunesTrack {
  trackId?: number;
  artistId?: number;
  collectionId?: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  primaryGenreName?: string;
  previewUrl?: string;
  artworkUrl100?: string;
  artworkUrl60?: string;
  releaseDate?: string;
  trackTimeMillis?: number;
  kind?: string;
}

const ITUNES_BASE = 'https://itunes.apple.com';
const CACHE_TTL_MS = 10 * 60 * 1000;

interface CacheEntry {
  expiresAt: number;
  songs: NormalizedItunesSong[];
}

const queryCache = new Map<string, CacheEntry>();

const GENRE_ACCENTS: Record<string, string> = {
  Pop: '#E5953A',
  'Hip-Hop/Rap': '#D47B46',
  'R&B/Soul': '#C98A55',
  Rock: '#B86A52',
  Electronic: '#D9A24E',
  Alternative: '#8F96A8',
  'Lo-Fi': '#E5953A',
  Jazz: '#C79248',
  Acoustic: '#7F99A8',
  Classical: '#A69882',
  Soundtrack: '#8D86A8',
  Other: '#E5953A',
};

export function normalizeItunesGenre(raw?: string): string {
  const g = (raw ?? '').trim().toLowerCase();
  if (!g) return 'Other';
  if (g.includes('hip-hop') || g.includes('hip hop') || g.includes('rap')) return 'Hip-Hop/Rap';
  if (g.includes('r&b') || g.includes('soul') || g.includes('funk')) return 'R&B/Soul';
  if (g.includes('electronic') || g.includes('dance') || g.includes('house') || g.includes('synth')) {
    return 'Electronic';
  }
  if (g.includes('rock') || g.includes('metal') || g.includes('punk')) return 'Rock';
  if (g.includes('alternative') || g.includes('indie')) return 'Alternative';
  if (g.includes('jazz') || g.includes('blues')) return 'Jazz';
  if (g.includes('acoustic') || g.includes('folk') || g.includes('singer') || g.includes('country')) {
    return 'Acoustic';
  }
  if (g.includes('classical') || g.includes('instrumental')) return 'Classical';
  if (
    g.includes('soundtrack') ||
    g.includes('bollywood') ||
    g.includes('indian') ||
    g.includes('hindi') ||
    g.includes('tamil') ||
    g.includes('telugu') ||
    g.includes('malayalam') ||
    g.includes('kannada') ||
    g.includes('punjabi') ||
    g.includes('anime')
  ) {
    return 'Soundtrack';
  }
  if (g.includes('lo-fi') || g.includes('lofi') || g.includes('chill') || g.includes('ambient')) {
    return 'Lo-Fi';
  }
  if (g.includes('pop') || g.includes('k-pop') || g.includes('latin')) return 'Pop';
  return 'Other';
}

export function extractPrimaryArtist(artist: string): string {
  const cleaned = artist
    .split(/\s*(?:,|&|\bfeat\.?\b|\bft\.?\b|\bx\b|\bwith\b)\s*/i)[0]
    ?.trim();
  return cleaned || artist.trim();
}

export function normalizeBaseTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\s*-\s*(single|remastered|acoustic|live|remix|version|deluxe|from\b).*$/i, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function inferVibeSearchQuery(seed: RadioSeedInput): { term: string; label: string } {
  const raw = (seed.rawGenre ?? '').trim();
  const rawLower = raw.toLowerCase();
  const albumLower = seed.album.toLowerCase();
  const combined = `${rawLower} ${albumLower} ${seed.title.toLowerCase()}`;

  if (combined.includes('tamil') || rawLower.includes('kollywood')) {
    return { term: 'Tamil cinema hits', label: 'Similar Tamil vibe' };
  }
  if (combined.includes('telugu') || rawLower.includes('tollywood')) {
    return { term: 'Telugu cinema hits', label: 'Similar Telugu vibe' };
  }
  if (combined.includes('malayalam')) {
    return { term: 'Malayalam film hits', label: 'Similar Malayalam vibe' };
  }
  if (combined.includes('kannada')) {
    return { term: 'Kannada film hits', label: 'Similar Kannada vibe' };
  }
  if (combined.includes('punjabi')) {
    return { term: 'Punjabi hits', label: 'Similar Punjabi vibe' };
  }
  if (
    rawLower.includes('bollywood') ||
    rawLower.includes('hindi') ||
    rawLower.includes('indian') ||
    albumLower.includes('original motion picture soundtrack')
  ) {
    return { term: 'Bollywood hits', label: 'Similar Bollywood vibe' };
  }
  if (rawLower.includes('k-pop') || rawLower.includes('korean')) {
    return { term: 'K-Pop hits', label: 'Similar K-Pop vibe' };
  }
  if (rawLower.includes('latin') || rawLower.includes('reggaeton') || rawLower.includes('urbano')) {
    return { term: 'Latin hits', label: 'Similar Latin vibe' };
  }
  if (rawLower.includes('anime') || rawLower.includes('j-pop')) {
    return { term: 'J-Pop anime hits', label: 'Similar J-Pop vibe' };
  }

  const genreQueries: Record<string, { term: string; label: string }> = {
    Pop: { term: 'pop hits', label: 'Similar Pop vibe' },
    'Hip-Hop/Rap': { term: 'hip hop hits', label: 'Similar Hip-Hop vibe' },
    'R&B/Soul': { term: 'r&b soul hits', label: 'Similar R&B/Soul vibe' },
    Rock: { term: 'classic rock hits', label: 'Similar Rock vibe' },
    Electronic: { term: 'electronic dance hits', label: 'Similar Electronic vibe' },
    Alternative: { term: 'indie alternative hits', label: 'Similar Alternative vibe' },
    'Lo-Fi': { term: 'lofi chill beats', label: 'Similar Lo-Fi mood' },
    Jazz: { term: 'smooth jazz classics', label: 'Similar Jazz mood' },
    Acoustic: { term: 'acoustic folk favorites', label: 'Similar Acoustic mood' },
    Classical: { term: 'modern classical piano', label: 'Similar Classical mood' },
    Soundtrack: { term: 'film soundtrack hits', label: 'Similar Soundtrack vibe' },
    Other: { term: 'chill indie hits', label: 'Similar mood' },
  };

  if (genreQueries[seed.genre]) {
    return genreQueries[seed.genre];
  }
  if (raw) {
    return { term: `${raw} hits`, label: `Similar ${raw} vibe` };
  }
  return { term: 'top hits', label: 'Similar vibe' };
}

/**
 * Pure balanced-mix radio builder.
 * Prioritizes 1-2 tracks from the same album/movie soundtrack first,
 * then interleaves same singer, similar genre/mood/language, and remaining album tracks
 * while excluding the seed song and duplicate versions.
 */
export function buildBalancedRadioQueue<
  T extends { id: string; title: string; artist: string; album: string; radioReason?: string },
>(params: {
  seed: { id?: string; title: string; artist: string; album: string };
  sameAlbum: T[];
  sameArtist: T[];
  similarVibe: T[];
  vibeLabel: string;
  maxTracks?: number;
}): Array<T & { radioReason: string }> {
  const { seed, sameAlbum, sameArtist, similarVibe, vibeLabel, maxTracks = 18 } = params;
  const primarySeedArtist = extractPrimaryArtist(seed.artist).toLowerCase();
  const seedBaseTitle = normalizeBaseTitle(seed.title);

  const seenIds = new Set<string>();
  const seenBaseKeys = new Set<string>();

  if (seed.id) seenIds.add(seed.id);
  if (seedBaseTitle) {
    seenBaseKeys.add(`${seedBaseTitle}::${primarySeedArtist}`);
  }

  const takeCandidate = (bucket: T[], reason: string): (T & { radioReason: string }) | null => {
    while (bucket.length > 0) {
      const next = bucket.shift()!;
      if (seenIds.has(next.id)) continue;
      const baseTitle = normalizeBaseTitle(next.title);
      const nextArtist = extractPrimaryArtist(next.artist).toLowerCase();
      const baseKey = `${baseTitle}::${nextArtist}`;
      // Skip duplicate remixes/editions of the exact seed song or already-picked songs
      if (baseTitle && baseTitle === seedBaseTitle && nextArtist === primarySeedArtist) {
        continue;
      }
      if (baseTitle && seenBaseKeys.has(baseKey)) {
        continue;
      }
      seenIds.add(next.id);
      if (baseTitle) seenBaseKeys.add(baseKey);
      return { ...next, radioReason: reason };
    }
    return null;
  };

  const albumPool = [...sameAlbum];
  const artistPool = [...sameArtist];
  const vibePool = [...similarVibe];
  const artistDisplay = extractPrimaryArtist(seed.artist);
  const albumLabel = seed.album && seed.album !== 'Single' ? 'Same album' : 'Same release';

  const result: Array<T & { radioReason: string }> = [];
  let albumUsed = 0;
  let artistUsed = 0;
  const MAX_ALBUM = 5;
  const MAX_ARTIST = 7;

  // Kick off with up to 2 tracks from the same movie/album if available
  for (let i = 0; i < 2 && result.length < maxTracks && albumUsed < MAX_ALBUM; i += 1) {
    const picked = takeCandidate(albumPool, albumLabel);
    if (!picked) break;
    result.push(picked);
    albumUsed += 1;
  }

  // Interleave in balanced rounds: Singer -> Similar Vibe -> Album -> Singer -> Similar Vibe
  while (result.length < maxTracks) {
    let addedInRound = false;

    if (artistUsed < MAX_ARTIST && result.length < maxTracks) {
      const picked = takeCandidate(artistPool, `More by ${artistDisplay}`);
      if (picked) {
        result.push(picked);
        artistUsed += 1;
        addedInRound = true;
      }
    }

    if (result.length < maxTracks) {
      const picked = takeCandidate(vibePool, vibeLabel);
      if (picked) {
        result.push(picked);
        addedInRound = true;
      }
    }

    if (albumUsed < MAX_ALBUM && result.length < maxTracks) {
      const picked = takeCandidate(albumPool, albumLabel);
      if (picked) {
        result.push(picked);
        albumUsed += 1;
        addedInRound = true;
      }
    }

    if (result.length < maxTracks) {
      const picked = takeCandidate(vibePool, vibeLabel);
      if (picked) {
        result.push(picked);
        addedInRound = true;
      }
    }

    if (!addedInRound) break;
  }

  // Top up with remaining artist or album songs if vibe pool ran short
  while (result.length < maxTracks) {
    const picked =
      takeCandidate(artistPool, `More by ${artistDisplay}`) ??
      takeCandidate(albumPool, albumLabel);
    if (!picked) break;
    result.push(picked);
  }

  return result;
}

function normalizeTrack(raw: RawItunesTrack): NormalizedItunesSong | null {
  if (!raw.trackId || !raw.trackName || !raw.artistName || !raw.previewUrl) {
    return null;
  }
  if (!raw.previewUrl.startsWith('https://')) {
    return null;
  }

  const rawArt = raw.artworkUrl100 || raw.artworkUrl60 || '';
  const highResArt = rawArt.startsWith('https://')
    ? rawArt.replace(/100x100bb|60x60bb/g, '600x600bb')
    : '';
  const genre = normalizeItunesGenre(raw.primaryGenreName);
  const parsedYear = raw.releaseDate ? new Date(raw.releaseDate).getUTCFullYear() : undefined;

  return {
    id: `itunes-${raw.trackId}`,
    title: raw.trackName.slice(0, 120),
    artist: raw.artistName.slice(0, 100),
    album: (raw.collectionName || 'Single').slice(0, 120),
    genre,
    rawGenre: raw.primaryGenreName?.trim().slice(0, 60),
    artistId: typeof raw.artistId === 'number' && Number.isFinite(raw.artistId) ? raw.artistId : undefined,
    collectionId:
      typeof raw.collectionId === 'number' && Number.isFinite(raw.collectionId)
        ? raw.collectionId
        : undefined,
    // Apple iTunes previews are ~30 seconds of real AAC audio
    duration: 30,
    coverUrl: highResArt.slice(0, 500),
    audioUrl: raw.previewUrl.slice(0, 500),
    year: Number.isFinite(parsedYear) ? parsedYear : undefined,
    isCurated: true,
    source: 'itunes',
    accentTone: GENRE_ACCENTS[genre] ?? '#E5953A',
  };
}

function getCached(key: string): NormalizedItunesSong[] | null {
  const entry = queryCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    queryCache.delete(key);
    return null;
  }
  return entry.songs;
}

function setCached(key: string, songs: NormalizedItunesSong[]) {
  if (queryCache.size > 250) {
    const oldestKey = queryCache.keys().next().value;
    if (oldestKey) queryCache.delete(oldestKey);
  }
  queryCache.set(key, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    songs,
  });
}

async function lookupEntitySongs(entityId: number, limitCount = 16): Promise<NormalizedItunesSong[]> {
  if (!Number.isInteger(entityId) || entityId <= 0) return [];
  const safeLimit = Math.max(1, Math.min(30, Math.floor(limitCount)));
  const cacheKey = `entity:${entityId}:${safeLimit}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const url = new URL('/lookup', ITUNES_BASE);
  url.searchParams.set('id', String(entityId));
  url.searchParams.set('entity', 'song');
  url.searchParams.set('limit', String(safeLimit));

  const res = await fetch(url.toString(), {
    signal: AbortSignal.timeout(7000),
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) return [];

  const data = (await res.json()) as { results?: RawItunesTrack[] };
  const seen = new Set<string>();
  const normalized: NormalizedItunesSong[] = [];
  for (const item of data.results ?? []) {
    const song = normalizeTrack(item);
    if (song && !seen.has(song.id)) {
      seen.add(song.id);
      normalized.push(song);
    }
  }
  if (normalized.length > 0) {
    setCached(cacheKey, normalized);
  }
  return normalized;
}

export async function searchItunesSongs(term: string, limitCount = 24): Promise<NormalizedItunesSong[]> {
  const cleanTerm = term.trim().slice(0, 100);
  if (!cleanTerm) return [];
  const safeLimit = Math.max(1, Math.min(50, Math.floor(limitCount)));
  const cacheKey = `search:${cleanTerm.toLowerCase()}:${safeLimit}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const url = new URL('/search', ITUNES_BASE);
  url.searchParams.set('term', cleanTerm);
  url.searchParams.set('media', 'music');
  url.searchParams.set('entity', 'song');
  url.searchParams.set('limit', String(safeLimit));

  const res = await fetch(url.toString(), {
    signal: AbortSignal.timeout(8000),
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`iTunes API responded with ${res.status}`);
  }
  const data = (await res.json()) as { results?: RawItunesTrack[] };
  const seen = new Set<string>();
  const normalized: NormalizedItunesSong[] = [];
  for (const item of data.results ?? []) {
    const song = normalizeTrack(item);
    if (song && !seen.has(song.id)) {
      seen.add(song.id);
      normalized.push(song);
    }
  }
  if (normalized.length > 0) {
    setCached(cacheKey, normalized);
  }
  return normalized;
}

export async function lookupItunesSongsByIds(numericIds: string[]): Promise<NormalizedItunesSong[]> {
  const cleanIds = Array.from(
    new Set(numericIds.map((id) => id.trim()).filter((id) => /^\d{1,15}$/.test(id))),
  ).slice(0, 50);

  if (cleanIds.length === 0) return [];
  const cacheKey = `lookup:${cleanIds.slice().sort().join(',')}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const url = new URL('/lookup', ITUNES_BASE);
  url.searchParams.set('id', cleanIds.join(','));
  url.searchParams.set('entity', 'song');

  const res = await fetch(url.toString(), {
    signal: AbortSignal.timeout(8000),
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`iTunes Lookup API responded with ${res.status}`);
  }
  const data = (await res.json()) as { results?: RawItunesTrack[] };
  const normalized = (data.results ?? [])
    .map(normalizeTrack)
    .filter((s): s is NormalizedItunesSong => Boolean(s));

  if (normalized.length > 0) {
    setCached(cacheKey, normalized);
  }
  return normalized;
}

/**
 * Fetches a Balanced Mix Smart Radio queue for a seed song:
 * 1) Same album / movie soundtrack
 * 2) Same lead singer / artist
 * 3) Similar genre, mood, & regional language vibe
 */
export async function fetchRelatedItunesSongs(seed: RadioSeedInput): Promise<NormalizedItunesSong[]> {
  const primaryArtist = extractPrimaryArtist(seed.artist);
  const vibe = inferVibeSearchQuery(seed);
  const cacheKey = `radio:${seed.id || ''}:${seed.collectionId || seed.album.toLowerCase()}:${seed.artistId || primaryArtist.toLowerCase()}:${vibe.term.toLowerCase()}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const albumPromise: Promise<NormalizedItunesSong[]> =
    seed.collectionId && seed.collectionId > 0
      ? lookupEntitySongs(seed.collectionId, 14)
      : seed.album && seed.album.toLowerCase() !== 'single'
        ? searchItunesSongs(seed.album, 10).then((list) =>
            list.filter((s) => s.album.toLowerCase() === seed.album.toLowerCase()),
          )
        : Promise.resolve([]);

  const artistPromise: Promise<NormalizedItunesSong[]> =
    seed.artistId && seed.artistId > 0
      ? lookupEntitySongs(seed.artistId, 16)
      : primaryArtist
        ? searchItunesSongs(primaryArtist, 16)
        : Promise.resolve([]);

  const vibePromise: Promise<NormalizedItunesSong[]> = searchItunesSongs(vibe.term, 20);

  const [albumSettled, artistSettled, vibeSettled] = await Promise.allSettled([
    albumPromise,
    artistPromise,
    vibePromise,
  ]);

  const sameAlbum = albumSettled.status === 'fulfilled' ? albumSettled.value : [];
  const sameArtist = artistSettled.status === 'fulfilled' ? artistSettled.value : [];
  const similarVibe = vibeSettled.status === 'fulfilled' ? vibeSettled.value : [];

  const balanced = buildBalancedRadioQueue({
    seed,
    sameAlbum,
    sameArtist,
    similarVibe,
    vibeLabel: vibe.label,
    maxTracks: 18,
  });

  if (balanced.length > 0) {
    setCached(cacheKey, balanced);
  }
  return balanced;
}

const DISCOVER_SEEDS: { query: string; limit: number }[] = [
  { query: 'The Weeknd', limit: 6 },
  { query: 'Daft Punk', limit: 6 },
  { query: 'Queen', limit: 6 },
  { query: 'Coldplay', limit: 6 },
];

const GENRE_DISCOVER_TERMS: Record<string, { term: string; overrideGenre?: string }> = {
  Pop: { term: 'Dua Lipa' },
  'Hip-Hop/Rap': { term: 'Kendrick Lamar' },
  'R&B/Soul': { term: 'SZA' },
  Rock: { term: 'Queen' },
  Electronic: { term: 'Daft Punk' },
  Alternative: { term: 'Arctic Monkeys' },
  'Lo-Fi': { term: 'lofi beats', overrideGenre: 'Lo-Fi' },
  Jazz: { term: 'Miles Davis' },
  Acoustic: { term: 'John Mayer acoustic', overrideGenre: 'Acoustic' },
  Classical: { term: 'Ludovico Einaudi', overrideGenre: 'Classical' },
  Soundtrack: { term: 'Hans Zimmer', overrideGenre: 'Soundtrack' },
  Other: { term: 'Khruangbin', overrideGenre: 'Other' },
};

export async function fetchDiscoverSongs(genre?: string): Promise<NormalizedItunesSong[]> {
  const cleanGenre = (genre ?? '').trim();
  const genreConfig =
    cleanGenre && cleanGenre !== 'All' ? GENRE_DISCOVER_TERMS[cleanGenre] : undefined;
  if (genreConfig) {
    const rawSongs = await searchItunesSongs(genreConfig.term, 24);
    const matched = rawSongs.filter((s) => s.genre === cleanGenre);
    if (matched.length >= 6) {
      return matched.slice(0, 20);
    }
    // Ensure genre-specific searches (e.g., Lo-Fi, Acoustic, Soundtrack) map cleanly into the requested tab
    const targetGenre = genreConfig.overrideGenre ?? cleanGenre;
    return rawSongs.slice(0, 20).map((s) =>
      s.genre === cleanGenre
        ? s
        : { ...s, genre: targetGenre, accentTone: GENRE_ACCENTS[targetGenre] ?? s.accentTone },
    );
  }

  const cacheKey = 'discover:all';
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const settled = await Promise.allSettled(
    DISCOVER_SEEDS.map((seed) => searchItunesSongs(seed.query, seed.limit)),
  );

  const seen = new Set<string>();
  const combined: NormalizedItunesSong[] = [];
  for (const outcome of settled) {
    if (outcome.status === 'fulfilled') {
      for (const song of outcome.value) {
        if (!seen.has(song.id)) {
          seen.add(song.id);
          combined.push(song);
        }
      }
    }
  }

  if (combined.length > 0) {
    setCached(cacheKey, combined);
  }
  return combined;
}
