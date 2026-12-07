/**
 * Switches for whole features. Read by the app and by the server's page metadata (server/seo.mjs).
 * With both off, the site is about invitation cards only.
 *
 * MARKETPLACE_ENABLED covers the vendor side: search, vendor pages, for-vendors, vendor accounts and dashboard,
 * enquiries, quotations and their admin tabs. While off, the home address opens /invitations and the wording in
 * src/i18n/invitationOnly.ts applies. (index.html and public/site.webmanifest carry the title as plain text.)
 *
 * PLANNER_ENABLED covers the wedding planner: /wedding-planner, /my-wedding, /venues, /price-guide, /wedding-packages,
 * /destination-weddings, the checklist and the planner blocks elsewhere. It needs MARKETPLACE_ENABLED.
 *
 * Guest RSVP links (/rsvp/<token>) and quotation checks (/quotation/verify/<token>) work either way.
 */
export const MARKETPLACE_ENABLED: boolean = false;
export const PLANNER_ENABLED: boolean = false;
