# Deployment, rollback, monitoring and maintenance

There is no hosting configuration in the repository (no Vercel/Netlify/Docker/CI files), so this describes the architecture the code supports: **one long-running Node 24 process** behind an HTTPS reverse proxy (nginx, Caddy, a PaaS router or a CDN) on a host with a persistent disk. Static-only hosts (Netlify/Vercel static) cannot run it: the API, the SQLite database and the page metadata come from the Node process.

## Before the first deploy
1. Put the code under version control (`git init`, commit) — the project is not a git repository today, so there is no history to roll back to.
2. Complete MANUAL_ACTIONS.md items 1–4 (domain + HTTPS, `SITE_URL`, legal text, admin code).
3. `npm ci` then `npm run verify` (typecheck, lint, tests, build). All must pass.

## Deploy
```sh
npm ci
VITE_GA_MEASUREMENT_ID=G-XXXXXXX npm run build     # omit the variable for no analytics
SITE_URL=https://www.example.com LAGAN_DB=/var/lib/lagan/lagan.db LAGAN_ADMIN_CODE=… TRUST_PROXY=1 PORT=8787 npm start
```
Run `npm start` under a process manager (systemd, pm2, the platform's own) so it restarts on failure. The proxy forwards everything to the port and sets `X-Forwarded-Proto` and `X-Forwarded-For`; redirect HTTP → HTTPS and the non-preferred host (www vs apex) → `SITE_URL` with 301 at the proxy. The app sends HSTS itself once it sees HTTPS.

Database: `server/db.mjs` creates tables and adds new columns at start (additive `ALTER TABLE` only, no destructive migration). This release adds `users.invitation_updated_at`. Take a backup before every deploy.

## Smoke test after deploy (5 minutes)
- `https://SITE/` → 302 to `/en`; `/en` renders; view source shows a page-specific `<title>`, canonical on `SITE_URL`, `og:image`.
- `/robots.txt` allows crawling and names `https://SITE/sitemap.xml`; `/sitemap.xml` loads.
- `/en/this-does-not-exist` → HTTP 404 page.
- `/api/health` → `{"ok":true,…,"demo":false}` (unless demo intended).
- Sign up a test couple, sign out, sign in; send an enquiry to a test vendor; delete the test accounts.
- Response headers on `/en` include `content-security-policy` and `strict-transport-security`; browser console shows no CSP errors.

## Rollback
- Code: redeploy the previous commit/build and restart. Hashed assets of the old build are still referenced by its own `index.html`.
- Database: the schema changes are additive, so an older build runs on the newer database. Restore a backup only for data corruption, accepting the loss of writes since the backup.
- Not reversible by redeploying: emails/analytics already sent, accounts users created or deleted.
- Roll back when: the smoke test fails, 5xx rate rises, sign-in or enquiries fail.

## Monitoring (to set up — nothing is configured yet)
- Uptime: probe `/en` and `/api/health` every 1–5 minutes from an external service; alert after 2 failures. Watch the TLS certificate expiry.
- Errors: the server logs unexpected errors to stderr (`console.error`); ship stderr to a log service. A frontend error tracker can be added later; it must not record form contents, tokens or personal data.
- Backups: copy the SQLite file daily with `sqlite3 lagan.db ".backup 'lagan-YYYYMMDD.db'"` (consistent while running; a plain file copy of a live WAL database may be inconsistent), keep 14–30 days off the host, and test a restore monthly.

## Maintenance schedule
- Daily: uptime alerts, server error log, one test enquiry if traffic is low.
- Weekly: Search Console coverage and crawl errors; vendor applications waiting for review.
- Monthly: `npm audit --omit=dev` and patch updates (`npm outdated`), Lighthouse on home/search/vendor, restore-test a backup, re-read the legal pages for accuracy.
- Quarterly: security review (dependencies, admin accounts, demo setting), accessibility pass with a screen reader, review the CSP if new third parties were added, extend the BS calendar year range (README "Things to know").
