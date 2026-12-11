// Backend gateway resmi untuk mengambil & menyimpan cache data portal SSCASN BKN
// Sumber: https://api-rekrutmen.bkn.go.id (tidak pernah diekspos langsung ke browser)
import zlib from 'node:zlib';
import {
  applySecurityHeaders,
  createRateLimiter,
  getClientIp,
  isSafeRequestUrl,
  isValidIdentifier,
} from './security.js';

const BKN_BASE = 'https://api-rekrutmen.bkn.go.id';
const BKN_HEADERS = Object.freeze({
  Origin: 'https://sscasn.bkn.go.id',
  Referer: 'https://sscasn.bkn.go.id/',
  Accept: 'application/json, text/plain, */*',
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
});

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 menit
const REFRESH_COOLDOWN_MS = 60 * 1000; // Cooldown 60 detik untuk ?refresh=1 agar tidak disalahgunakan untuk DDoS
const UPSTREAM_TIMEOUT_MS = 25_000; // Timeout 25 detik ke server BKN
const MAX_UPSTREAM_BYTES = 100 * 1024 * 1024; // Batas proteksi memori payload upstream (100 MB)
const MAX_CACHED_EVENTS = Math.max(1, Math.min(8, Number(process.env.MAX_CACHED_EVENTS) || 2)); // Batas event di RAM (hemat memori untuk container 512 MB)

export const checkApiRateLimit = createRateLimiter({ windowMs: 60_000, maxRequests: 120 });
let lastForcedRefreshAt = 0;

export function resolveForceRefresh(wantsRefresh) {
  const now = Date.now();
  // Batasi ?refresh=1 agar tidak bisa membanjiri server upstream BKN
  const force = Boolean(wantsRefresh) && now - lastForcedRefreshAt >= REFRESH_COOLDOWN_MS;
  if (force) {
    lastForcedRefreshAt = now;
  }
  return force;
}

let eventsCache = { data: null, fetchedAt: 0, inflight: null };
const spfCache = new Map(); // eventId -> { slimJson, slimGzip, byId: Map, count, fetchedAt, inflight }

const EVENT_ORDER = [
  { match: /cpns|casn nasional/i, order: 0 },
  { match: /guru agama/i, order: 1 },
  { match: /sekolah kedinasan/i, order: 2 },
  { match: /sekolah rakyat/i, order: 3 },
];

function sortEvents(events) {
  const rank = (label = '') => EVENT_ORDER.find((r) => r.match.test(label))?.order ?? 999;
  return [...events].sort((a, b) => rank(a.nama_event) - rank(b.nama_event));
}

// Dokumen tambahan otomatis sesuai logika resmi DaftarFormasi SSCASN BKN
const EXTRA_STR = Object.freeze({
  id: 'hardcode-str',
  nama: 'Surat Tanda Register (STR) Tenaga Kesehatan',
  mandatory: 1,
  wajib_label: 'Wajib Sesuai SE Dirjen SDM Kesehatan Nomor HK.02.02/F/4023/2026',
});

const EXTRA_DISABILITAS_SURAT = Object.freeze({
  id: 'hardcode-penyandang-disabilitas',
  nama: 'Surat Keterangan Disabilitas yang menerangkan jenis disabilitas pelamar dari Dokter yang bekerja pada Fasilitas Kesehatan milik Pemerintah',
  mandatory: 1,
  jenis_formasi_id: 'penyandang-disabilitas',
  jenis_formasi_nama: 'PENYANDANG DISABILITAS',
});

const EXTRA_DISABILITAS_VIDEO = Object.freeze({
  id: 'hardcode-video-disabilitas',
  nama: 'Link Video Disabilitas',
  mandatory: 1,
  jenis_formasi_id: 'penyandang-disabilitas',
  jenis_formasi_nama: 'PENYANDANG DISABILITAS',
});

/** Baca JSON dari upstream dengan timeout dan batas ukuran byte untuk mencegah serangan OOM. */
async function fetchUpstreamJson(url) {
  const res = await fetch(url, {
    headers: BKN_HEADERS,
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error(`UPSTREAM_HTTP_${res.status}`);
  }
  if (!res.body) {
    throw new Error('UPSTREAM_EMPTY');
  }

  const chunks = [];
  let totalBytes = 0;
  for await (const chunk of res.body) {
    totalBytes += chunk.byteLength;
    if (totalBytes > MAX_UPSTREAM_BYTES) {
      throw new Error('UPSTREAM_TOO_LARGE');
    }
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks, totalBytes).toString('utf-8');
  chunks.length = 0;
  return JSON.parse(text);
}

function toSlimItem(raw) {
  return {
    id: String(raw.id || ''),
    event_id: String(raw.event_id || ''),
    nama_event: String(raw.nama_event || ''),
    rekrutmen_id: String(raw.rekrutmen_id || ''),
    instansi: String(raw.instansi || ''),
    jenis_pengadaan: String(raw.jenis_pengadaan || ''),
    jenis_formasi: String(raw.jenis_formasi || ''),
    periode: raw.periode ?? null,
    jabatan_kode: String(raw.jabatan_kode || ''),
    nama_jabatan: String(raw.nama_jabatan || ''),
    group_pendidikan: raw.group_pendidikan ? String(raw.group_pendidikan) : null,
    nama_pendidikan: raw.nama_pendidikan ? String(raw.nama_pendidikan) : null,
    lokasi_formasi: String(raw.lokasi_formasi || ''),
    is_disabilitas: raw.is_disabilitas ?? null,
    jumlah: Number(raw.jumlah) || 0,
    usia_min: raw.usia_min != null ? Number(raw.usia_min) : null,
    usia_max: raw.usia_max != null ? Number(raw.usia_max) : null,
    penghasilan_min: raw.penghasilan_min != null ? Number(raw.penghasilan_min) : null,
    penghasilan_max: raw.penghasilan_max != null ? Number(raw.penghasilan_max) : null,
    is_butuh_str: raw.is_butuh_str ?? null,
  };
}

function internPersyaratanList(rawList, docPool) {
  if (!Array.isArray(rawList) || rawList.length === 0) return [];
  const out = new Array(rawList.length);
  for (let i = 0; i < rawList.length; i++) {
    const d = rawList[i];
    if (!d || typeof d !== 'object') continue;
    const key = `${d.id ?? ''}|${d.mandatory ?? ''}|${d.wajib_label ?? ''}|${d.jenis_formasi_id ?? ''}|${d.nama ?? ''}`;
    let shared = docPool.get(key);
    if (!shared) {
      shared = Object.freeze({
        id: d.id ?? '',
        nama: d.nama ? String(d.nama) : '',
        mandatory: d.mandatory ?? 0,
        ...(d.wajib_label ? { wajib_label: String(d.wajib_label) } : {}),
        ...(d.jenis_formasi_id ? { jenis_formasi_id: String(d.jenis_formasi_id) } : {}),
        ...(d.jenis_formasi_nama ? { jenis_formasi_nama: String(d.jenis_formasi_nama) } : {}),
      });
      docPool.set(key, shared);
    }
    out[i] = shared;
  }
  return out.filter(Boolean);
}

function buildDetailItem(record) {
  const { slim, jobdesc, basePersyaratan } = record;
  const persyaratan = [
    ...basePersyaratan,
    ...(String(slim.is_butuh_str) === '1' ? [EXTRA_STR] : []),
    ...(slim.jenis_formasi === 'PENYANDANG DISABILITAS'
      ? [EXTRA_DISABILITAS_SURAT, EXTRA_DISABILITAS_VIDEO]
      : []),
  ];
  return {
    ...slim,
    jobdesc,
    persyaratan,
  };
}

function evictOldestSpfCacheIfNeeded(keepKey) {
  while (spfCache.size >= MAX_CACHED_EVENTS && !spfCache.has(keepKey)) {
    const oldestKey = spfCache.keys().next().value;
    if (oldestKey === undefined) break;
    spfCache.delete(oldestKey);
  }
}

export async function getEvents({ force = false } = {}) {
  const now = Date.now();
  if (!force && eventsCache.data && now - eventsCache.fetchedAt < CACHE_TTL_MS) {
    return { data: eventsCache.data, fetchedAt: eventsCache.fetchedAt };
  }
  if (eventsCache.inflight) return eventsCache.inflight;

  eventsCache.inflight = (async () => {
    try {
      const json = await fetchUpstreamJson(`${BKN_BASE}/portal/api/event`);
      if (!json || json.error !== false || !Array.isArray(json.data)) {
        throw new Error('UPSTREAM_INVALID_PAYLOAD');
      }
      const valid = sortEvents(
        json.data.filter((e) => isValidIdentifier(e?.event_id) && typeof e?.nama_event === 'string' && e.nama_event),
      );
      eventsCache = { data: valid, fetchedAt: Date.now(), inflight: null };
      return { data: valid, fetchedAt: eventsCache.fetchedAt };
    } finally {
      eventsCache.inflight = null;
    }
  })();

  return eventsCache.inflight;
}

export async function getEventFormasi(eventId, { force = false } = {}) {
  if (!isValidIdentifier(eventId)) {
    throw new Error('INVALID_EVENT_ID');
  }

  const now = Date.now();
  const cached = spfCache.get(eventId);
  if (!force && cached?.slimGzip && now - cached.fetchedAt < CACHE_TTL_MS) {
    return cached;
  }
  if (cached?.inflight) return cached.inflight;

  if (force && cached?.slimGzip) {
    cached.slimGzip = null;
    cached.byId = null;
  }

  evictOldestSpfCacheIfNeeded(eventId);
  const entry = cached || {};
  entry.inflight = (async () => {
    try {
      const json = await fetchUpstreamJson(`${BKN_BASE}/portal/api/spf/${encodeURIComponent(eventId)}`);
      if (!json || json.error !== false || !Array.isArray(json.data)) {
        throw new Error('UPSTREAM_INVALID_PAYLOAD');
      }
      const byId = new Map();
      const docPool = new Map();
      const slimList = [];
      for (let i = 0; i < json.data.length; i++) {
        const item = json.data[i];
        if (!item || typeof item.id !== 'string') continue;
        const slim = toSlimItem(item);
        slimList.push(slim);
        byId.set(slim.id, {
          slim,
          jobdesc: item.jobdesc ? String(item.jobdesc) : '',
          basePersyaratan: internPersyaratanList(item.persyaratan, docPool),
        });
      }
      // Bebaskan array payload mentah agar GC segera mengklaim memori sebelum kompresi
      json.data.length = 0;

      const fetchedAt = Date.now();
      const payload = JSON.stringify({ error: false, eventId, fetchedAt, count: slimList.length, data: slimList });
      const slimGzip = zlib.gzipSync(Buffer.from(payload, 'utf-8'), { level: zlib.constants.Z_BEST_SPEED });

      const next = {
        slimGzip,
        byId,
        count: slimList.length,
        fetchedAt,
        inflight: null,
      };
      spfCache.set(eventId, next);
      return next;
    } finally {
      entry.inflight = null;
    }
  })();

  spfCache.set(eventId, entry);
  return entry.inflight;
}

export async function getFormationDetail(eventId, formationId) {
  if (!isValidIdentifier(eventId) || !isValidIdentifier(formationId)) {
    throw new Error('INVALID_IDENTIFIER');
  }
  const entry = await getEventFormasi(eventId);
  const raw = entry.byId.get(formationId);
  if (!raw) return null;
  return buildDetailItem(raw);
}

function sendJson(res, status, obj, extraHeaders = {}) {
  const body = Buffer.from(JSON.stringify(obj), 'utf-8');
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', status === 200 ? 'private, max-age=60' : 'no-store');
  res.setHeader('Content-Length', body.length);
  for (const [k, v] of Object.entries(extraHeaders)) {
    res.setHeader(k, v);
  }
  res.end(body);
}

export function toSafePublicErrorMessage(err) {
  const code = String(err?.message || '');
  if (code === 'INVALID_EVENT_ID' || code === 'INVALID_IDENTIFIER') {
    return 'Parameter permintaan tidak valid.';
  }
  if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
    return 'Server SSCASN BKN tidak merespons dalam batas waktu. Silakan coba beberapa saat lagi.';
  }
  if (code.startsWith('UPSTREAM_HTTP_')) {
    return `Server SSCASN BKN sedang mengalami gangguan (${code.replace('UPSTREAM_HTTP_', 'HTTP ')}).`;
  }
  return 'Gagal menyinkronkan data dari server SSCASN BKN.';
}

/**
 * Middleware API internal `/api/sscasn/*` dengan validasi metode, rate-limit, anti-SSRF, & sanitasi error.
 */
export function createSscasnApiMiddleware({ isDev = false } = {}) {
  return async function sscasnApiMiddleware(req, res, next) {
    if (req.url === '/api/health' || req.url?.startsWith('/api/health?')) {
      applySecurityHeaders(res, { isDev });
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        sendJson(res, 405, { error: true, message: 'Metode HTTP tidak diizinkan.' }, { Allow: 'GET, HEAD' });
        return;
      }
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      const body = Buffer.from('{"status":"ok"}', 'utf-8');
      res.setHeader('Content-Length', body.length);
      res.end(req.method === 'HEAD' ? undefined : body);
      return;
    }

    if (!req.url?.startsWith('/api/sscasn/')) {
      if (typeof next === 'function') return next();
      applySecurityHeaders(res, { isDev });
      sendJson(res, 404, { error: true, message: 'Endpoint tidak ditemukan.' });
      return;
    }

    applySecurityHeaders(res, { isDev });

    if (!isSafeRequestUrl(req.url)) {
      sendJson(res, 414, { error: true, message: 'URL permintaan terlalu panjang atau tidak valid.' });
      return;
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      sendJson(res, 405, { error: true, message: 'Metode HTTP tidak diizinkan.' }, { Allow: 'GET, HEAD' });
      return;
    }

    const ip = getClientIp(req);
    const rate = checkApiRateLimit(ip);
    if (!rate.allowed) {
      sendJson(
        res,
        429,
        { error: true, message: 'Terlalu banyak permintaan. Silakan tunggu sebentar.' },
        { 'Retry-After': String(rate.retryAfterSec) },
      );
      return;
    }

    const url = new URL(req.url, 'http://localhost');
    const wantsRefresh = url.searchParams.get('refresh') === '1';
    const force = resolveForceRefresh(wantsRefresh);

    const parts = url.pathname.replace(/^\/api\/sscasn\//, '').split('/').filter(Boolean);

    try {
      if (parts[0] === 'events' && parts.length === 1) {
        const result = await getEvents({ force });
        sendJson(res, 200, { error: false, fetchedAt: result.fetchedAt, data: result.data });
        return;
      }

      if (parts[0] === 'formasi' && parts.length === 2) {
        const eventId = decodeURIComponent(parts[1]);
        if (!isValidIdentifier(eventId)) {
          sendJson(res, 400, { error: true, message: 'ID event tidak valid.' });
          return;
        }
        const entry = await getEventFormasi(eventId, { force });
        const acceptEnc = String(req.headers['accept-encoding'] || '');
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'private, max-age=60');
        if (acceptEnc.includes('gzip')) {
          res.setHeader('Content-Encoding', 'gzip');
          res.setHeader('Content-Length', entry.slimGzip.length);
          res.end(req.method === 'HEAD' ? undefined : entry.slimGzip);
        } else {
          const plain = zlib.gunzipSync(entry.slimGzip);
          res.setHeader('Content-Length', plain.length);
          res.end(req.method === 'HEAD' ? undefined : plain);
        }
        return;
      }

      if (parts[0] === 'detail' && parts.length === 3) {
        const eventId = decodeURIComponent(parts[1]);
        const formationId = decodeURIComponent(parts[2]);
        if (!isValidIdentifier(eventId) || !isValidIdentifier(formationId)) {
          sendJson(res, 400, { error: true, message: 'ID formasi tidak valid.' });
          return;
        }
        const detail = await getFormationDetail(eventId, formationId);
        if (!detail) {
          sendJson(res, 404, { error: true, message: 'Detail formasi tidak ditemukan.' });
          return;
        }
        sendJson(res, 200, { error: false, data: detail });
        return;
      }

      sendJson(res, 404, { error: true, message: 'Endpoint API tidak ditemukan.' });
    } catch (err) {
      const isClientErr = err?.message === 'INVALID_EVENT_ID' || err?.message === 'INVALID_IDENTIFIER';
      sendJson(res, isClientErr ? 400 : 502, {
        error: true,
        message: toSafePublicErrorMessage(err),
      });
    }
  };
}
