import { Link } from "react-router-dom";
import { fmt, getDict } from "@/i18n";
import { formatPriceRange, num, pick, rating } from "@/lib/format";
import type { Category, City, Locale, VendorCard as VC } from "@/lib/types";
import { VendorArt } from "./VendorArt";

export function VendorCard({
  v,
  lang,
  categories,
  cities,
  featuredLabel = false,
  headingLevel = "h3",
}: {
  v: VC;
  lang: Locale;
  categories: Category[];
  cities: City[];
  featuredLabel?: boolean;
  headingLevel?: "h2" | "h3";
}) {
  const d = getDict(lang);
  const cat = categories.find((c) => c.slug === v.category_slugs[0]);
  const city = cities.find((c) => c.slug === v.city_slug);
  const name = pick(v, "business_name", lang);
  const otherLang: Locale = lang === "en" ? "ne" : "en";
  const otherName = pick(v, "business_name", otherLang);
  const H = headingLevel;
  return (
    <article className="lg-lift group relative flex flex-col overflow-hidden rounded-[var(--r-xl)] bg-blush">
      <div className="relative aspect-[400/260] overflow-hidden">
        <VendorArt seed={v.slug} icon={cat?.icon ?? "knot"} className="h-full w-full" />
        {featuredLabel && (
          <span className="lg-tag lg-tag--ink absolute left-3 top-3">
            {d.search.featured} · {d.search.featuredNote}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-5">
        <div className="flex items-start justify-between gap-2">
          <H className="lg-card-title">
            <Link to={`/${lang}/v/${v.slug}`} className="after:absolute after:inset-0 after:rounded-[var(--r-xl)] focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-offset-3 focus-visible:after:outline-accent focus:outline-none">
              {name}
            </Link>
          </H>
          {v.verification_status === "verified" && <VerifiedBadge label={d.vendor.verified} />}
        </div>
        <p className="text-sm text-muted" lang={otherLang}>{otherName}</p>
        <p className="text-sm text-muted">
          {cat ? pick(cat, "name", lang) : ""} · {city ? pick(city, "name", lang) : ""}
          {v.distance_km !== undefined && ` · ${num(v.distance_km, lang)} km`}
        </p>
        <p className="mt-1 flex items-center gap-1 text-sm">
          <Star /> <span className="font-semibold">{rating(v.rating_avg, lang)}</span>
          <span className="text-muted">({fmt(d.vendor.reviews, { count: v.rating_count }, lang)})</span>
        </p>
        <p className="mt-auto pt-3 font-semibold text-accent">{formatPriceRange(v.price_from, v.price_to, v.price_type, lang)}</p>
      </div>
    </article>
  );
}

export function VerifiedBadge({ label }: { label: string }) {
  return (
    <span className="lg-tag lg-tag--ok shrink-0 gap-1">
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
        <path d="M2 6.5 5 9l5-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {label}
    </span>
  );
}

export function Star() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true">
      <path d="M10 1.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L10 14.8l-5.2 2.8 1-5.8L1.5 7.7l5.9-.8z" fill="#a8123a" />
    </svg>
  );
}
