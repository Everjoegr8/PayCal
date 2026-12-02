# Paycal — Currency, clarified

Paycal is a universal currency converter and smart international-payment estimator. It separates published reference FX rates from the actual fees and settlement rate a bank, card issuer or payment provider may apply.

## What it does

- Converts all currencies supported by the live rate provider in either direction.
- Displays rate source, observation date and provider provenance where available.
- Includes editable payment profiles for Raenest, Grey, Hostinger, Vercel, Claude, Cursor, Google, GitHub, OpenAI, AWS and more.
- Models merchant tax, foreign transaction fees, FX markup/custom all-in rates, local card fees, fee taxes, reserve and upward funding rounding.
- Calibrates a provider profile from the actual NGN debit and foreign-currency amount on a settled transaction.
- Stores profiles locally in the browser. It does not ask for card numbers, credentials or bank logins.

**Important:** service presets are editable assumptions, not official or verified fee schedules. The default FX feed is a blended reference rate, not a guaranteed Nigerian card, remittance or cash-market quote. Confirm final checkout debits with the provider.

## Run locally

Requires Node.js 20+; no third-party npm dependencies are needed.

```bash
npm run check
npm test
npm start
```

Open `http://localhost:3000`. On Windows, double-click `start-paycal.bat`.

## Rate sources

Frankfurter API v2 is the default public reference-rate feed. Optionally set `CURRENCYAPI_API_KEY` to try CurrencyAPI first, with Frankfurter fallback. Review the terms and subscription limits of any optional commercial feed before launch.

## Deploy

- **Vercel:** import this repository; keep the project root at `./`. `vercel.json` serves `public/` and routes `/api/health` and `/api/rates` through serverless handlers in `api/`.
- **Render / Node host:** run `npm run check && npm test`, then `npm start`.
- **Docker:** `docker build -t paycal .` then `docker run --rm -p 3000:3000 paycal`.

See `docs/METHODOLOGY.md`, `docs/RELEASE_CHECKLIST.md`, and the full `paycal/` source archive `Paycal.zip` for more detail.

## License

MIT — see `LICENSE`.
