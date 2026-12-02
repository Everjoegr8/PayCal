const FRANKFURTER_BASE = 'https://api.frankfurter.dev/v2';
const CURRENCY_API_BASE = 'https://api.currencyapi.com/v3';
const CACHE_TTL_MS = 3 * 60 * 1000;
const requestCache = new Map();

export function parseFrankfurterPayload(payload, base) {
  // Frankfurter v2 returns one row per quote: { date, base, quote, rate }.
  // Be tolerant of either a plain array or a wrapped { data: [...] } response.
  const rows = Array.isArray(payload) ? payload : (Array.isArray(payload?.data) ? payload.data : null);
  if (!rows) throw new Error('Unexpected Frankfurter response format.');

  const rates = { [base]: 1 };
  let latestDate = null;
  const rateDates = {};
  const providerDetails = {};
  const providerCounts = {};
  for (const row of rows) {
    const quote = String(row.quote ?? row.currency ?? '').toUpperCase();
    const rate = Number(row.rate ?? row.value);
    const date = row.date ?? row.observation_date;
    if (quote && Number.isFinite(rate) && rate > 0) {
      rates[quote] = rate;
      if (date) rateDates[quote] = date;
      if (Array.isArray(row.providers)) {
        providerDetails[quote] = row.providers.map(provider => ({
          key: String(provider.key ?? provider.provider ?? 'Unknown'),
          date: provider.date ?? null,
          rate: provider.rate !== null && provider.rate !== undefined && Number.isFinite(Number(provider.rate)) ? Number(provider.rate) : null,
          excluded: provider.excluded === true
        }));
        providerCounts[quote] = providerDetails[quote].filter(provider => !provider.excluded).length;
      }
    }
    if (date && (!latestDate || date > latestDate)) latestDate = date;
  }
  if (Object.keys(rates).length < 2) throw new Error(`No rates returned for ${base}.`);
  return {
    base,
    rates,
    rateDates,
    providerDetails,
    providerCounts,
    source: 'Frankfurter blended reference rates',
    sourceUrl: 'https://frankfurter.dev/',
    rateDate: latestDate,
    checkedAt: new Date().toISOString(),
    updatePolicy: 'Rates are published by contributing sources once or a few times a day; the API blends available middle rates.',
    attribution: 'Exchange rates by Frankfurter (frankfurter.dev).'
  };
}

async function fetchFrankfurter(base) {
  const url = `${FRANKFURTER_BASE}/rates?base=${encodeURIComponent(base.toLowerCase())}&expand=providers`;
  const response = await fetch(url, { signal: AbortSignal.timeout(12000), headers: { accept: 'application/json' } });
  if (!response.ok) throw new Error(`Frankfurter returned HTTP ${response.status}.`);
  return parseFrankfurterPayload(await response.json(), base);
}

async function fetchCurrencyApi(base, apiKey) {
  const url = `${CURRENCY_API_BASE}/latest?base_currency=${encodeURIComponent(base)}`;
  const response = await fetch(url, {
    signal: AbortSignal.timeout(12000),
    headers: { accept: 'application/json', apikey: apiKey }
  });
  if (!response.ok) throw new Error(`CurrencyAPI returned HTTP ${response.status}.`);
  const payload = await response.json();
  if (!payload?.data || typeof payload.data !== 'object') throw new Error('Unexpected CurrencyAPI response format.');
  const rates = { [base]: 1 };
  for (const [code, item] of Object.entries(payload.data)) {
    const rate = Number(item?.value);
    if (Number.isFinite(rate) && rate > 0) rates[code.toUpperCase()] = rate;
  }
  if (Object.keys(rates).length < 2) throw new Error(`No CurrencyAPI rates returned for ${base}.`);
  return {
    base,
    rates,
    source: 'CurrencyAPI reference rates',
    sourceUrl: 'https://currencyapi.com/',
    rateDate: payload.meta?.last_updated_at ?? null,
    checkedAt: new Date().toISOString(),
    updatePolicy: 'Update frequency depends on the CurrencyAPI subscription plan.',
    attribution: 'Exchange rates by CurrencyAPI (currencyapi.com).'
  };
}

export async function getRates(baseCode, options = {}) {
  const base = String(baseCode || 'USD').trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(base)) throw new TypeError('base must be a three-letter ISO currency code.');

  const now = Date.now();
  const cached = requestCache.get(base);
  if (!options.force && cached && now - cached.cachedAt < CACHE_TTL_MS) {
    return { ...cached.payload, cache: 'hit' };
  }

  const errors = [];
  let payload;
  if (options.currencyApiKey) {
    try {
      payload = await fetchCurrencyApi(base, options.currencyApiKey);
    } catch (error) {
      errors.push(error.message);
    }
  }

  // Frankfurter is the default because its published terms permit commercial use.
  if (!payload) {
    try {
      payload = await fetchFrankfurter(base);
    } catch (error) {
      errors.push(error.message);
    }
  }

  if (!payload) {
    const previous = requestCache.get(base);
    if (previous) {
      return {
        ...previous.payload,
        cache: 'stale-fallback',
        warning: `Live rate source unavailable. Showing a previously fetched rate. ${errors.join(' ')}`
      };
    }
    const error = new Error(`Rate service unavailable. ${errors.join(' ')}`);
    error.status = 503;
    throw error;
  }

  requestCache.set(base, { payload, cachedAt: now });
  return { ...payload, cache: 'miss' };
}

export function clearRateCache() {
  requestCache.clear();
}
