import { getRates } from '../src/rates.mjs';

const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-frame-options': 'DENY',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'content-security-policy': "default-src 'self'; connect-src 'self' https://api.frankfurter.dev https://api.currencyapi.com; img-src 'self' data:; style-src 'self'; script-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
};

function getQuery(req, key) {
  const direct = req.query?.[key];
  if (direct !== undefined) return Array.isArray(direct) ? direct[0] : direct;
  return new URL(req.url || '/', 'https://paycal.invalid').searchParams.get(key);
}

export default async function handler(req, res) {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) res.setHeader(name, value);
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const base = getQuery(req, 'base') || 'USD';
  const force = getQuery(req, 'refresh') === '1';
  try {
    const payload = await getRates(base, {
      force,
      currencyApiKey: process.env.CURRENCYAPI_API_KEY || ''
    });
    return res.status(200).json(payload);
  } catch (error) {
    return res.status(error.status || 502).json({
      error: 'Unable to retrieve exchange rates.',
      message: error.message,
      retryable: true
    });
  }
}
