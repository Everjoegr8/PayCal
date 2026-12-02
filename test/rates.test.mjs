import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFrankfurterPayload } from '../src/rates.mjs';

test('parses Frankfurter v2 rows and adds the base currency at parity', () => {
  const parsed = parseFrankfurterPayload([
    { date: '2026-12-01', base: 'USD', quote: 'NGN', rate: 1381.25, providers: [
      { key: 'IMF', date: '2026-12-01', rate: 1380.9 },
      { key: 'PROVIDER_X', date: '2026-11-30', rate: 1500, excluded: true }
    ] },
    { date: '2026-12-01', base: 'USD', quote: 'EUR', rate: 0.86 },
    { date: '2026-11-30', base: 'USD', quote: 'GBP', rate: 0.75 }
  ], 'USD');
  assert.equal(parsed.base, 'USD');
  assert.equal(parsed.rates.USD, 1);
  assert.equal(parsed.rates.NGN, 1381.25);
  assert.equal(parsed.rates.EUR, 0.86);
  assert.equal(parsed.rateDate, '2026-12-01');
  assert.equal(parsed.providerCounts.NGN, 1);
  assert.equal(parsed.providerDetails.NGN.length, 2);
  assert.equal(parsed.providerDetails.NGN[1].excluded, true);
  assert.match(parsed.source, /Frankfurter/);
});

test('rejects malformed or empty rate payloads', () => {
  assert.throws(() => parseFrankfurterPayload({ result: 'error' }, 'USD'), /Unexpected/);
  assert.throws(() => parseFrankfurterPayload([], 'USD'), /No rates returned/);
});

test('fetches a rate snapshot once, caches it, and reuses it for the next request', async () => {
  const originalFetch = globalThis.fetch;
  const { getRates, clearRateCache } = await import('../src/rates.mjs');
  let calls = 0;
  clearRateCache();
  globalThis.fetch = async (url) => {
    calls += 1;
    assert.match(String(url), /base=usd/);
    assert.match(String(url), /expand=providers/);
    return {
      ok: true,
      json: async () => [
        { date: '2026-12-01', base: 'USD', quote: 'NGN', rate: 1380.5, providers: [{ key: 'IMF', date: '2026-12-01', rate: 1380.5 }] },
        { date: '2026-12-01', base: 'USD', quote: 'EUR', rate: 0.86 }
      ]
    };
  };
  try {
    const first = await getRates('USD', { force: true });
    const second = await getRates('USD');
    assert.equal(first.rates.NGN, 1380.5);
    assert.equal(first.providerCounts.NGN, 1);
    assert.equal(first.cache, 'miss');
    assert.equal(second.cache, 'hit');
    assert.equal(calls, 1);
  } finally {
    globalThis.fetch = originalFetch;
    clearRateCache();
  }
});

test('returns a clearly labelled stale snapshot when refresh fails after a successful fetch', async () => {
  const originalFetch = globalThis.fetch;
  const { getRates, clearRateCache } = await import('../src/rates.mjs');
  clearRateCache();
  let fail = false;
  globalThis.fetch = async () => {
    if (fail) throw new Error('network unavailable');
    return {
      ok: true,
      json: async () => [
        { date: '2026-12-01', base: 'EUR', quote: 'USD', rate: 1.16 }
      ]
    };
  };
  try {
    const fresh = await getRates('EUR', { force: true });
    fail = true;
    const stale = await getRates('EUR', { force: true });
    assert.equal(fresh.cache, 'miss');
    assert.equal(stale.cache, 'stale-fallback');
    assert.match(stale.warning, /network unavailable/);
    assert.equal(stale.rates.USD, 1.16);
  } finally {
    globalThis.fetch = originalFetch;
    clearRateCache();
  }
});
