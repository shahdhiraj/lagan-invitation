/**
 * What crawlers and link previews see. The site is a client-rendered app, so without this every URL would answer
 * 200 with the same bare <title>. Here each path is resolved against the real routes and data (the seed catalogue,
 * approved vendors in the database, designs, templates, invitations) to:
 *   - an HTTP status (unknown paths and unknown slugs are a real 404, not a soft 404),
 *   - a title, description, canonical URL, hreflang alternates, robots directive, Open Graph / Twitter tags and JSON-LD,
 * and the same knowledge builds /robots.txt and /sitemap.xml.
 *
 * SITE_URL (for example https://lagan.example, no trailing slash) is the canonical origin. Until it is set the site is
 * treated as not-for-indexing: robots.txt disallows everything and every page says noindex, so a preview or staging
 * host never gets indexed by accident. LAGAN_NOINDEX=1 forces the same on a host that has SITE_URL.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { categories, cities, vendors as seedVendors } from "../src/data/seed.ts";
import { invitations as seedInvitations } from "../src/data/invitations.ts";
import { TEMPLATES, isTemplateSlug } from "../src/data/templateRegistry.ts";
import { INVITE_DESIGNS } from "../src/lib/types.ts";
import { LEGAL_META } from "../src/content/legal.ts";
import { authText } from "../src/i18n/auth.ts";
import { MARKETPLACE_ENABLED, PLANNER_ENABLED } from "../src/lib/features.ts";
import { INVITE_ONLY } from "../src/i18n/invitationOnly.ts";
import { plannerText } from "../src/i18n/planner.ts";
import { quoteText } from "../src/i18n/quotes.ts";
import { PACKAGES, packageBySlug } from "../src/planner/data.ts";
import { label } from "../src/planner/labels.ts";
import { DESTINATIONS, placeBySlug } from "../src/planner/places.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(here, "..", "src");
const LANGS = ["en", "ne", "hi"];
const OG_LOCALE = { en: "en_US", ne: "ne_NP", hi: "hi_IN" };
const DICT = Object.fromEntries(LANGS.map((l) => [l, JSON.parse(readFileSync(path.join(SRC, "i18n", `${l}.json`), "utf8"))]));
if (!MARKETPLACE_ENABLED) for (const l of LANGS) DICT[l].brand.tagline = INVITE_ONLY[l].tagline;
const LUXE = readdirSync(path.join(SRC, "data", "luxe"))
  .filter((f) => f.endsWith(".json"))
  .map((f) => JSON.parse(readFileSync(path.join(SRC, "data", "luxe", f), "utf8")));

export const SITE_URL = (process.env.SITE_URL || "").replace(/\/+$/, "");
export const INDEXABLE = Boolean(SITE_URL) && process.env.LAGAN_NOINDEX !== "1";
// Supabase mode keeps invitations in the cloud, so the server cannot know every /i/<slug>; it then answers 200 for any slug
const REMOTE_INVITES = Boolean(process.env.VITE_SUPABASE_URL);
const OG_IMAGE = "/og/lagan-1200x630.png";

const NUMBER_WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"];
const countWord = (n) => NUMBER_WORDS[n] ?? String(n);
const NE_DIGITS = "०१२३४५६७८९";
const deva = (lang) => lang === "ne" || lang === "hi";
const digits = (s, lang) => (deva(lang) ? String(s).replace(/[0-9]/g, (d) => NE_DIGITS[+d]) : String(s));
const fmt = (t, vars, lang) => t.replace(/\{(\w+)\}/g, (_, k) => (vars[k] === undefined ? `{${k}}` : typeof vars[k] === "number" ? digits(vars[k], lang) : String(vars[k])));
const pick = (o, base, lang) => o[`${base}_${lang}`] ?? (lang === "hi" ? o[`${base}_ne`] : undefined) ?? o[`${base}_en`] ?? "";
const clip = (s, n = 160) => {
  const t = String(s ?? "").replace(/\s+/g, " ").trim();
  return t.length <= n ? t : `${t.slice(0, n - 1).replace(/\s+\S*$/, "")}…`;
};
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** the canonical origin: SITE_URL, else this request's own origin (local and preview hosts, which are noindex anyway) */
export function originOf(req) {
  if (SITE_URL) return SITE_URL;
  const proto = req.headers["x-forwarded-proto"] === "https" || req.socket?.encrypted ? "https" : "http";
  return `${proto}://${req.headers["x-forwarded-host"] ?? req.headers.host ?? "localhost"}`;
}

/* ---------- route resolution ---------- */

const catBySlug = new Map(categories.map((c) => [c.slug, c]));
const cityBySlug = new Map(cities.map((c) => [c.slug, c]));
const seedBySlug = new Map(seedVendors.map((v) => [v.slug, v]));
const inviteSlugs = new Set(seedInvitations.map((i) => i.slug));
const luxeBySlug = new Map(LUXE.map((l) => [l.slug, l]));
const SIGNUP_ROLES = new Set(["client", "vendor", "admin"]);
const PLANNER_SECTIONS = new Set(["wedding-planner", "my-wedding", "venues", "price-guide", "wedding-packages", "destination-weddings"]);
const NOT_FOUND = { en: "Page not found", ne: "पृष्ठ भेटिएन", hi: "पृष्ठ नहीं मिला" };

/* the database side: approved vendors only (what the public API lists), set by the server */
let db = { vendorBySlug: () => null, approved: () => [] };
/** @param {{ vendorBySlug: (slug: string) => object | null, approved: () => { slug: string, category_slugs: string[], city_slug: string, updated_at?: string }[] }} access */
export function setDbAccess(access) {
  db = access;
}

/**
 * @param {string} pathname  a path that starts with /<lang>, without a trailing slash
 * @param {string} search  the query string ("" when none): a filtered search page is not indexed
 */
export function resolve(pathname, search) {
  const dbVendor = (slug) => db.vendorBySlug(slug);
  const parts = pathname.split("/").filter(Boolean);
  const lang = parts[0];
  const d = DICT[lang];
  const brand = d.brand.name;
  const rest = parts.slice(1);
  const page = (title, extra = {}) => ({ status: 200, lang, title, index: true, alternates: true, canonicalPath: pathname.replace(/\/+$/, "") || `/${lang}`, ...extra });
  const priv = (title) => page(title, { index: false, alternates: false });
  const notFound = () => ({ status: 404, lang, title: `${NOT_FOUND[lang]} · ${brand}`, index: false });

  if (rest.length === 0) {
    if (MARKETPLACE_ENABLED) return page(`${brand} — ${d.brand.tagline}`, { description: d.home.subtitle, home: true });
    // the home address opens the invitations page, so it names that page as the canonical one
    return page(`${brand} — ${d.brand.tagline}`, { description: fmt(d.invitations.subtitle, { count: INVITE_DESIGNS.length }, lang), canonicalPath: `/${lang}/invitations` });
  }
  const [a, b, c] = rest;
  if (!MARKETPLACE_ENABLED && (a === "search" || a === "for-vendors" || a === "v" || (rest.length === 2 && catBySlug.has(a)))) return notFound();
  // venues/<city> stays: it is the marketplace's category-and-city landing page, not the planner's
  if (!PLANNER_ENABLED && PLANNER_SECTIONS.has(a) && !(a === "venues" && b && b !== "compare")) return notFound();
  if (rest.length === 1) {
    // each page its own description, from the page's own words (search: the real categories and cities it filters by)
    if (a === "search") return page(`${d.search.title} · ${brand}`, { description: clip(`${d.search.title}: ${categories.map((c) => pick(c, "plural", lang) || pick(c, "name", lang)).join(", ")} · ${cities.map((c) => pick(c, "name", lang)).join(", ")}`), index: !search, canonicalPath: `/${lang}/search` });
    if (a === "for-vendors") return page(`${d.nav.forVendors} · ${brand}`, { description: `${authText(lang).sideVendorTitle}${deva(lang) ? "।" : "."} ${authText(lang).sideVendorBody}` });
    if (a === "invitations") return page(`${d.invitations.metaTitle} · ${brand}`, { description: fmt(d.invitations.subtitle, { count: INVITE_DESIGNS.length }, lang) });
    if (a === "luxe") {
      const inv = luxeBySlug.get("mandir-sample");
      return inv ? luxePage(inv, lang, page) : notFound();
    }
    if (a === "privacy-policy" || a === "terms-and-conditions") {
      const m = LEGAL_META[a][lang];
      return page(`${m.title} · ${brand}`, { description: m.description });
    }
    if (a === "sign-in") return priv(`${brand}`);
    if (a === "sign-up") return priv(`${brand}`);
    if (a === "dashboard") return priv(`${brand}`);
    // the wedding planner's public pages; a filtered venue list is not indexed
    const t = plannerText(lang);
    if (a === "wedding-planner") return page(`${d.nav.planner} · ${brand}`, { description: clip(t.heroBody) });
    if (a === "price-guide") return page(`${d.nav.prices} · ${brand}`, { description: clip(t.pricesBody) });
    if (a === "venues") return page(`${t.venuesTitle} · ${brand}`, { description: clip(t.cardVenuesBody), index: !search, canonicalPath: `/${lang}/venues` });
    if (a === "wedding-packages") return page(`${t.packagesTitle} · ${brand}`, { description: clip(t.packagesNote) });
    if (a === "destination-weddings") return page(`${t.destTitle} · ${brand}`, { description: clip(t.destBody) });
    if (a === "my-wedding") return priv(`${d.nav.myWedding} · ${brand}`);
    return notFound();
  }
  if (rest.length === 2) {
    const t = plannerText(lang);
    if (a === "wedding-planner") {
      if (b === "start") return page(`${t.wizardTitle} · ${brand}`, { description: clip(t.heroBody) });
      if (b === "results") return priv(`${t.resultsTitle} · ${brand}`); // built from the visitor's own answers
      if (b === "ai") return priv(`${t.aiTitle} · ${brand}`);
      return notFound();
    }
    if (a === "my-wedding") return priv(`${d.nav.myWedding} · ${brand}`);
    if (a === "rsvp") return priv(`${t.rsvpTitle} · ${brand}`);
    if (a === "venues" && b === "compare") return priv(`${t.compareTitle} · ${brand}`);
    if (a === "wedding-packages") {
      if (!packageBySlug(b)) return notFound();
      return page(`${label("package", b, lang)} · ${brand}`, { description: clip(`${label("package", b, lang)}. ${t.packagesNote}`), breadcrumb: [[t.packagesTitle, `/${lang}/wedding-packages`], [label("package", b, lang), pathname]] });
    }
    if (a === "destination-weddings") {
      const place = placeBySlug(b);
      if (!place) return notFound();
      const name = lang === "en" ? place.en : place.ne;
      // a place with nothing listed is a thin page: reachable, not indexed
      return page(`${t.destTitle}: ${name} · ${brand}`, { description: clip(`${name}. ${t.destBody}`), index: venuesIn(b) > 0, breadcrumb: [[t.destTitle, `/${lang}/destination-weddings`], [name, pathname]] });
    }
    if (a === "v") {
      const v = seedBySlug.get(b) ?? dbVendor(b);
      if (!v) return notFound();
      const name = pick(v, "business_name", lang);
      const cat = catBySlug.get(v.category_slugs?.[0]);
      const city = cityBySlug.get(v.city_slug);
      return page(`${name} · ${brand}`, {
        description: clip(pick(v, "description", lang)) || clip(`${name}${cat ? ` · ${pick(cat, "name", lang)}` : ""}${city ? ` · ${pick(city, "name", lang)}` : ""}`),
        ogType: "profile",
        breadcrumb: [
          [d.nav.search, `/${lang}/search`],
          ...(cat && city ? [[fmt(d.landing.title, { category: pick(cat, "plural", lang), city: pick(city, "name", lang) }, lang), `/${lang}/${cat.slug}/${city.slug}`]] : []),
          [name, pathname],
        ],
      });
    }
    if (a === "designs") {
      if (!INVITE_DESIGNS.includes(b)) return notFound();
      const des = d.invitations.designs[b];
      return page(`${fmt(d.invitations.previewing, { name: des.name }, lang)} · ${brand}`, { description: clip(des.blurb) });
    }
    if (a === "i") {
      if (!REMOTE_INVITES && !inviteSlugs.has(b)) return notFound();
      return priv(`${d.invitations.metaTitle} · ${brand}`); // a couple's own invitation: shareable, never indexed
    }
    if (a === "luxe") {
      const inv = luxeBySlug.get(b);
      return inv ? luxePage(inv, lang, page) : notFound();
    }
    if (a === "sign-up") return SIGNUP_ROLES.has(b) ? priv(brand) : notFound();
    if (a === "dashboard") return SIGNUP_ROLES.has(b) ? priv(brand) : notFound();
    if (a === "auth" && b === "callback") return priv(brand);
    if (a === "invitations" && b === "templates") return page(`Stationery templates · ${brand}`, { description: `${countWord(TEMPLATES.length)} royal, animated wedding invitation experiences sharing one set of wedding details.` });
    const cat = catBySlug.get(a);
    const city = cityBySlug.get(b) ?? listedPlace(a, b);
    if (cat && city) {
      const title = fmt(d.landing.title, { category: pick(cat, "plural", lang), city: pick(city, "name", lang) }, lang);
      return page(`${title} · ${brand}`, {
        description: clip(fmt(d.landing.intro, { count: countIn(cat.slug, city.slug), category: pick(cat, "plural", lang), city: pick(city, "name", lang) }, lang)),
        breadcrumb: [[d.nav.search, `/${lang}/search`], [title, pathname]],
      });
    }
    return notFound();
  }
  // the check printed on a quotation: reachable by its link only
  if (rest.length === 3 && a === "quotation" && b === "verify") return priv(`${quoteText(lang).verifyTitle} · ${brand}`);
  if (rest.length === 3 && a === "invitations") {
    if (b === "templates") {
      if (c === "editor") return priv(`Stationery templates · ${brand}`);
      if (!isTemplateSlug(c)) return notFound();
      const t = TEMPLATES.find((x) => x.slug === c);
      return page(`${t.name} · ${brand}`, { description: clip(`${t.tagline} ${t.experience}`) });
    }
    if (c === "replies") return !REMOTE_INVITES && !inviteSlugs.has(b) ? notFound() : priv(brand); // the host's private page
  }
  return notFound();
}

function luxePage(inv, lang, page) {
  const l = lang === "ne" ? "ne" : "en";
  return page(`${inv.copy.title[l]} · ${inv.couple.partner1.name[l]} & ${inv.couple.partner2.name[l]} · ${DICT[lang].brand.name}`, { description: clip(`${inv.copy.invitationLine[l]}. ${inv.letter_body?.[l] ?? ""}`) });
}

/* the same count the landing page lists: seed vendors plus approved database vendors in that category and city */
function countIn(cat, city) {
  const inIt = (v) => v.city_slug === city && v.category_slugs.includes(cat);
  return seedVendors.filter(inIt).length + db.approved().filter((v) => !seedBySlug.has(v.slug) && inIt(v)).length;
}

/* a place outside the original city list has a landing page only while something is listed there */
function listedPlace(cat, slug) {
  const place = placeBySlug(slug);
  return place && countIn(cat, slug) > 0 ? { slug, name_en: place.en, name_ne: place.ne } : undefined;
}

/* venues based in, or (sample listings) serving, a destination */
function venuesIn(city) {
  const venue = (v) => v.category_slugs.includes("venues") && (v.city_slug === city || v.service_area_city_slugs?.includes(city));
  return seedVendors.filter(venue).length + db.approved().filter((v) => !seedBySlug.has(v.slug) && venue(v)).length;
}

/* ---------- the <head> ---------- */

/** the tags that replace the template's bare <title> */
export function headFor(meta, origin) {
  const index = INDEXABLE && meta.index && meta.status === 200;
  const canon = meta.canonicalPath ? origin + meta.canonicalPath : null;
  const desc = meta.description ? clip(meta.description, 160) : "";
  const image = origin + OG_IMAGE;
  const out = [`<title>${esc(meta.title)}</title>`, `<meta name="robots" content="${index ? "index, follow, max-image-preview:large" : "noindex, nofollow"}" />`];
  if (desc) out.push(`<meta name="description" content="${esc(desc)}" />`);
  if (canon && meta.status === 200) out.push(`<link rel="canonical" href="${esc(canon)}" />`);
  if (meta.alternates && meta.status === 200 && meta.canonicalPath) {
    const tail = meta.canonicalPath.replace(/^\/(en|ne|hi)/, "");
    for (const l of LANGS) out.push(`<link rel="alternate" hreflang="${l}" href="${esc(`${origin}/${l}${tail}`)}" />`);
    out.push(`<link rel="alternate" hreflang="x-default" href="${esc(`${origin}/en${tail}`)}" />`);
  }
  if (meta.status === 200) {
    out.push(
      `<meta property="og:site_name" content="Lagan" />`,
      `<meta property="og:type" content="${meta.ogType ?? "website"}" />`,
      `<meta property="og:title" content="${esc(meta.title)}" />`,
      ...(desc ? [`<meta property="og:description" content="${esc(desc)}" />`] : []),
      ...(canon ? [`<meta property="og:url" content="${esc(canon)}" />`] : []),
      `<meta property="og:image" content="${esc(image)}" />`,
      `<meta property="og:image:width" content="1200" />`,
      `<meta property="og:image:height" content="630" />`,
      `<meta property="og:image:alt" content="Lagan — ${esc(DICT[meta.lang].brand.tagline)}" />`,
      `<meta property="og:locale" content="${OG_LOCALE[meta.lang]}" />`,
      ...LANGS.filter((l) => l !== meta.lang).map((l) => `<meta property="og:locale:alternate" content="${OG_LOCALE[l]}" />`),
      `<meta name="twitter:card" content="summary_large_image" />`,
      `<meta name="twitter:title" content="${esc(meta.title)}" />`,
      ...(desc ? [`<meta name="twitter:description" content="${esc(desc)}" />`] : []),
      `<meta name="twitter:image" content="${esc(image)}" />`,
    );
  }
  const ld = [];
  if (meta.home) {
    ld.push(
      { "@context": "https://schema.org", "@type": "Organization", name: "Lagan", url: `${origin}/`, logo: `${origin}/icons/icon-512.png` },
      { "@context": "https://schema.org", "@type": "WebSite", name: "Lagan", url: `${origin}/${meta.lang}`, inLanguage: meta.lang, potentialAction: { "@type": "SearchAction", target: `${origin}/${meta.lang}/search?q={search_term_string}`, "query-input": "required name=search_term_string" } },
    );
  }
  if (meta.breadcrumb) {
    ld.push({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: meta.breadcrumb.map(([name, p], i) => ({ "@type": "ListItem", position: i + 1, name, item: origin + p })) });
  }
  // JSON in a script tag: "<" is escaped so no value can close the tag
  for (const x of ld) out.push(`<script type="application/ld+json">${JSON.stringify(x).replace(/</g, "\\u003c")}</script>`);
  return out.join("\n    ");
}

/* ---------- robots.txt and sitemap.xml ---------- */

export function robotsTxt(origin) {
  if (!INDEXABLE) return "# This host is not for indexing (SITE_URL is not set, or LAGAN_NOINDEX=1).\nUser-agent: *\nDisallow: /\n";
  return [
    "User-agent: *",
    "Allow: /",
    // private app areas: no value in crawling them (they are protected by sign-in, not by this file)
    ...LANGS.flatMap((l) => [`Disallow: /${l}/dashboard`, `Disallow: /${l}/sign-in`, `Disallow: /${l}/sign-up`, `Disallow: /${l}/auth/`, `Disallow: /${l}/invitations/templates/editor`, `Disallow: /${l}/i/`, `Disallow: /${l}/my-wedding`, `Disallow: /${l}/rsvp/`]),
    "Disallow: /api/",
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    "",
  ].join("\n");
}

/** every indexable page in every language, with hreflang alternates (approved database vendors included, with their last change) */
export function sitemapXml(origin) {
  const dbVendors = db.approved();
  const paths = [...(MARKETPLACE_ENABLED ? ["", "/search", "/for-vendors"] : []), "/invitations", "/invitations/templates", "/luxe", "/privacy-policy", "/terms-and-conditions"];
  if (PLANNER_ENABLED) {
    paths.push("/wedding-planner", "/wedding-planner/start", "/price-guide", "/venues", "/wedding-packages", "/destination-weddings");
    for (const p of PACKAGES) paths.push(`/wedding-packages/${p.slug}`);
    for (const city of DESTINATIONS) if (venuesIn(city) > 0) paths.push(`/destination-weddings/${city}`);
  }
  for (const t of TEMPLATES) paths.push(`/invitations/templates/${t.slug}`);
  for (const ds of INVITE_DESIGNS) paths.push(`/designs/${ds}`);
  for (const l of LUXE) if (l.slug !== "mandir-sample") paths.push(`/luxe/${l.slug}`);
  const lastmod = new Map();
  if (MARKETPLACE_ENABLED) {
    for (const c of categories) for (const ci of cities) paths.push(`/${c.slug}/${ci.slug}`);
    for (const v of seedVendors) paths.push(`/v/${v.slug}`);
    for (const v of dbVendors) {
      if (seedBySlug.has(v.slug)) continue;
      paths.push(`/v/${v.slug}`);
      if (v.updated_at) lastmod.set(`/v/${v.slug}`, v.updated_at.slice(0, 10));
    }
  }
  const urls = paths.flatMap((p) =>
    LANGS.map((l) => {
      const alts = LANGS.map((x) => `    <xhtml:link rel="alternate" hreflang="${x}" href="${esc(`${origin}/${x}${p}`)}"/>`).join("\n");
      const lm = lastmod.get(p);
      return `  <url>\n    <loc>${esc(`${origin}/${l}${p}`)}</loc>\n${lm ? `    <lastmod>${lm}</lastmod>\n` : ""}${alts}\n    <xhtml:link rel="alternate" hreflang="x-default" href="${esc(`${origin}/en${p}`)}"/>\n  </url>`;
    }),
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`;
}

export { LANGS, isTemplateSlug };
/** one of the built-in sample businesses (no account owns them) */
export const isSeedVendor = (slug) => seedBySlug.has(slug);

/** /<lang>/venues/<listing> is the same page as /<lang>/v/<listing>: the address to send it to, or null */
export function venueAlias(pathname) {
  const m = /^\/(en|ne|hi)\/venues\/([a-z0-9-]+)$/.exec(pathname);
  if (!m || m[2] === "compare" || cityBySlug.has(m[2]) || placeBySlug(m[2])) return null;
  const v = seedBySlug.get(m[2]) ?? db.vendorBySlug(m[2]);
  return v?.category_slugs?.includes("venues") ? `/${m[1]}/v/${m[2]}` : null;
}
