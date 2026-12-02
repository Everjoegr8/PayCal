# Paycal release checklist

## Completed in this source package

- [x] Responsive currency converter and reverse conversion.
- [x] Dynamic currency list from reference-rate API response.
- [x] Currency pair swap and quick amounts.
- [x] Manual quote override for a selected pair.
- [x] Reference rate source and observation-date labels.
- [x] Searchable market board with inverse rates, observation dates, and provider provenance where supplied.
- [x] Payment profiles for requested services.
- [x] Editable foreign and local fee assumptions.
- [x] Custom all-in FX rate.
- [x] Configurable reserve and upward denomination rounding.
- [x] Receipt-based observed-rate calibration and toggle.
- [x] Local persistence, data export/import and clear-data control.
- [x] API health endpoint and response caching.
- [x] Node unit tests for core calculation logic and rate parsing.
- [x] No external npm runtime dependencies.

## Required before production launch

- [ ] Deploy to a public HTTPS host and verify the deployment's outbound access to the selected FX provider.
- [ ] Confirm the live API response structure, currency coverage, and NGN observation date from the production region.
- [ ] Review the current Frankfurter/CurrencyAPI terms and any usage-volume limits before public launch.
- [ ] Add monitoring for `/api/health`, rate-service failures and stale-rate fallback frequency.
- [ ] Run browser QA on current Chrome, Edge, Firefox and Safari, plus mobile viewport widths.
- [ ] Add a CSP nonce or hash if any future release introduces inline scripts or styles; current code uses self-hosted assets.
- [ ] Add a privacy policy and terms page before collecting analytics or account data.
- [ ] Validate fee assumptions against actual provider checkout screens and statements before marking any profile as verified.
- [ ] If public usage grows, add rate-request deduplication, persistent server cache and API-provider SLA planning.
- [ ] Decide whether to add login/cloud sync. Current release intentionally stores profiles only in the local browser.

## Acceptance checks

1. `npm run check` passes.
2. `npm test` passes.
3. `/api/health` returns JSON with `status: "ok"`.
4. `/` serves the Paycal application.
5. `/api/rates?base=USD` returns a rate object or a clear 502/503 when the upstream service is unavailable; it must never return a placeholder rate.
6. A manual pair quote converts offline and is labeled as user-supplied.
7. A $20 estimate with 1% reserve and 1 NGN rounding increment computes its expected debit and funding target from the actual live NGN rate returned by the API.
8. Profiles survive page reloads and can be exported/imported.
