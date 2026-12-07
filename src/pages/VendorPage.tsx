import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { fmt, getDict, hasLocale } from "@/i18n";
import { formatNPR, formatPriceRange, num, pick, priceSuffix, rating } from "@/lib/format";
import { formatAd, formatBs } from "@/lib/bsdate";
import { getVendor, listCategories, listCities, listLaganDates, similarVendors } from "@/lib/repo";
import { useAsyncData } from "@/lib/useAsyncData";
import { useLang } from "@/lib/useLang";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import { AvailabilityCalendar } from "@/components/AvailabilityCalendar";
import { EnquiryForm, type EnquiryPrefill } from "@/components/EnquiryForm";
import { VenueEstimate } from "@/components/planner/VenueEstimate";
import { venueWhy } from "@/components/planner/venueWhy";
import { ShareButton } from "@/components/ShareButton";
import { Star, VendorCard, VerifiedBadge } from "@/components/VendorCard";
import { VendorArt } from "@/components/VendorArt";
import { VenuePlanning } from "@/components/planner/VenuePlanning";
import { PackageTermsView } from "@/components/planner/PackageTermsView";
import { ReportListing } from "@/components/marketplace/ReportListing";
import { PLANNER_ENABLED } from "@/lib/features";
import { NotFoundPage } from "./NotFoundPage";

export function VendorPage() {
  const lang = useLang();
  const { slug } = useParams();
  const valid = lang !== undefined && hasLocale(lang) && Boolean(slug);
  const [prefill, setPrefill] = useState<(EnquiryPrefill & { slug: string }) | null>(null);

  const loaded = useAsyncData(async () => {
    if (!slug) return null;
    const detail = await getVendor(slug);
    if (!detail) return null;
    const [categories, cities, lagan, similar] = await Promise.all([
      listCategories(),
      listCities(),
      listLaganDates(),
      similarVendors(detail.vendor),
    ]);
    return { detail, categories, cities, lagan, similar };
  }, [slug]);

  const d = valid ? getDict(lang) : null;
  const vendor = loaded.status === "ready" ? loaded.data?.detail.vendor : undefined;

  useDocumentMeta({
    title: valid && d && vendor ? `${pick(vendor, "business_name", lang)} · ${d.brand.name}` : undefined,
    description: valid && vendor ? pick(vendor, "description", lang).slice(0, 160) : undefined,
  });

  if (!valid || !d) return <NotFoundPage />;
  if (loaded.status === "loading") return <div className="lg-wrap lg-sec text-muted">…</div>;
  if (loaded.status === "error") return <div className="lg-wrap lg-sec text-err">{loaded.error.message}</div>;
  if (!loaded.data) return <NotFoundPage />;

  const { detail, categories, cities, lagan, similar } = loaded.data;
  const { vendor: v, packages, reviews, availability } = detail;
  const cat = categories.find((c) => c.slug === v.category_slugs[0]);
  const city = cities.find((c) => c.slug === v.city_slug);
  const name = pick(v, "business_name", lang);
  const otherLang = lang === "en" ? "ne" : "en";
  const gallery = Math.min(v.media_count, 6);
  const signInHref = `/${lang}/sign-in?next=${encodeURIComponent(`/${lang}/v/${v.slug}`)}`;

  return (
    <div className="lg-wrap lg-sec--tight">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted">
        <Link to={`/${lang}/search`} className="underline-offset-2 hover:underline">{d.nav.search}</Link>
        {cat && city && (
          <>
            {" / "}
            <Link to={`/${lang}/${cat.slug}/${city.slug}`} className="underline-offset-2 hover:underline">
              {fmt(d.landing.title, { category: pick(cat, "plural", lang), city: pick(city, "name", lang) }, lang)}
            </Link>
          </>
        )}
      </nav>

      {/* Header: name, rating and price render as text before any artwork */}
      <header className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="self-start overflow-hidden rounded-[var(--r-xl)]">
          <VendorArt seed={v.slug} icon={cat?.icon ?? "knot"} className="aspect-[400/240] w-full" title={name} />
        </div>
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {v.tier === "featured" && <span className="lg-tag lg-tag--ink">{d.vendor.featured}</span>}
            {v.verification_status === "verified" && <VerifiedBadge label={d.vendor.verified} />}
            {v.verification_status === "pending" && <span className="lg-tag bg-tentative !text-ink">{d.vendor.pending}</span>}
          </div>
          <h1 className="lg-h1">{name}</h1>
          <p className="-mt-2 text-lg text-muted" lang={otherLang}>{pick(v, "business_name", otherLang)}</p>
          <p className="text-muted">{cat ? pick(cat, "name", lang) : ""} · {pick(v, "address", lang)}</p>
          <p className="flex flex-wrap items-center gap-x-2">
            <Star /> <span className="font-semibold">{rating(v.rating_avg, lang)}</span>
            <a href="#reviews" className="text-muted underline-offset-2 hover:underline">{fmt(d.vendor.reviews, { count: v.rating_count }, lang)}</a>
          </p>
          <p className="text-sm text-muted">{fmt(d.vendor.respondsIn, { hours: v.response_time_hours }, lang)}</p>
          <div className="rounded-[var(--r-lg)] bg-blush p-5">
            <p className="text-sm text-muted">{d.vendor.priceRange}</p>
            <p className="mt-1 font-sans text-[28px] font-semibold leading-none tracking-[-0.035em] text-accent">{formatPriceRange(v.price_from, v.price_to, v.price_type, lang)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href="#enquiry" className="lg-btn lg-btn--accent flex-1">
              {d.vendor.sendEnquiry}
            </a>
            <Link to={signInHref} className="lg-btn lg-btn--ghost">
              <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 17s-6.5-3.9-6.5-8.6A3.6 3.6 0 0 1 10 6.3a3.6 3.6 0 0 1 6.5 2.1C16.5 13.1 10 17 10 17z" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
              {d.vendor.shortlist}
            </Link>
            <ShareButton title={name} label={d.vendor.share} copiedLabel={d.vendor.copied} />
          </div>
          <p className="flex items-start gap-2 text-sm text-muted">
            <svg className="mt-1 shrink-0" width="14" height="14" viewBox="0 0 20 20" aria-hidden="true"><rect x="4" y="9" width="12" height="9" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M7 9V6a3 3 0 0 1 6 0v3" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
            {d.vendor.contactPrivacy}
          </p>
        </div>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-10">
          <section aria-labelledby="about">
            <h2 id="about" className="lg-h3">{d.vendor.about}</h2>
            <p className="mt-2 max-w-[70ch] text-[17px]">{pick(v, "description", lang)}</p>
          </section>

          {PLANNER_ENABLED && v.category_slugs.includes("venues") && <VenuePlanning key={v.slug} vendor={v} lang={lang} />}

          {gallery > 1 && (
            <section aria-labelledby="gallery">
              <h2 id="gallery" className="lg-h3">{d.vendor.gallery}</h2>
              <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {Array.from({ length: gallery }, (_, i) => (
                  <li key={i} className="relative overflow-hidden rounded-[var(--r-lg)]">
                    <VendorArt seed={v.slug} icon={cat?.icon ?? "knot"} variant={i + 1} className="aspect-square w-full" />
                    {i === gallery - 1 && v.media_count > gallery && (
                      <span className="absolute inset-0 flex items-center justify-center bg-ink/55 text-xl font-bold text-white">+{num(v.media_count - gallery, lang)}</span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {packages.length > 0 && (
            <section aria-labelledby="packages">
              <h2 id="packages" className="lg-h3">{d.vendor.packages}</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {packages.map((p) => (
                  <article key={p.id} className="lg-card lg-card--blush flex flex-col">
                    <h3 className="lg-card-title">{pick(p, "name", lang)}</h3>
                    <p className="mt-1 font-sans text-2xl font-semibold tracking-[-0.03em] text-accent">
                      {p.price_type === "from" && (lang === "ne" ? "देखि " : lang === "hi" ? "शुरुआत " : "From ")}
                      {formatNPR(p.price, lang)}
                      {priceSuffix(p.price_type, lang)}
                    </p>
                    {(p.min_guests || p.max_guests) && (
                      <p className="text-sm text-muted">
                        {p.max_guests
                          ? fmt(d.vendor.guestsRange, { min: p.min_guests ?? 1, max: p.max_guests }, lang)
                          : fmt(d.vendor.guestsMin, { min: p.min_guests ?? 1 }, lang)}
                      </p>
                    )}
                    <ul className="mt-2 flex-1 space-y-1 text-[15px]">
                      {(lang === "ne" || lang === "hi" ? p.inclusions_ne : p.inclusions_en).map((x) => (
                        <li key={x} className="flex gap-2"><span aria-hidden="true" className="text-ok">✓</span>{x}</li>
                      ))}
                    </ul>
                    {p.terms && <PackageTermsView terms={p.terms} lang={lang} />}
                    {p.advance_percent !== null && <p className="mt-3 text-sm text-muted">{fmt(d.vendor.advance, { percent: p.advance_percent }, lang)}</p>}
                  </article>
                ))}
              </div>
            </section>
          )}

          <section aria-labelledby="availability">
            <h2 id="availability" className="lg-h3">{d.vendor.availability}</h2>
            <div className="lg-card lg-card--blush mt-4">
              <AvailabilityCalendar
                entries={availability.map((a) => ({ date: a.date, status: a.status }))}
                laganDates={lagan.map((l) => l.date)}
                lang={lang}
                labels={d.calendar}
              />
            </div>
          </section>

          <section aria-labelledby="reviews" id="reviews" className="scroll-mt-20">
            <h2 className="lg-h3" id="reviews-h">{d.vendor.reviewsTitle}</h2>
            <p className="text-sm text-muted">{d.vendor.reviewsNote}</p>
            {reviews.length === 0 ? (
              <p className="mt-3 text-muted">{d.vendor.noReviews}</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {reviews.map((r) => (
                  <li key={r.id} className="lg-card lg-card--blush">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold">{r.couple_name}</p>
                      <p className="text-sm text-muted">{formatBs(r.created_at, lang)} · {formatAd(r.created_at, lang)}</p>
                    </div>
                    <p className="mt-1 flex items-center gap-0.5" aria-label={`${r.rating} / 5`}>
                      {Array.from({ length: r.rating }, (_, i) => <Star key={i} />)}
                    </p>
                    <p className="mt-2" lang={r.body_lang}>{r.body}</p>
                    {r.vendor_reply && (
                      <div className="mt-4 rounded-[var(--r-md)] bg-white p-4 text-[15px]">
                        <p className="text-sm font-medium text-muted">{d.vendor.vendorReply}</p>
                        <p>{r.vendor_reply}</p>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          {PLANNER_ENABLED && v.category_slugs.includes("venues") && (
            <VenueEstimate
              key={v.slug}
              lang={lang}
              vendor={v}
              packages={packages}
              blocked={availability.filter((a) => a.slot === "full_day" && (a.status === "booked" || a.status === "blocked")).map((a) => a.date)}
              onAsk={(next) => {
                setPrefill({ ...next, slug: v.slug });
                document.getElementById("enquiry")?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
            />
          )}
          <section aria-labelledby="details" className="lg-card lg-card--blush">
            <h2 id="details" className="lg-h3">{d.vendor.details}</h2>
            <dl className="mt-3 divide-y divide-line-2 text-[15px]">
              {cat?.attributes.map((a) => {
                const val = v.attributes[a.key];
                if (val === undefined) return null;
                return (
                  <div key={a.key} className="flex justify-between gap-3 py-2">
                    <dt className="text-muted">{pick(a, "label", lang)}</dt>
                    <dd className="font-medium">{typeof val === "boolean" ? (val ? d.vendor.yes : d.vendor.no) : num(val, lang)}</dd>
                  </div>
                );
              })}
              <Row label={d.vendor.serviceAreas} value={v.service_area_city_slugs.map((s) => pick(cities.find((c) => c.slug === s) ?? { name_en: s }, "name", lang)).join(", ")} />
              <Row label={d.vendor.traditions} value={v.faiths_served.map((f) => d.faiths[f]).join(", ")} />
              <Row label={d.vendor.ceremonies} value={v.ceremonies_served.map((c) => d.ceremonies[c as keyof typeof d.ceremonies] ?? c).join(", ")} />
              <Row label={d.vendor.languages} value={v.languages.map((l) => d.languages[l as keyof typeof d.languages] ?? l).join(", ")} />
            </dl>
          </section>

          <section aria-labelledby="location" className="lg-card lg-card--blush">
            <h2 id="location" className="lg-h3">{d.vendor.location}</h2>
            <p className="mt-2">{pick(v, "address", lang)}</p>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${v.lat},${v.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="lg-link mt-2"
            >
              {d.vendor.openMap} ↗
            </a>
          </section>

          <section aria-labelledby="enquiry" className="lg-card lg-card--night">
            <h2 id="enquiry" className="font-display text-2xl">{d.vendor.enquiryTitle}</h2>
            <EnquiryForm lang={lang} vendorSlug={v.slug} vendorName={name} prefill={prefill?.slug === v.slug ? prefill : undefined} />
          </section>

          <ReportListing key={v.slug} lang={lang} slug={v.slug} />
        </aside>
      </div>

      {similar.length > 0 && (
        <section aria-labelledby="similar" className="mt-16">
          <h2 id="similar" className="lg-h3">{d.vendor.similar}</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {similar.map((s) => (
              <div key={s.id} className="flex min-w-0 flex-col gap-2">
                <VendorCard v={s} lang={lang} categories={categories} cities={cities} />
                {PLANNER_ENABLED && v.category_slugs.includes("venues") && <p className="px-1 text-sm text-muted">{venueWhy(v, s, lang)}</p>}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 py-2">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}
