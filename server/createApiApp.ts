import express from 'express';
import { CURATED_PLAYLISTS, CURATED_SONGS, HERO_BANNER_URL } from './catalogData.ts';
import { getOrGenerateTrackWav, isValidPresetId, listAudioPresets } from './audioSynth.ts';
import {
  fetchDiscoverSongs,
  fetchRelatedItunesSongs,
  lookupItunesSongsByIds,
  searchItunesSongs,
} from './itunesService.ts';

function isSafeExternalUrl(rawUrl: string): { valid: boolean; reason?: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, reason: 'URL cannot be empty.' };
  }
  if (trimmed.startsWith('/api/audio/') || trimmed.startsWith('/src/assets/images/')) {
    return { valid: true };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: 'Must be a valid http(s) URL or studio audio preset.' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { valid: false, reason: 'Only http:// and https:// URLs are permitted.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host === '0.0.0.0' ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    host.startsWith('169.254.') ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host)
  ) {
    return { valid: false, reason: 'Private or loopback network URLs are not allowed.' };
  }
  return { valid: true };
}

export function createApiApp() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  // Health & stack info endpoint
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'RhythmicTunes API',
      presets: listAudioPresets(),
    });
  });

  // Curated catalog API endpoint (instant fallback)
  app.get('/api/catalog', (_req, res) => {
    res.json({
      heroBannerUrl: HERO_BANNER_URL,
      songs: CURATED_SONGS,
      playlists: CURATED_PLAYLISTS,
      presets: listAudioPresets(),
    });
  });

  // Apple iTunes Search API: Discover curated real-world songs
  app.get('/api/itunes/discover', async (req, res) => {
    const genre = typeof req.query.genre === 'string' ? req.query.genre.trim().slice(0, 40) : '';
    try {
      const songs = await fetchDiscoverSongs(genre || undefined);
      res.json({ source: 'itunes', songs });
    } catch (err) {
      console.warn('iTunes discover fallback activated:', err instanceof Error ? err.message : err);
      res.json({ source: 'fallback', songs: CURATED_SONGS });
    }
  });

  // Apple iTunes Search API: Search millions of real songs worldwide
  app.get('/api/itunes/search', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
    const limitParam = Number(req.query.limit ?? 24);
    const safeLimit = Number.isFinite(limitParam) ? Math.max(1, Math.min(50, limitParam)) : 24;

    if (!q) {
      res.json({ source: 'itunes', query: '', songs: [] });
      return;
    }

    try {
      const songs = await searchItunesSongs(q, safeLimit);
      res.json({ source: 'itunes', query: q, songs });
    } catch (err) {
      console.warn('iTunes search error:', err instanceof Error ? err.message : err);
      res.status(502).json({ error: 'Unable to reach iTunes catalog right now.', songs: [] });
    }
  });

  // Apple iTunes Lookup API: Resolve saved playlist song IDs
  app.get('/api/itunes/lookup', async (req, res) => {
    const rawIds = typeof req.query.ids === 'string' ? req.query.ids : '';
    const ids = rawIds
      .split(',')
      .map((part) => part.replace(/^itunes-/, '').trim())
      .filter((part) => /^\d{1,15}$/.test(part))
      .slice(0, 50);

    if (ids.length === 0) {
      res.json({ source: 'itunes', songs: [] });
      return;
    }

    try {
      const songs = await lookupItunesSongsByIds(ids);
      res.json({ source: 'itunes', songs });
    } catch (err) {
      console.warn('iTunes lookup error:', err instanceof Error ? err.message : err);
      res.status(502).json({ error: 'Unable to look up iTunes tracks right now.', songs: [] });
    }
  });

  // Apple iTunes Smart Radio: Balanced mix (same album/movie + same singer + similar genre/language)
  app.get('/api/itunes/related', async (req, res) => {
    const id = typeof req.query.id === 'string' ? req.query.id.trim().slice(0, 60) : '';
    const title = typeof req.query.title === 'string' ? req.query.title.trim().slice(0, 120) : '';
    const artist = typeof req.query.artist === 'string' ? req.query.artist.trim().slice(0, 100) : '';
    const album = typeof req.query.album === 'string' ? req.query.album.trim().slice(0, 120) : '';
    const genre = typeof req.query.genre === 'string' ? req.query.genre.trim().slice(0, 40) : 'Other';
    const rawGenre =
      typeof req.query.rawGenre === 'string' ? req.query.rawGenre.trim().slice(0, 60) : '';
    const artistIdRaw = Number(req.query.artistId);
    const collectionIdRaw = Number(req.query.collectionId);
    const artistId =
      Number.isInteger(artistIdRaw) && artistIdRaw > 0 && artistIdRaw < 1e15
        ? artistIdRaw
        : undefined;
    const collectionId =
      Number.isInteger(collectionIdRaw) && collectionIdRaw > 0 && collectionIdRaw < 1e15
        ? collectionIdRaw
        : undefined;

    if (!title && !artist) {
      res.json({ source: 'itunes', songs: [] });
      return;
    }

    try {
      const songs = await fetchRelatedItunesSongs({
        id,
        title,
        artist,
        album,
        genre,
        rawGenre: rawGenre || undefined,
        artistId,
        collectionId,
      });
      res.json({ source: 'itunes', songs });
    } catch (err) {
      console.warn('iTunes related radio error:', err instanceof Error ? err.message : err);
      res.status(502).json({ error: 'Unable to build smart radio queue right now.', songs: [] });
    }
  });

  // Safe URL validation endpoint for Song Upload form
  app.post('/api/validate-media', (req, res) => {
    const body = req.body as { audioUrl?: unknown; coverUrl?: unknown } | undefined;
    const audioUrl = typeof body?.audioUrl === 'string' ? body.audioUrl : '';
    const coverUrl = typeof body?.coverUrl === 'string' ? body.coverUrl : '';

    const audioCheck = isSafeExternalUrl(audioUrl);
    if (!audioCheck.valid) {
      res.status(400).json({ valid: false, field: 'audioUrl', reason: audioCheck.reason });
      return;
    }
    if (coverUrl.trim().length > 0) {
      const coverCheck = isSafeExternalUrl(coverUrl);
      if (!coverCheck.valid) {
        res.status(400).json({ valid: false, field: 'coverUrl', reason: coverCheck.reason });
        return;
      }
    }
    res.json({ valid: true });
  });

  // Real audio streaming endpoint with HTTP Range (206 Partial Content) support for smooth seeking
  app.get('/api/audio/:presetId', (req, res) => {
    const presetId = String(req.params.presetId || '').trim();
    if (!/^[a-z0-9-]+$/.test(presetId) || !isValidPresetId(presetId)) {
      res.status(404).json({ error: 'Audio track not found' });
      return;
    }

    const wavBuffer = getOrGenerateTrackWav(presetId);
    const total = wavBuffer.length;
    const rangeHeader = req.headers.range;

    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=3600');

    if (rangeHeader) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
      if (!match) {
        res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
        return;
      }
      const start = match[1] ? parseInt(match[1], 10) : 0;
      const end = match[2] ? Math.min(parseInt(match[2], 10), total - 1) : total - 1;
      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= total) {
        res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
        return;
      }
      const chunk = wavBuffer.subarray(start, end + 1);
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
      res.setHeader('Content-Length', String(chunk.length));
      res.end(chunk);
      return;
    }

    res.status(200);
    res.setHeader('Content-Length', String(total));
    res.end(wavBuffer);
  });

  return app;
}
