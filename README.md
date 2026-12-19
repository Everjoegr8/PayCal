<a href="https://paycal-two.vercel.app">
<picture>
  <source media="(max-width: 600px)" srcset=".github/readme/banner-mobile.svg">
  <img src=".github/readme/banner.svg" alt="PayCal. Know the rate. Know the real cost." width="100%">
</picture>
</a>

**The rate on Google is not what your bank will charge you.** PayCal shows the published exchange rate, then adds the tax, card fees and bank markup, so you know how much to have in your account before you pay for something abroad.

### [Open PayCal](https://paycal-two.vercel.app)

<img src=".github/readme/payment.png" alt="The PayCal payment planner. A 20 dollar payment shows a recommended 28,140 naira to have available, with each cost listed." width="100%">

<sub>Screenshot taken on 19 December 2026 using the 18 December reference rate.</sub>

## What it does

- **Converts in both directions** between every currency the live rate feed supports, and shows the source and date of the rate.
- **Plans a payment.** Choose a service such as Raenest, Grey, Hostinger, Vercel, Claude, Cursor, Google, GitHub, OpenAI or AWS, and edit any fee.
- **Counts every cost:** merchant tax, foreign transaction fee, exchange markup or your own all-in rate, local card fee, tax on fees, a safety allowance and rounding up.
- **Learns from a real charge.** Enter what your bank actually took for a past payment and PayCal adjusts that service's profile.
- **Keeps it private.** Profiles are saved in your browser. PayCal never asks for card numbers, passwords or bank logins.

> **Please note:** the service presets are editable assumptions, not official or verified fee schedules. The default feed is a blended reference rate, not a guaranteed Nigerian card, remittance or cash-market quote. Confirm the final debit with your provider.

<img src=".github/readme/convert.png" alt="The PayCal currency converter showing 20 US dollars as 27,860.40 naira, with the rate source and date" width="100%">

## Run it locally

You need Node.js 20 or newer. There is nothing else to install.

```bash
npm start            # then open http://localhost:3000
```

```bash
npm run check && npm test
```

On Windows you can double-click `start-paycal.bat` instead.

## Where the rates come from

[Frankfurter](https://frankfurter.dev) API v2 is the default public feed. Set `CURRENCYAPI_API_KEY` to try CurrencyAPI first and fall back to Frankfurter. Check the terms and limits of any paid feed before you launch with it.

## Deploy it

| Where | How |
|---|---|
| **Vercel** | Import this repository and keep the project root at `./`. `vercel.json` serves `public/` and runs `/api/health` and `/api/rates` from `api/`. |
| **Render or any Node host** | Run `npm run check && npm test`, then `npm start`. |
| **Docker** | `docker build -t paycal .` then `docker run --rm -p 3000:3000 paycal` |

## Read more

- [How the estimate is calculated](docs/METHODOLOGY.md)
- [Release checklist](docs/RELEASE_CHECKLIST.md)
- `Paycal.zip` holds the full source archive, with its checksum in `Paycal.sha256`

---

MIT licensed, see [LICENSE](LICENSE). Built by [Everjoe](https://github.com/Everjoegr8) at [ERA Technologiz](https://eratechnologiz.com.ng), Lagos, Nigeria.
