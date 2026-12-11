// Entrypoint Serverless Web Standard untuk Vercel (Node.js Runtime + HTTP Streaming)
import zlib from 'node:zlib';
import { isSafeRequestUrl, isValidIdentifier } from '../server/security.js';
import {
  checkApiRateLimit,
  getEventFormasi,
  getEvents,
  getFormationDetail,
  resolveForceRefresh,
  toSafePublicErrorMessage,
} from '../server/sscasnGateway.js';

const SECURITY_HEADERS = Object.freeze({
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' https://sscasn.bkn.go.id data:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; '),
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy':
    'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
});

function jsonResponse(status, obj, extraHeaders = {}) {
  const headers = new Headers(SECURITY_HEADERS);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  headers.set('Cache-Control', status === 200 ? 'private, max-age=60' : 'no-store');
  for (const [k, v] of Object.entries(extraHeaders)) {
    headers.set(k, v);
  }
  return new Response(JSON.stringify(obj), { status, headers });
}

function getRequestClientIp(request) {
  const realIp = request.headers.get('x-real-ip');
  if (realIp && realIp.trim()) return realIp.trim().slice(0, 64);
  const xff = request.headers.get('x-forwarded-for');
  if (xff && xff.trim()) return xff.split(',')[0].trim().slice(0, 64);
  return 'anonymous';
}

function streamGunzipResponse(gzipBuffer, headers, isHead) {
  if (isHead) {
    return new Response(null, { status: 200, headers });
  }

  let gunzip = null;
  const stream = new ReadableStream({
    start(controller) {
      gunzip = zlib.createGunzip();
      gunzip.on('data', (chunk) => {
        controller.enqueue(new Uint8Array(chunk));
      });
      gunzip.on('end', () => {
        controller.close();
      });
      gunzip.on('error', (err) => {
        controller.error(err);
      });
      gunzip.end(gzipBuffer);
    },
    cancel() {
      if (gunzip && !gunzip.destroyed) {
        gunzip.destroy();
      }
    },
  });

  return new Response(stream, { status: 200, headers });
}

export default {
  async fetch(request) {
    if (!isSafeRequestUrl(request.url)) {
      return jsonResponse(414, { error: true, message: 'URL permintaan terlalu panjang atau tidak valid.' });
    }

    const isHead = request.method === 'HEAD';
    if (request.method !== 'GET' && !isHead) {
      return jsonResponse(
        405,
        { error: true, message: 'Metode HTTP tidak diizinkan.' },
        { Allow: 'GET, HEAD' },
      );
    }

    const url = new URL(request.url);
    const rewrittenSubpath = url.searchParams.get('__path');
    const pathname =
      rewrittenSubpath !== null ? `/api/${rewrittenSubpath.replace(/^\/+/, '')}` : url.pathname;

    if (pathname === '/api/health') {
      const headers = new Headers(SECURITY_HEADERS);
      headers.set('Content-Type', 'application/json; charset=utf-8');
      headers.set('Cache-Control', 'no-store');
      return new Response(isHead ? null : '{"status":"ok"}', { status: 200, headers });
    }

    if (!pathname.startsWith('/api/sscasn/')) {
      return jsonResponse(404, { error: true, message: 'Endpoint API tidak ditemukan.' });
    }

    const rate = checkApiRateLimit(getRequestClientIp(request));
    if (!rate.allowed) {
      return jsonResponse(
        429,
        { error: true, message: 'Terlalu banyak permintaan. Silakan tunggu sebentar.' },
        { 'Retry-After': String(rate.retryAfterSec) },
      );
    }

    const wantsRefresh = url.searchParams.get('refresh') === '1';
    const force = resolveForceRefresh(wantsRefresh);
    const parts = pathname.replace(/^\/api\/sscasn\//, '').split('/').filter(Boolean);

    try {
      if (parts[0] === 'events' && parts.length === 1) {
        const result = await getEvents({ force });
        const cacheCtrl =
          force || wantsRefresh ? 'no-store' : 'public, max-age=60, s-maxage=900, stale-while-revalidate=3600';
        return jsonResponse(
          200,
          { error: false, fetchedAt: result.fetchedAt, data: result.data },
          { 'Cache-Control': cacheCtrl },
        );
      }

      if (parts[0] === 'formasi' && parts.length === 2) {
        const eventId = decodeURIComponent(parts[1]);
        if (!isValidIdentifier(eventId)) {
          return jsonResponse(400, { error: true, message: 'ID event tidak valid.' });
        }
        const entry = await getEventFormasi(eventId, { force });
        const headers = new Headers(SECURITY_HEADERS);
        headers.set('Content-Type', 'application/json; charset=utf-8');
        headers.set(
          'Cache-Control',
          force || wantsRefresh ? 'no-store' : 'public, max-age=60, s-maxage=900, stale-while-revalidate=3600',
        );
        return streamGunzipResponse(entry.slimGzip, headers, isHead);
      }

      if (parts[0] === 'detail' && parts.length === 3) {
        const eventId = decodeURIComponent(parts[1]);
        const formationId = decodeURIComponent(parts[2]);
        if (!isValidIdentifier(eventId) || !isValidIdentifier(formationId)) {
          return jsonResponse(400, { error: true, message: 'ID formasi tidak valid.' });
        }
        const detail = await getFormationDetail(eventId, formationId);
        if (!detail) {
          return jsonResponse(404, { error: true, message: 'Detail formasi tidak ditemukan.' });
        }
        return jsonResponse(
          200,
          { error: false, data: detail },
          { 'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400' },
        );
      }

      return jsonResponse(404, { error: true, message: 'Endpoint API tidak ditemukan.' });
    } catch (err) {
      const isClientErr = err?.message === 'INVALID_EVENT_ID' || err?.message === 'INVALID_IDENTIFIER';
      return jsonResponse(isClientErr ? 400 : 502, {
        error: true,
        message: toSafePublicErrorMessage(err),
      });
    }
  },
};
