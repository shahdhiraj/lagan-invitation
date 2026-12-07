# Manual actions (outside the code, or needing a business decision)

Ordered by when they are needed. None of these can be completed from the repository.

## Before launch (blocking)
1. **Domain and HTTPS.** Choose the production domain and www/apex preference; point DNS; get a TLS certificate; redirect HTTP→HTTPS and the other host → canonical at the proxy.
2. **`SITE_URL`.** Set it to the canonical `https://` origin on the live host. Until then every page is noindex (by design).
3. **Legal text.** Replace every highlighted `[…]` item on `/en/privacy-policy` and `/en/terms-and-conditions` (source: `src/content/legal.ts`): operator's legal name, privacy contact email, postal address, enquiry retention period, governing law and courts, minimum age, hosting provider, liability wording, statutory privacy rights. Then have a lawyer review both pages. Translations into Nepali and Hindi are pending (the pages say so).
4. **Admin access.** Set a long random `LAGAN_ADMIN_CODE`, create the real admin account(s), then consider unsetting the code. Decide whether the demo accounts stay public (`LAGAN_DEMO=1`): anyone can sign in to them.
5. **Version control and backups.** `git init` and commit; set up the daily SQLite backup and a restore test (DEPLOYMENT_GUIDE.md).

## Business decisions recorded
6. **Sample catalogue.** On 2 Dec 2026 the owner chose to keep the 41 fictional seed vendors (with ratings and reviews) in production. The footer says they are fictional. Recommended before marketing the site: hide them or remove their ratings/reviews, because visitors and search engines may take them as real businesses.

13. **Real-looking contact in the sample invitation.** `src/data/weddingData.ts` (the default sample wedding that powers the template previews and the demo links) names a contact, "श्री ललन साह", with the mobile number `8507518212`, which is a valid Indian mobile format. Confirm whether it belongs to a real person who agreed to be published. If not, replace it with an obviously fictional name and number, and update the three tests that assert it (`weddingData.test.ts`, `royalPeacock.test.ts`). It is not changed here because it is a content decision.
14. **Trust badges on seed vendors.** The fictional seed vendors show "Verified" and reply-time badges and ratings. Visitors cannot tell these are invented except through the footer note. Decide whether to remove the badges from seed vendors (recommended) or keep them (the choice of 2 Dec 2026 covers the vendors, ratings and reviews; badges were not discussed). Enquiries to seed vendors are now saved but marked "not delivered", so nobody is told a message reached a business that does not exist.

## Shortly after launch
7. **Google Analytics.** Create the GA4 property, set `VITE_GA_MEASUREMENT_ID`, rebuild, and verify in DebugView (ANALYTICS_EVENTS.md).
8. **Search engines.** Verify the domain in Google Search Console and Bing Webmaster Tools (DNS TXT record is easiest — no verification file or meta tag is needed in the code), submit `https://SITE/sitemap.xml`, watch coverage and crawl errors.
9. **Map tiles.** The search map uses the public OpenStreetMap tile server, whose usage policy does not allow heavy production use. Choose a tile provider (MapTiler, Stadia, self-hosted) and update the tile URL in `src/components/MapView.tsx` and the CSP `img-src`/`connect-src` in `server/index.mjs`.
10. **Email provider** for password reset and email verification (not built). Until then a user who forgets a password cannot recover the account.
11. **Monitoring.** Uptime checks and log shipping (DEPLOYMENT_GUIDE.md); if transactional email is added, publish SPF, DKIM and DMARC records for the sending domain.
12. **Device testing.** Real iPhone (Safari), Android (Chrome), Firefox; a screen reader pass (NVDA or VoiceOver) on search, vendor page, enquiry, sign-up and dashboards.
