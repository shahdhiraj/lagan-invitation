# Environment setup

The template is `.env.example` (placeholders only). `.env*` files other than the template are ignored by git.

| Variable | Read by | Public? | Required in production | Purpose |
|---|---|---|---|---|
| `SITE_URL` | server, runtime | no (appears in page tags) | **yes** | Canonical origin, `https://…`, no trailing slash. Unset = every page noindex, robots.txt disallows all, HSTS off |
| `LAGAN_NOINDEX` | server | no | staging only | `1` forces noindex even with `SITE_URL` |
| `PORT` | server | no | host-dependent | Default 8787 |
| `LAGAN_DB` | server | no | recommended | SQLite path; default `server/data/lagan.db`. Persistent disk, backed up |
| `LAGAN_ADMIN_CODE` | server | **secret** | to allow admin sign-up | Empty in production = admin sign-up off. Long random value; share privately |
| `LAGAN_DEMO` | server | no | optional | `1` keeps the demo accounts in production |
| `TRUST_PROXY` | server | no | behind a proxy/CDN | `1` = client IP from `X-Forwarded-For` and the public host from `X-Forwarded-Host` (only if your proxy sets them). Without it, a proxy that rewrites `Host` makes every sign-in/sign-up/enquiry fail with 403 `bad_origin` (the origin check compares the browser's Origin with `Host`). |
| `VITE_GA_MEASUREMENT_ID` | build | yes (in bundle) | optional | GA4 ID; empty = no analytics, no banner |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | build (and server reads the URL for CSP) | yes (anon key) | optional | Supabase instead of the bundled seed |

`VITE_*` values are compiled into public JavaScript: never put a secret there. The server does not read `.env` files by itself: set variables in the host's environment, or start with `node --env-file=.env.local scripts/start-prod.mjs`.

Development: `npm install`, then `npm run dev:all` (site on :5173, API on :8787, Vite proxies `/api`). Without the API the site still runs on device-only demo accounts.

Staging: same build and variables as production with its own `LAGAN_DB`, a different `LAGAN_ADMIN_CODE`, and `LAGAN_NOINDEX=1` (or no `SITE_URL`). Do not copy the production database to staging without removing personal data.
