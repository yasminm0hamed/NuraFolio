# NuraFolio — setup & deployment

## 1. Run the frontend

```bash
npm install
cp .env.example .env.local      # then fill in the two Supabase values
npm run dev                     # http://localhost:5173
npm test                        # unit tests for the portfolio engine
npm run build                   # production build -> dist/
```
Without `.env.local` the landing page and public template gallery still work; sign-in and the dashboard show a "connect Supabase" screen (the app never fakes a backend).

## 2. Create the Supabase project

1. Create a project at supabase.com. Copy **Project URL** and **anon key** into `.env.local`.
2. SQL Editor → run, in order: `supabase/migrations/0001_schema.sql`, `0002_security.sql`, `0003_seed.sql`
   (or `supabase db push` with the CLI).
3. Authentication → Providers → Email. Keep **Confirm email ON** for production (the app handles both modes).
   Authentication → URL Configuration → add your site URL and `<site>/reset-password` to Redirect URLs.
4. Storage buckets (`cvs` private, `avatars` + `portfolio-assets` public) and their policies are created by `0002_security.sql`.

## 3. Deploy the Edge Functions (AI, CV import, payments, account deletion)

```bash
npm i -g supabase && supabase login && supabase link --project-ref YOUR-REF
cp supabase/.env.example supabase/.env      # fill in values (never commit)
supabase secrets set --env-file supabase/.env
supabase functions deploy ai-generate parse-cv create-checkout delete-account
supabase functions deploy payment-webhook --no-verify-jwt
```
**Credentials you must provide**
| What | Where | Needed for |
|---|---|---|
| `AI_API_KEY` (+ `AI_PROVIDER`, `AI_MODEL`) | function secrets | AI generation, CV import, section rewrite |
| `ALLOWED_ORIGIN`, `SITE_URL` | function secrets | CORS + payment return URLs |
| Payment gateway keys | function secrets | Premium checkout (see §5) |

If `AI_API_KEY` is missing, AI features return a clear "AI is not configured" message and **do not charge a generation**. "Fill template without AI" works without any AI key.

## 4. How the business rules are enforced (server-side)
* **Monthly limit** — `reserve_usage()` (SQL, per-user advisory lock) is called by the Edge Function *before* the AI call; failures are refunded. Free = 3/month; Premium = 50 (change in the `plans` table; `null` = unlimited).
* **Manual editing is free** — saving/editing writes to `portfolios` directly and never touches usage.
* **Premium templates** — blocked in the Edge Function *and* by an RLS policy on `portfolios` insert.
* **Publishing** — `slug`, `status` and the published snapshot can only be changed through `publish_portfolio()`/`unpublish_portfolio()`; column privileges forbid direct writes. Public pages read only via `get_published_portfolio()`; it hides portfolios whose owner lost access to the template.
* **Drafts vs live** — editing changes the draft only; visitors see the last published snapshot until you "Republish".
* **Subscriptions** — only the signature-verified `payment-webhook` can activate Premium. Expiry is evaluated live from `current_period_end`.
* **AI cannot invent facts** — AI returns wording only; names/companies/dates/links are copied from the user's data; any number the AI adds that is not in the user's data causes that text to be discarded.
* **No code execution** — portfolios are JSON; the renderer maps data onto fixed components and re-sanitises every URL/color/font.

## 5. Payments (not live until you choose a gateway)
`create-checkout` returns "payments not configured" until `PAYMENT_PROVIDER` + keys are set. A **Stripe reference adapter** is included (`_shared/stripe.ts`, `payment-webhook`) but is untested against a live account, and Stripe may not be available for merchants in your country. For Paymob/Fawry/Paddle etc., add an adapter that creates a checkout session and verifies the provider's webhook signature, then call the existing SQL functions (`activate_subscription`, `mark_payment_failed`, `cancel_subscription_by_provider`). Nothing in the UI grants Premium from a "success" page: it polls the server.
Set the real Premium price: `update public.plans set price_cents = 900 where code = 'premium';`

## 6. Known limits / decisions
* **Public URLs are path-based** (`/p/your-name`). Per-user subdomains (`your-name.nurafolio.app`, shown in the design mockups) need wildcard DNS + hosting rewrite — a deployment task, not code.
* **SEO / link previews**: it is a single-page app; titles/descriptions are set in the browser. Search engines that run JS will see them; social-card scrapers will not. Pre-rendering published pages would be the next step.
* **Arabic/RTL**: layout is fully bidirectional; translated strings cover the create flow, navigation and common UI. Other screens fall back to English text until added to `src/i18n/ar.js`.
* **Notification emails** (publish confirmation, quota reminder): preferences are stored; sending needs an email provider.
* **CV import** reads text-based PDFs only (scanned images need OCR).
* **Landing testimonials** are the placeholder quotes from the design — replace before launch.
* `src/lib/portfolioSchema.js` is shared with the server: after editing it run `npm run sync:schema` (a test fails if you forget).
