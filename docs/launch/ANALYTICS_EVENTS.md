# Analytics events (Google Analytics 4)

Off unless `VITE_GA_MEASUREMENT_ID` is set at build time. With it set, nothing loads until the visitor accepts analytics in the consent banner (code: `src/lib/analytics.ts`, banner: `src/components/ConsentBanner.tsx`). Consent Mode starts with everything denied; only `analytics_storage` is ever granted.

| Event | When | Parameters | Where |
|---|---|---|---|
| `page_view` | each route change (300 ms after, so the page title is set) | `page_path` (path only), `page_location` (origin + path), `page_title` | ConsentBanner |
| `search` | the search filters change | `category`, `city` (slugs; never the typed text) | SearchPage |
| `generate_lead` | an enquiry is accepted by the server | `form: "vendor_enquiry"` | EnquiryForm |
| `sign_up` | an account is created | `method`: client / vendor / admin | SignUpPage |
| `login` | sign-in succeeds | `method`: password / demo | SignInPage |

Never sent: names, email addresses, phone numbers, message text, search text, query strings, URL fragments (they can hold a replies key or invitation details).

**Verify after setting the ID:** build, open the site, accept analytics, then GA4 → Admin → DebugView (or Realtime) should show `page_view`; send a test enquiry to a test vendor and look for `generate_lead`. Rejecting must produce no requests to googletagmanager.com (browser network panel).
