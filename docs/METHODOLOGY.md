# Paycal rate and payment methodology

## Rate-source selection

The default source is Frankfurter API v2. It was selected because the provider documents:

- A blended reference-rate dataset across 112 central banks and official sources.
- 219 currencies and other assets.
- Middle rates, not an executable bid/ask quote.
- Rate observation dates and optional provider attribution metadata.
- Free use in commercial products, with caching permitted.

Paycal uses the blended quote rate for conversion and retains the per-provider observations returned by `expand=providers` as provenance metadata. The market board displays the active contributor count and allows the user to expand each row for provider-level rates, observation dates and exclusions. The application continues to label the converted result as a reference rate.

Optional CurrencyAPI support is environment-controlled. If an API key is supplied, Paycal tries CurrencyAPI first and falls back to Frankfurter if that request fails. The user/deployer is responsible for using a CurrencyAPI subscription whose terms permit the deployment and intended use.

## Source and observation dates

Frankfurter v2's rate endpoint returns rows with a `quote`, `rate` and `date`. Paycal stores the date for each quote so the UI can say when that particular rate was observed. Where the API supplies provider attribution, Paycal also retains the provider observations and counts only non-excluded contributors for the market-board source count. The provider breakdown is available in an expandable source detail on each market-board row. It does not infer a timestamp from the current time and falsely display it as a market publication time.

If the rate service is unavailable:

1. The Node server can return a prior in-memory snapshot as a stale fallback.
2. The browser can display a previously saved local snapshot.
3. If no snapshot exists, the app shows that the rate is unavailable. It does not insert a fabricated or hard-coded live quote.

## NGN market treatment

A single USD/NGN number does not represent all Nigerian payment routes. The following can differ:

- CBN/NFEM and other official reference measures.
- Bank/card issuer conversion.
- USD wallet funding and virtual-card rates.
- Remittance provider buy/sell prices.
- Parallel-market cash quotes.

Paycal uses a global blended middle/reference rate for the general converter. For NGN the selected Frankfurter currency catalogue lists Nigerian-naira coverage from multiple contributing providers; the market board shows the contributing-source count when attribution is available. This is still a blended reference measure, not a live retail quote. The user can manually supply a bank, wallet, cash-dealer or card quote for a specific pair. The payment calculator supports a custom all-in rate and receipt calibration.

The preset names (Raenest, Grey, Hostinger, Vercel, Claude, Cursor, Google, GitHub, etc.) identify the user's own fee profiles. They do not imply an affiliation or verified fee agreement with those companies.

## Fee model

The calculator keeps foreign-currency fees separate from local-currency card fees. This avoids applying every percentage to the wrong base amount.

1. Tax and foreign fees are added to the merchant's foreign-currency amount.
2. The foreign subtotal is converted at the effective rate.
3. Local percentage fees and fixed local fees are added in NGN.
4. Tax on local fees is applied to those fees.
5. Safety allowance is added after the estimated debit.
6. The total funding target is rounded upward only after those calculations.

The safety allowance is not described as an issuer fee. It is an explicit user-selected contingency.

## Calibration

The observed all-in rate is:

```text
actual NGN debit / foreign amount charged
```

When enabled, that rate replaces the other modeled fee inputs because the observed statement debit already includes their combined effect for that transaction. The calibration can be disabled, leaving the separate editable fee model intact.

An observed rate is not a promise that future transactions will settle at the same rate. Fixed fees, differing amounts, merchant-country tax, issuer pricing and FX movement can all change the result.
