const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-frame-options': 'DENY',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'content-security-policy': "default-src 'self'; connect-src 'self' https://api.frankfurter.dev https://api.currencyapi.com; img-src 'self' data:; style-src 'self'; script-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
};

export default function handler(req, res) {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) res.setHeader(name, value);
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  return res.status(200).json({
    status: 'ok',
    app: 'Paycal',
    version: '1.0.0',
    rateSource: process.env.CURRENCYAPI_API_KEY ? 'CurrencyAPI with Frankfurter fallback' : 'Frankfurter',
    serverTime: new Date().toISOString()
  });
}
