import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getRates } from './src/rates.mjs';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PUBLIC_DIR = resolve(ROOT, 'public');

// Load a local .env file without requiring dotenv; platform environment variables win.
try {
  const envFile = await readFile(join(ROOT, '.env'), 'utf8');
  for (const line of envFile.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const separator = trimmed.indexOf('=');
    if (separator < 1) continue;
    const key = trimmed.slice(0, separator).trim();
    const value = trimmed.slice(separator + 1).trim().replace(/^['"]|['"]$/g, '');
    if (process.env[key] === undefined) process.env[key] = value;
  }
} catch { /* A .env file is optional. */ }

const PORT = Number(process.env.PORT || 3000);
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json; charset=utf-8'
};

function sendJson(res, status, body) {
  const content = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(content)
  });
  res.end(content);
}

async function serveStatic(pathname, res) {
  let requested = decodeURIComponent(pathname === '/' ? '/index.html' : pathname);
  requested = normalize(requested).replace(/^([.][.][/\\])+/, '');
  const filePath = resolve(PUBLIC_DIR, `.${requested}`);
  if (filePath !== PUBLIC_DIR && !filePath.startsWith(PUBLIC_DIR + sep)) {
    sendJson(res, 403, { error: 'Forbidden.' });
    return;
  }
  try {
    const fileStat = await stat(filePath);
    if (!fileStat.isFile()) throw new Error('Not a file');
    const content = await readFile(filePath);
    res.writeHead(200, {
      'content-type': MIME[extname(filePath)] || 'application/octet-stream',
      'content-length': content.length,
      'cache-control': extname(filePath) === '.html' ? 'no-cache' : 'public, max-age=3600'
    });
    res.end(content);
  } catch {
    sendJson(res, 404, { error: 'Not found.' });
  }
}

const server = http.createServer(async (req, res) => {
  // Baseline hardening; no third-party scripts or external assets are required.
  res.setHeader('x-content-type-options', 'nosniff');
  res.setHeader('referrer-policy', 'strict-origin-when-cross-origin');
  res.setHeader('x-frame-options', 'DENY');
  res.setHeader('permissions-policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('content-security-policy', "default-src 'self'; connect-src 'self' https://api.frankfurter.dev https://api.currencyapi.com; img-src 'self' data:; style-src 'self'; script-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'");

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }

  if (url.pathname === '/api/health') {
    sendJson(res, 200, {
      status: 'ok',
      app: 'Paycal',
      version: '1.0.0',
      rateSource: process.env.CURRENCYAPI_API_KEY ? 'CurrencyAPI with Frankfurter fallback' : 'Frankfurter',
      serverTime: new Date().toISOString()
    });
    return;
  }

  if (url.pathname === '/api/rates') {
    try {
      const base = url.searchParams.get('base') || 'USD';
      const force = url.searchParams.get('refresh') === '1';
      const payload = await getRates(base, {
        force,
        currencyApiKey: process.env.CURRENCYAPI_API_KEY || ''
      });
      sendJson(res, 200, payload);
    } catch (error) {
      sendJson(res, error.status || 502, {
        error: 'Unable to retrieve exchange rates.',
        message: error.message,
        retryable: true
      });
    }
    return;
  }

  await serveStatic(url.pathname, res);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Paycal is running at http://localhost:${PORT}`);
});

function shutdown() {
  server.close(() => process.exit(0));
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
