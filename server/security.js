// Modul keamanan HTTP: Security Headers (OWASP), Rate Limiter terbatas memori, & Validasi Input

const SAFE_IDENTIFIER_RE = /^[a-zA-Z0-9_-]{8,64}$/;
const MAX_URL_LENGTH = 2048;

export function isValidIdentifier(value) {
  return typeof value === 'string' && SAFE_IDENTIFIER_RE.test(value);
}

export function isSafeRequestUrl(rawUrl) {
  return typeof rawUrl === 'string' && rawUrl.length > 0 && rawUrl.length <= MAX_URL_LENGTH && !rawUrl.includes('\0');
}

/**
 * Ambil alamat IP klien. Hanya membaca X-Forwarded-For apabila TRUST_PROXY=1
 * agar penyerang tidak dapat memalsukan header X-Forwarded-For untuk melewati rate limit.
 */
export function getClientIp(req) {
  if (process.env.TRUST_PROXY === '1') {
    const xff = req.headers['x-forwarded-for'];
    if (typeof xff === 'string' && xff.trim()) {
      return xff.split(',')[0].trim().slice(0, 64);
    }
  }
  return String(req.socket?.remoteAddress || 'unknown').slice(0, 64);
}

/**
 * Setel HTTP Security Headers standar OWASP pada setiap respons.
 * Pada mode development (`isDev: true`), CSP mengizinkan inline script & WebSocket khusus Vite HMR.
 * Pada mode produksi (`isDev: false`), `script-src 'self'` dikunci ketat tanpa `unsafe-inline` / `unsafe-eval`.
 */
export function applySecurityHeaders(res, { isDev = false } = {}) {
  const scriptSrc = isDev ? "script-src 'self' 'unsafe-inline'" : "script-src 'self'";
  const connectSrc = isDev ? "connect-src 'self' ws: wss:" : "connect-src 'self'";

  const csp = [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' https://sscasn.bkn.go.id data:",
    connectSrc,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');

  res.setHeader('Content-Security-Policy', csp);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Permissions-Policy',
    'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()',
  );
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');

  if (!isDev) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
}

/**
 * Rate limiter per-IP dengan batas jumlah IP maksimum di memori (mencegah serangan OOM).
 */
export function createRateLimiter({ windowMs = 60_000, maxRequests = 120, maxTrackedIps = 5_000 } = {}) {
  const buckets = new Map(); // ip -> { count, resetAt }

  return function checkRateLimit(ip) {
    const now = Date.now();

    // Bersihkan entri kedaluwarsa apabila tabel penuh
    if (buckets.size >= maxTrackedIps && !buckets.has(ip)) {
      for (const [k, v] of buckets) {
        if (now >= v.resetAt) buckets.delete(k);
        if (buckets.size < maxTrackedIps * 0.8) break;
      }
      // Jika masih penuh karena banjir IP baru simultan, buang entri tertua (FIFO/LRU)
      if (buckets.size >= maxTrackedIps) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey !== undefined) buckets.delete(oldestKey);
      }
    }

    const entry = buckets.get(ip);
    if (!entry || now >= entry.resetAt) {
      buckets.set(ip, { count: 1, resetAt: now + windowMs });
      return { allowed: true, retryAfterSec: 0 };
    }

    if (entry.count >= maxRequests) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
      };
    }

    entry.count += 1;
    return { allowed: true, retryAfterSec: 0 };
  };
}
