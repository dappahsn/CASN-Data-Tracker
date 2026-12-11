// Server HTTP produksi yang telah diperkeras (Security Headers, Anti-Path-Traversal, Anti-Slowloris, & Rate Limit).
// Jalankan: npm run build && npm start
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applySecurityHeaders, isSafeRequestUrl } from './security.js';
import { createSscasnApiMiddleware } from './sscasnGateway.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '../dist');
const PORT = Number(process.env.PORT) || 5173;
const HOST = process.env.HOST || (process.env.PORT || process.env.RENDER ? '0.0.0.0' : 'localhost');

const MIME = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
});

const apiMiddleware = createSscasnApiMiddleware({ isDev: false });

function resolveSafeStaticFile(rawPathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(rawPathname);
  } catch {
    return null;
  }

  // Blokir akses ke file tersembunyi / dotfiles (.env, .git, dll.)
  if (decoded.split('/').some((seg) => seg.startsWith('.') && seg !== '.')) {
    return null;
  }

  const relativeTarget = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  const candidate = path.resolve(DIST_DIR, relativeTarget);

  // Proteksi Path Traversal ketat dengan batas pemisah direktori
  if (candidate !== DIST_DIR && !candidate.startsWith(DIST_DIR + path.sep)) {
    return null;
  }

  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return candidate;
  }

  const fallback = path.join(DIST_DIR, 'index.html');
  return fs.existsSync(fallback) ? fallback : null;
}

const server = http.createServer((req, res) => {
  if (!isSafeRequestUrl(req.url)) {
    applySecurityHeaders(res, { isDev: false });
    res.writeHead(414, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('URI Too Long');
    return;
  }

  apiMiddleware(req, res, () => {
    applySecurityHeaders(res, { isDev: false });

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method Not Allowed');
      return;
    }

    const pathname = new URL(req.url, 'http://localhost').pathname;
    const filePath = resolveSafeStaticFile(pathname);
    if (!filePath) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const isImmutableAsset = filePath.includes(`${path.sep}assets${path.sep}`);
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': isImmutableAsset ? 'public, max-age=31536000, immutable' : 'no-cache',
    });

    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(filePath).pipe(res);
  });
});

// Proteksi terhadap serangan Slowloris / koneksi menggantung
server.headersTimeout = 15_000;
server.requestTimeout = 30_000;
server.keepAliveTimeout = 5_000;

server.listen(PORT, HOST, () => {
  console.log(`CASN Data Tracker (Production) berjalan aman di http://${HOST}:${PORT}`);
});
