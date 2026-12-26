# Healthy

**Daily health challenges, healthy budget meals, personal diet plans and an AI assistant, built for Pi Network Pioneers.**

Healthy turns healthy living into a small daily habit: three short challenges a day, a streak, a catalogue of 226 affordable meals (70 Egyptian and 156 international), a weekly diet plan that adapts to the user's weight, and **Healthy AI**, which creates a meal, a workout or a 7-day challenge, suggests three meals from a photo of the fridge, or analyses a meal photo, all fitted to the user's allergies, preferences and what is left of today's calories. Pioneers sign in with their Pi account and pay for AI requests in Pi (user-to-app payments only).

- **Network: Pi Mainnet** (production Pi app, real Pi). Test payments exist only in a separate staging copy; see [Deployment](#deployment).
- Open in Pi Browser: <https://healthai4171.pinet.com> (the app's PiNet URL)
- Demo video (1 min 41 s): <https://youtube.com/shorts/K4iODQYycaM>
- Web host: <https://healthy-ai-app.vercel.app>
- Languages: English (default), Arabic with full RTL support, and Simplified Chinese (chosen automatically on a Chinese phone)
- License: [PiOS](./LICENSE) (Pi Open Source)

> Pi, Pi Network and the Pi logo are trademarks of the Pi Community Company.

## At a glance (Pi Next)

| | |
|---|---|
| **What it is** | A health-habit app in English, Arabic and Simplified Chinese: three small daily challenges, a food diary, affordable Egyptian meals, a weekly diet plan and AI tools. |
| **Who it is for** | Pi Pioneers in Egypt and the Arab world who want to eat better and build one small habit a day, on a normal budget. |
| **The problem** | Diet plans are expensive, foreign apps don't know Egyptian food, and counting calories takes real effort. |
| **How Pi is used** | Sign-in with Pi only (no email or password), verified on the server. AI credits and a monthly plan are paid in Pi (user-to-app), verified with the Pi API before anything is granted. Community features use badges and rankings only, never Pi prizes or fees. |
| **Demo video** | <https://youtube.com/shorts/K4iODQYycaM> (1 min 41 s) |
| **Free and paid** | Free: daily challenges, 226 meals, food diary, tracking. Healthy Plus (Pi, 30 days or one week, no auto-renewal): a personal 7-day meal plan with a shopping list, AI requests and a weekly report. The welcome screen shows a sample week before anyone pays. |
| **Your data** | Health details are optional. Nothing goes to the AI provider until the person has read what is sent and agreed; declared conditions stay out unless they switch them on. |
| **Open it** | In Pi Browser: <https://healthai4171.pinet.com> |

---

### What changed after the Pi Next midpoint review

| Feedback | What Healthy does now |
|---|---|
| Show a familiar meal and what the paid plan adds | The welcome screen opens with foul medames and baladi bread, then a browsable sample week from the real planner beside a short "free / Healthy Plus" comparison. The same sample is on the plan page. |
| Keep health details optional, and explain what the AI provider receives | A consent sheet before the first AI request names the provider and lists what is sent and what never is. Sharing conditions is a separate switch, off by default. Agreement can be withdrawn in the profile. See [Privacy of AI requests](#privacy-of-ai-requests). |
| Show how a purchase opens the paid plan | After the server verifies the payment, the sheet becomes a receipt (amount, active until, "Build my weekly plan") that leads straight to the plan. |
| Offer a next-week plan after the 7-day challenge and track who continues | On day 7 the Today page offers the next seven days around one focus (water, movement or food). The admin dashboard shows how many finished, saw it, chose it and **actually completed a challenge** in that week. See [Next week](#next-week-after-the-7-day-challenge). |

### December 2026: what real usage told us

Aggregated numbers (no personal data) showed where Pioneers stopped, and each point has an answer in the app:

| What we saw | What changed |
|---|---|
| Very few newcomers finished a first challenge: a form filled the screen and the challenges sat far below it | Today opens on **one easy challenge** with one button. The goal question comes after the first success. People coming back after a break get the same fresh start. |
| Purchases stopped half way and nobody knew why | Each failing step is recorded with the wallet's own message (`hl_payment_events`, admin card "Payment attempts"). The pay sheet shows where the payment is, offers a clean restart when the wallet is silent, and **Continue payment** appears on Today. A 7-day Healthy Plus makes the first purchase smaller. |
| Most clocks were on a Chinese time zone, while the app spoke English and Arabic | Simplified Chinese everywhere, and the regional menu follows the clock before the country of the connection. |
| Reminders kept going to people who had left | Daily for active people, weekly from day 7 with a "fresh start" message, none after 28 days (`hl_reminder_due`). |
| The group challenge worked because it was one tap | It is on Today, joined and checked in with one tap. |

---

## Table of contents

1. [Features](#features)
2. [Architecture](#architecture)
3. [Pi Network integration](#pi-network-integration)
   - [Sign-in with Pi](#sign-in-with-pi)
   - [Payments with Pi](#payments-with-pi)
4. [Reminders and notifications](#reminders-at-your-own-hour)
5. [Healthy AI](#healthy-ai)
6. [Data model and credits](#data-model-and-credits)
7. [Security](#security)
8. [Performance and scalability](#performance-and-scalability)
9. [Project structure](#project-structure)
10. [Getting started](#getting-started)
11. [Configuration](#configuration)
12. [Testing, monitoring and CI](#testing-monitoring-and-ci)
13. [Deployment](#deployment)
14. [Open source (PiOS)](#open-source-pios)
15. [Roadmap and known limitations](#roadmap-and-known-limitations)

---

## Features

| Area | What it does |
|---|---|
| **Daily challenges** | Three short challenges per day, one free swap, instant check-off, streak and reputation badges (7, 30 and 100-day streaks, sugar-free, water, walking, group challenge). |
| **Food diary** | "My day": calorie ring and protein / carbs / fat rings against the daily goal; log from the catalogue, a photo analysis or manually; repeat a recent meal in one tap; water in one tap. Catalogue, AI and repeated items are resolved on the server. |
| **Next-week plan** | After seven days in a row, one focus for the next seven days with a day-by-day preview; each day then includes one matching challenge. Finishing the starter challenge also opens Healthy Plus free for 7 days (once per account, no credits). |
| **Streak protection** | One missed day is forgiven automatically (a "freeze" that recharges after 7 days). |
| **Languages** | English, Arabic and Simplified Chinese: screens, all 226 meals, notifications and Healthy AI answers. The Chinese dictionary (`src/i18n/`) is downloaded only when it is used, and `npm run i18n:check` lists any text without a Chinese line. |
| **Display** | Light, dark or device theme and three text sizes, kept on the device. |
| **Meal catalogue** | 226 meals (breakfast, lunch, dinner): 70 Egyptian and 156 international, with an illustrative photo, calories, protein, ingredients and steps, shown a page at a time. Filters by cuisine, type and health tags. |
| **"I have these ingredients"** | Pick what is in the kitchen and see meals that are ready now, then meals missing one or two items. Free, no credits. |
| **Healthy AI** | Meal, workout, 7-day challenge, **"from my fridge"** (photo or typed ingredients, three meal ideas) and **photo analysis** (calorie, protein, carbs and fat estimate with ranges). One credit per request, refunded automatically on failure. Free one-tap changes after a result (cheaper, no meat, fewer calories, more protein, quicker, swap an ingredient; easier / harder / shorter workouts). |
| **AI preferences** | Allergies and disliked foods (enforced again on the output), people cooked for, fitness level, equipment and joints to go easy on. All optional; the ones a person adds are sent with their requests, after consent. |
| **Diet plan** | Weekly plan from weight, height, age, goal, activity and declared conditions, built from the person's regional menu (affordable Egyptian meals by default). Every day lands within ±5% of the calorie target with realistic portions (¾ to 1½ servings); high targets are completed with simple Egyptian snacks instead of oversized plates, and protein is kept near 1.4-1.8 g per kg. Weekly adjustment from logged weight. Water target and shopping list. Any meal can be swapped for another that fits with one tap (free, no AI). |
| **Progress** | Weight log, habit log, calorie average over fully logged days, weekly report with a short AI-written insight (plan subscribers, no credit), and a **Share** button that sends a short text with the app's PiNet link (the device's own share sheet, or copy). No images and no platform-specific buttons. |
| **Community** | 7-day challenge with a friend (an invite link that opens its own page, works for 30 days and up to five friends, and tells the inviter who joined), weekly group challenge, weekly and monthly leaderboards, two teams, shared recipes with likes and saves, referrals. Reputation and badges only; member counts and ranks stay hidden until a group has five members. |
| **Wallet** | Credit balance, plan expiry, purchase history. |
| **Admin** | Statistics, retention funnel, next-week report, AI cost per request type, challenge and meal management, audit log. |

Product rules: general nutrition guidance only (no diagnosis, treatment, medication, supplements or fasting advice), no health data on public surfaces, and no prizes or fees in Pi in the community features.

## Architecture

```mermaid
flowchart LR
  subgraph Client["Pi Browser"]
    UI["Next.js UI (React 19)"]
    SDK["Pi SDK 2.0"]
  end
  subgraph Vercel["Vercel (Next.js route handlers, region lhr1)"]
    API["/api/* (server only)"]
    CDN["CDN cache (/api/public/*)"]
  end
  subgraph Services
    PI["Pi Platform API (api.minepi.com)"]
    DB[("Supabase Postgres (hl_* tables, RLS locked)")]
    AI["AI provider (Meta Muse Ember by default)"]
    RATE["Live Pi rate feed"]
  end
  UI -->|Bearer session token| API
  UI -->|public GET, no token| CDN --> API
  SDK <-->|authenticate / createPayment| PI
  API -->|verify token, approve, complete| PI
  API -->|service role key, server only| DB
  API --> AI
  API --> RATE
```

- **Next.js 16 (App Router), TypeScript, Tailwind CSS v4.** Route handlers are the only backend.
- **The browser never talks to the database.** All tables have row-level security enabled with no policies and anonymous privileges revoked; only the server uses the service-role key.
- **Server trust model.** The client is untrusted: prices, amounts, identities, timezones and credit balances are all decided on the server.
- **Public vs private API.** Data identical for every visitor is served from `/api/public/*` with CDN cache headers; everything user-specific is private and never cached.

## Pi Network integration

### Sign-in with Pi

```mermaid
sequenceDiagram
  participant U as Pioneer (Pi Browser)
  participant C as Healthy client
  participant S as Healthy server
  participant P as Pi Platform API
  U->>C: Tap "Sign in with Pi"
  C->>U: Pi.authenticate(["username","payments"])
  U-->>C: accessToken
  C->>S: POST /api/auth/pi { accessToken }
  S->>P: GET /v2/me (Bearer accessToken)
  P-->>S: { uid, username }
  S->>S: upsert profile, create signed session (HMAC-SHA256, 7 days)
  S-->>C: session token
  C->>S: Authorization: Bearer <session token> on every API call
```

- The Pi access token is verified **server-side** against `https://api.minepi.com/v2/me`; the client's claimed username is never trusted.
- The server issues its own HMAC-SHA256 session token bound to the Pi `uid`. Sessions are **revocable** (`token_version`), and signing out invalidates the token on the server.
- A recycled username with a different `uid` is refused.
- Pi's Platform API exposes **no KYC status** (`/me` returns only the app-specific uid, username and scopes), so Healthy does not gate on KYC. Every Pi-authenticated user is eligible; abuse is limited by real-streak requirements for free credits, capped referral rewards, per-user and global AI caps, and real Pi payments. `PI_KYC_MODE=strict` re-enables a flag check if Pi ever provides one.
- The `payments` scope is requested at sign-in so the Pi SDK can start payments; incomplete payments from earlier sessions are recovered automatically.

### Pi Sign-In outside Pi Browser (OAuth)

On an ordinary browser (for example the installed web app), the sign-in button starts **Pi Sign-In** (OAuth implicit flow): the user is sent to `accounts.pinet.com/oauth/authorize` with the app's public client id and a random `state`; Pi returns an access token in the URL fragment to `/signin/callback`, which checks the `state`, removes the token from the address bar and sends it to `POST /api/auth/pi`. The server verifies it with the Pi API exactly like an in-app token, so nothing is trusted on the client. Payments still require Pi Browser (Pi Wallet).

Register these redirect URIs in Pi Developers: `https://<your-domain>/signin/callback` (and `http://localhost:3000/signin/callback` for local work). The domain must be verified with `validation-key.txt`.

### Payments with Pi

Healthy uses **user-to-app (U2A) payments only**. There is no escrow, no app-to-user payout, no transfer between users and no auto-renewal.

```mermaid
sequenceDiagram
  participant C as Healthy client
  participant S as Healthy server
  participant P as Pi Platform API
  participant D as Postgres
  C->>S: POST /api/purchases { item }
  S->>S: live quote at the current Pi rate, rounded UP to whole Pi
  S->>D: insert purchase (amount, item, payer) status=pending
  S-->>C: { purchaseId, amountPi, memo }
  C->>P: Pi.createPayment({ amount, memo, metadata:{purchaseId} })
  P-->>C: onReadyForServerApproval(paymentId)
  C->>S: POST /api/payments/approve
  S->>P: GET payment, verify, then approve
  P-->>C: onReadyForServerCompletion(paymentId, txid)
  C->>S: POST /api/payments/complete
  S->>P: GET payment, verify, then complete
  S->>D: hl_complete_purchase() (atomic, idempotent grant)
  S-->>C: credits / plan granted
```

Verification (`src/server/payment-verify.ts`) checks, against the **purchase row stored on the server**, never against client input:

- the amount equals the server-quoted amount, the item and memo match, and the payment is `user_to_app`;
- the payer's Pi `uid` is the purchase owner;
- the payment is not cancelled and the transaction is verified;
- the Pi payment id is unique (database unique index), so a payment can never be replayed against another purchase.

The grant is a single SQL transaction (`hl_complete_purchase`) that takes a per-purchase lock, so concurrent completions cannot grant twice. Recovery is built in: `reconcileOne` for stuck payments, `/api/payments/incomplete` for payments left open by the SDK, and a daily cron job.

Items are a monthly plan (30 days, no auto-renewal) and two credit packs. Prices are shown in the app in Pi before the Pioneer confirms (the server adjusts them to the market at purchase time, rounded to a whole Pi) and locked for 30 minutes. Definitions live in `src/config/pricing.ts`; `PRICING_MODE=fixed` uses fixed Pi amounts (useful on a Testnet staging copy, where Test-Pi has no market price).

## Reminders at your own hour

Each person chooses a reminder hour in their profile (default 17:00 local time). People who stop visiting hear from us less and less: every day for the first 3 days away (14 for those who picked their own hour), then once a week, and nothing after 28 days. An hourly **database scheduler** (Supabase `pg_cron` + `pg_net`, see [`supabase/scheduler.sql`](./supabase/scheduler.sql)) calls `/api/cron/reminders` with a dedicated `SCHEDULER_SECRET`; Vercel Cron remains as a daily fallback. The SQL function `hl_claim_reminders` atomically claims people whose local hour is now and who have not done a challenge, so overlapping or repeated runs can never send twice. Plans ending within 3 days get one notice per expiry date (`hl_claim_expiry_notices`). The text is built from the person's real day: calories and protein left ("600 kcal left today"), a nudge to log the first meal, or the plain challenge reminder when they are at their goal or have no data; it never shames. Delivery uses the Pi Notification Center and Web Push, both with high priority.

## Installable app and reminders (PWA)

Healthy is an installable web app (manifest, icons, service worker). In a regular browser users can add it to the home screen and turn on a **daily reminder** (Web Push, VAPID): the reminder job above (`/api/cron/reminders`) sends one notification only to people who have not completed a challenge that day in their own timezone. Subscriptions are stored per device in `hl_push_subscriptions` (deleted with the account); the service worker caches nothing. Pi Browser may not support Web Push; the feature simply stays off there.

### Pi Notification Center (in-app notifications)

Inside Pi, Healthy can reach Pioneers through the **Pi Notification Center** (`POST /v2/in_app_notifications/notify`, server API key). At sign-in the app also requests the `in_app_notifications` scope (falling back gracefully if a Pi version does not accept it). The daily job sends one reminder to people active in the last 30 days who have not completed a challenge today; Pi delivers it only to users who consented and have notifications on, and the notification opens `/today`. Limits respected: 256 per request, 48 per user per 24 hours (we send at most one). Users can turn it off in their profile (`notify_pi`).

## Healthy AI

The AI layer is a provider abstraction (`src/server/ai/provider.ts`). Provider, model and key come from environment variables and never reach the client. Default: **Meta Model API, `muse-ember-1.1`** (`AI_PROVIDER=meta`); `anthropic` and OpenAI-compatible providers are also supported. If no key is configured, the AI features report "not configured" and never fabricate output.

How a request flows (`src/server/chef.ts`):

1. **Guards before any cost:** authentication, health disclaimer accepted, consent to send data to the AI provider, prompt length, safety screening of the request (no diagnosis, treatment, medication, children's diet plans), a single in-flight request per user, a cap on failed / refunded attempts (the only way to cost money without paying), and a very high global emergency brake. Paid requests have no hourly or daily quota: the credit balance is the limit.
2. **Spend one credit atomically** (`hl_spend_credit`, per-user lock, order: plan, then trial, then pack).
3. **Generate** with strict JSON schemas (zod), a time budget that actually cancels the provider call, web search for unfamiliar dishes (opt-in, `AI_WEB_SEARCH=on`) and a 30-day cache of identical requests.
4. **Validate the output:** schema, forbidden-content filter (supplements, doses, fasting, cure claims), a **1,200 kcal/day floor**, and consistency checks (calories vs ingredients vs macros) for photo analysis. Text recipes are written for one person; each ingredient carries grams and kcal, an ingredient far from the reference table (`src/config/egypt-foods.ts`) is pulled back to it, and the recipe total follows the ingredient sum when the model's own total is more than 12% away.
5. **Refund automatically** on refusal, timeout, unusable output or any error. A daily job refunds requests left pending by a crashed function.

**What the model knows about the user** (`src/server/ai/context.ts`): goal, the saved AI preferences, and for food requests and questions the calorie goal, today's calorie and protein totals and the local meal slot. Declared conditions are included only when the person switched that on (see below). Allergies and dislikes are not only prompt lines: every recipe and fridge idea is checked again on the server and an answer that uses them is rejected (and the credit refunded). Cache keys include these inputs, so personal answers are never shared between users.

### Privacy of AI requests

- **Consent first.** `assertAiConsent` guards every AI function on the server (403 `ai_consent_required`), so no screen can skip it. The weekly report summary and the AI that fills empty plan slots are simply left out without consent; the plan and the report still work.
- **What is sent:** the request text or photo, the goal, the preferences the person added (allergies, dislikes, household size, fitness level, equipment, joints), the calorie goal with today's totals and, for the Plus weekly summary, that week's numbers.
- **What is never sent:** Pi username, wallet, payments, age, sex, weight, height.
- **Conditions are opt-in** (`ai_share_health`, off by default). When off, someone who declared a condition gets one general "keep it gentle" instruction that is identical for every condition and gives no reason (`src/server/ai/person.ts`; a test compares the prompts). The app still shows its own cautions, computed locally.
- **Withdrawing** in the profile stops all requests and switches sharing off.

**From my fridge** (`fridgeMeals`): a photo and/or typed ingredients become three meal ideas with amounts, steps, calories, protein and the few items missing; one credit, same guarantees as any request.

**One-tap changes** (`refineResult`): free, capped (5 per result and 15 per day), one at a time; the original is kept and the change is saved as a new result. An AI workout or 7-day challenge can be started as tracked challenges on the Today page.

Photo analysis (`src/server/ai/scan.ts`): the user photographs a meal with the in-app camera; the image is compressed on the device, validated on the server (type, size, **header-parsed dimensions**) and sent to the model only to produce the estimate. **The photo is not stored**; only the text result is saved. Text inside images is treated as data, never as instructions. Ingredient calories are checked against a reference table of common Egyptian foods (`src/config/egypt-foods.ts`) and pulled back when they stray more than 30%; when two look-alike foods are possible the user is asked which one it is, and the totals update.

Cost control: real token and search usage is recorded per request (for every provider) with an estimated cost, shown in the admin dashboard per request type. The cost per request is very low.

## Data model and credits

All objects are prefixed `hl_`. Migrations are in [`supabase/migrations`](./supabase/migrations) and are applied in order.

| Table | Purpose |
|---|---|
| `hl_profiles` | One row per Pioneer: Pi identity, health profile, AI preferences and AI consent, language, timezone, session version |
| `hl_payment_events` | Why a payment stopped: step, message and browser version (server only, kept 90 days) |
| `hl_food_log`, `hl_push_subscriptions` | Food diary entries (calories, protein, carbs, fat) and Web Push subscriptions |
| `hl_challenges`, `hl_user_challenges`, `hl_streaks`, `hl_badges` | Daily challenges, streaks, badges |
| `hl_week_offers` | Next-week offer per finished week: seen, answer, focus, start day |
| `hl_meals`, `hl_meal_overrides`, `hl_favourites` | Catalogue and favourites |
| `hl_purchases`, `hl_subscriptions` | Pi purchases and plan validity |
| `hl_credit_ledger` | **Append-only** credit ledger; balances are always derived from it |
| `hl_ai_requests`, `hl_recipes`, `hl_ai_cache` | AI requests (with cost), saved results, 30-day cache |
| `hl_diet_plans`, `hl_weight_logs`, `hl_habit_logs`, `hl_weekly_reports` | Plans and progress |
| `hl_group_challenges`, `hl_group_challenge_members`, `hl_group_challenge_checks`, `hl_referrals` | Community |
| `hl_rate_limits`, `hl_admin_audit` | Rate limiter and admin audit trail |

Credits are a **ledger, not a counter**: UPDATE and DELETE on the ledger are blocked by a trigger, spending/refunding run inside functions under a per-user advisory lock, balances can never go negative, and refunds are idempotent. There are no free credits at sign-up: 3 free AI requests are granted once, after the 7-day starter challenge (unique index), together with 7 days of Healthy Plus.

### Next week after the 7-day challenge

A trigger on `hl_streaks` records an offer in `hl_week_offers` whenever a streak reaches a multiple of seven, whichever action moved it. The offer waits on Today for up to seven days. Accepting stores the focus and start day; `pickDay` (`src/server/challenges.ts`) then puts one matching challenge in each of those days, and the preview uses the same function, so it shows the real picks (they can change only if the challenge list is edited). `hl_admin_next_week` reports finished, seen, accepted, declined and **continued**, where continued means a challenge completed inside the accepted week, plus the same figure for people who did not choose it.

## Security

Reviewed end to end (payments, AI, privacy, API, database). Highlights:

- **Database perimeter:** RLS on every table with no policies, anonymous privileges revoked, service-role key server-only. Verified: anonymous reads/writes and RPC calls are denied.
- **Auth:** server-verified Pi tokens, revocable HMAC sessions, `uid` binding, constant-time secret comparisons, dev login disabled in production.
- **Payments:** server-side quote, amount/payer/memo/direction verification, unique payment id, atomic idempotent grant, quote age enforced only when opening a payment so a paid payment is always recoverable.
- **Privacy:** health notices (diabetes, hypertension, pregnancy cautions) are stripped from anything shown to other users; public leaderboards show only opted-in Pioneers; account deletion removes personal data while keeping the financial ledger and a minimal tombstone.
- **Abuse and cost controls:** per-endpoint rate limits (Postgres, shared across instances), a cap on failed AI attempts, a global emergency brake, an in-flight guard, input caps, safe refusal text, image header validation.
- **Web hardening:** CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` (camera on the same origin only), `noindex` on shared pages and the API.
- **Supply chain:** `npm audit` clean, no secrets in the repository, CI runs typecheck, tests and build on every push.

Known trade-offs are listed under [limitations](#roadmap-and-known-limitations).

## Performance and scalability

- **PostgREST over HTTPS** (supabase-js) means no per-user database connection; hot paths avoid N+1 queries.
- **CDN-cached public API** (`/api/public/meals`, `/api/public/meals/[id]`, `/api/public/community`): identical-for-everyone data is cached at the edge (`s-maxage` + `stale-while-revalidate`); the private overlay (`/api/community/me`, `/api/favourites/ids`) is never cached.
- **SQL aggregation** for leaderboards, team totals and monthly rankings instead of pulling rows into the server.
- **Per-instance memo** with in-flight de-duplication: concurrent requests share one query.
- **Write-free balance reads:** the credit balance function only locks or writes when a plan must be settled.
- **Catalogue cache:** the 226-meal catalogue is cached in memory.
- Region `lhr1`, Vercel Analytics and Speed Insights enabled.

At very high traffic, a paid Supabase tier and Vercel plan are required.

## Project structure

```
src/
  app/                 Next.js routes
    api/               Route handlers (auth, payments, chef, public, community, ...)
    today/ meals/ chef/ plan/ progress/ community/ wallet/ profile/ admin/
    open-source/       PiOS page
    terms/ privacy/ r/[id]/   Legal pages and public shared recipe
  components/          UI (Shell, Landing, MealCard, CameraCapture, ...)
  server/              Server-only logic (auth, payments, credits, AI, community, ...)
    ai/                Provider, prompts, schemas, safety, limits
  lib/                 Client/shared helpers (api client, nutrition, planner, streak, dates)
  data/                Seed meals and challenges (Arabic and English)
  config/pricing.ts    Prices, credits, AI limits
supabase/migrations/   Database schema and functions
tests/                 Logic tests and SQL tests (PGlite)
scripts/               Seed script (npm run seed)
e2e/ loadtest/         Playwright smoke tests and k6 load test
docs/brand/            Logo files
docs/demo-script.md    Shot list and narration for the demo video
```

## Getting started

**Requirements:** Node.js 22+, a Supabase project, a Pi Developer app, and optionally an AI provider key. Use a **separate Testnet app and database for local work and staging**; production is Mainnet.

```bash
git clone https://github.com/mohamedgamal2248/Healthy.git
cd Healthy
npm install
cp .env.example .env.local        # fill in the values (see Configuration)
```

1. **Database:** run the files in `supabase/migrations/` in order (SQL editor or Supabase CLI).
2. **Seed data:** `npm run seed` (meals and challenges).
3. **Run:** `npm run dev`.
4. **Pi sign-in** works only inside Pi Browser or the Pi Sandbox. For localhost, create a Testnet app in Pi Developers, set `NEXT_PUBLIC_PI_NETWORK=testnet` and `NEXT_PUBLIC_PI_SANDBOX=true`, and point that app's development URL at your local server. For UI-only work, `ALLOW_DEV_LOGIN=true` enables a dev login that is **always disabled in production builds**.
5. **Pi Developer Portal (production):** create a Mainnet app, set the app URL, verify domain ownership (`validation-key.txt` is served from `public/`), generate its API key and add it as `PI_API_KEY`. Use that app's PiNet URL as `NEXT_PUBLIC_PINET_URL`.

## Configuration

Server secrets are never exposed to the browser. See [`.env.example`](./.env.example) for the complete list.

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_PI_NETWORK` | `mainnet` (default; anything other than an explicit `testnet` means mainnet). `testnet` disables payments unless `ALLOW_TESTNET_PAYMENTS=true` on a staging copy |
| `ALLOW_TESTNET_PAYMENTS` | `true` only on a Testnet staging copy |
| `PI_KYC_MODE` | `off` (default): no KYC gate, because Pi's API exposes no KYC flag. `strict` requires one if Pi adds it |
| `PI_PRICE_FALLBACK_USD` | USD per Pi used only if the live rate feed is unreachable (default 0.05) |
| `ALLOW_DEV_LOGIN` | Local UI work only; ignored in production builds |
| `NEXT_PUBLIC_PI_SANDBOX` | `true` for Sandbox on localhost |
| `PI_API_KEY` | Pi Platform API key (server only) |
| `NEXT_PUBLIC_PINET_URL` | Public PiNet URL used for shared links |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Database (server only) |
| `SESSION_SECRET` | 32+ random characters used to sign sessions |
| `ADMIN_USERNAMES` | Comma-separated Pi usernames allowed into `/admin` |
| `AI_PROVIDER`, `AI_MODEL`, `AI_API_KEY`, `AI_BASE_URL`, `AI_REASONING_EFFORT` | AI provider settings |
| `AI_WEB_SEARCH` | `on` lets recipe requests search the web for unfamiliar dishes; off by default because it roughly doubles the wait |
| `PRICING_MODE`, `PRICE_*` | Live or fixed pricing (see `src/config/pricing.ts`) |
| `AI_LIMIT_FAILED_PER_HOUR`, `AI_GLOBAL_DAILY_CAP` | AI abuse guards: failed / refunded attempts per user per hour (default 15) and a global emergency brake (default 20,000/day). Paid requests have no per-hour or per-day quota |
| `NEXT_PUBLIC_PI_CLIENT_ID` | Optional override of the public Pi Sign-In client id |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Web Push (daily reminders) |
| `CRON_SECRET` | Authenticates the Vercel Cron jobs |
| `SCHEDULER_SECRET` | Authenticates the hourly database scheduler |

## Testing, monitoring and CI

```bash
npm run typecheck   # TypeScript
npm test            # logic tests + SQL tests (credit ledger on PGlite)
npm run build       # production build
```


- **Unit and SQL tests** (`npm test`, PGlite) cover logic, credits, reminders, streak freeze, diary rules and the security contract of public routes.
- **E2E smoke tests** (`npm run e2e`, Playwright): read-only checks of the live site (pages, manifest, public API, anonymous 401s, security headers) on a phone and a desktop viewport. A daily workflow runs them.
- **Uptime**: `.github/workflows/uptime.yml` probes `/api/health` every 30 minutes; a failed run emails the repository owner.
- **Load**: `loadtest/k6-public.js` ([k6](https://k6.io)) exercises the public, CDN-cached endpoints (`smoke`, `load`, `spike` profiles). Run it only against a copy you own.
- **Supply chain**: Dependabot, CodeQL and [`SECURITY.md`](./SECURITY.md).
- Fonts are self-hosted at build time (`next/font`), so no third-party font requests.

The suite covers streaks and timezones, planner and nutrition math (daily target, portion limits, protein range), payment verification (wrong amount, payer, memo, direction, cancelled, quote age), the credit ledger (spend order, refunds, idempotency, referral rules, team and leaderboard SQL), AI safety filters, photo validation and the public-API contract (no auth, no per-user fields). GitHub Actions runs typecheck, tests and build on every push and pull request.

## Deployment

Deployed on **Vercel** (region `lhr1`) with the Supabase project connected through environment variables. [`vercel.json`](./vercel.json) registers a daily cron (`/api/cron/maintenance`) that reconciles stuck payments, refunds AI requests left pending, cancels dead quotes and prunes caches. Production runs on **Pi Mainnet** (`NEXT_PUBLIC_PI_NETWORK` unset or `mainnet`) with the app's PiNet URL `https://healthai4171.pinet.com`. A missing variable can never enable test payments: anything other than an explicit `testnet` means mainnet. To rehearse payments, deploy a second copy with `NEXT_PUBLIC_PI_NETWORK=testnet`, `ALLOW_TESTNET_PAYMENTS=true`, a Testnet Pi app and its own database.

## Open source (PiOS)

Healthy is released under the **Pi Open Source (PiOS) license** (see [`LICENSE`](./LICENSE)), the license Pi Network provides for apps built for the Pi ecosystem. It permits copying, modification and derivative works **solely to develop, use and market applications for the official Pi Network**. The license text is included unchanged apart from the copyright line.

- In-app page: `/open-source` (license, tech stack and Pi integration summary)
- Reference: <https://github.com/pi-apps/PiOS>
- Naming follows the PiOS rules: the app is "Healthy" (not "Pi Healthy")
- Required notice: *Pi, Pi Network and the Pi logo are trademarks of the Pi Community Company.*

To list the project in the official PiOS App List, open a pull request on `pi-apps/PiOS` adding a row to `list.md` with the title, description, category, framework and Pi Brainstorm link.

## Roadmap and known limitations

- The session token is stored in `localStorage` (common for Pi Browser apps); it is protected by a strict CSP, but a script-injection bug would expose it.
- The CSP requires `unsafe-inline` for Next.js hydration.
- Photo analysis and recipe generation are **estimates**, not medical advice.
- Under-18 or pregnant users get a normal-portion instruction in food requests; the reason is not sent, but the instruction itself is.
- The legal pages are templates and have not been reviewed by a lawyer.
- Planned: more meals and challenges, a dedicated production Supabase project with backups, and a load test before wide launch.

---

*Healthy provides general nutrition and lifestyle information. It is not a medical service and does not replace a doctor.*
