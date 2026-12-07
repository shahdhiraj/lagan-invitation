import { useEffect, type FormEvent } from "react";
import { track } from "@/lib/analytics";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { fmt, getDict, hasLocale } from "@/i18n";
import { filtersToQuery, parseFilters } from "@/lib/filters";
import { formatPriceRange, num, pick } from "@/lib/format";
import { formatAd, formatBs } from "@/lib/bsdate";
import { listCategories, listCities, searchVendors } from "@/lib/repo";
import { FAITHS, type SearchFilters } from "@/lib/types";
import { useAsyncData } from "@/lib/useAsyncData";
import { useLang } from "@/lib/useLang";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import { DatePicker } from "@/components/DatePicker";
import { VendorCard } from "@/components/VendorCard";
import { AutoSubmitSelect, FilterPanel, NearMeButton } from "@/components/SearchControls";
import { MapView } from "@/components/MapView";
import { NotFoundPage } from "./NotFoundPage";

function searchParamsToRecord(params: URLSearchParams): Record<string, string | string[] | undefined> {
  const out: Record<string, string | string[] | undefined> = {};
  for (const k of new Set(params.keys())) {
    const vals = params.getAll(k);
    out[k] = vals.length > 1 ? vals : vals[0];
  }
  return out;
}

export function SearchPage() {
  const lang = useLang();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const valid = lang !== undefined && hasLocale(lang);
  const d = valid ? getDict(lang) : null;

  useDocumentMeta({
    title: d ? `${d.search.title} · ${d.brand.name}` : undefined,
  });

  const queryKey = searchParams.toString();
  const raw = searchParamsToRecord(searchParams);
  const f = parseFilters(raw);
  const view = raw.view === "map" ? "map" : "list";

  const loaded = useAsyncData(
    () => Promise.all([listCategories(), listCities(), searchVendors(f)]),
    [queryKey],
  );

  // analytics (only with consent): which category and city people search, never the free text they typed
  useEffect(() => {
    if (queryKey) track("search", { category: f.category ?? "", city: f.city ?? "" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryKey]);

  if (!valid || !d) return <NotFoundPage />;

  const base = `/${lang}/search`;
  const field = "lg-input";

  function onFilterSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const qs = new URLSearchParams();
    for (const [k, v] of new FormData(e.currentTarget).entries()) {
      const s = String(v).trim();
      if (s) qs.append(k, s);
    }
    const qStr = qs.toString();
    navigate(`${base}${qStr ? `?${qStr}` : ""}`);
  }

  return (
    <div className="lg-wrap lg-sec--tight">
      <h1 className="lg-h1">{d.search.title}</h1>
      {loaded.status === "loading" ? (
        <SearchSkeleton />
      ) : loaded.status === "error" ? (
        <p className="mt-6 text-err">{loaded.error.message}</p>
      ) : (
        (() => {
          const [categories, cities, res] = loaded.data;
          const pages = Math.max(1, Math.ceil(res.total / res.pageSize));
          return (
            <div className="mt-5 grid gap-6 lg:grid-cols-[330px_1fr]">
              <aside aria-label={d.search.filters}>
                <FilterPanel label={d.search.filters}>
                  <form
                    key={`filters-${queryKey}`}
                    action={base}
                    method="get"
                    onSubmit={onFilterSubmit}
                    className="lg-card lg-card--blush space-y-4 !p-5"
                  >
                    <input type="hidden" name="near" defaultValue={f.near ? `${f.near.lat},${f.near.lng}` : ""} />
                    <input type="hidden" name="sort" defaultValue={f.sort === "recommended" ? "" : f.sort} />
                    {view === "map" && <input type="hidden" name="view" value="map" />}

                    <label className="block">
                      <span className="lg-label mb-1.5 block">{d.search.keyword}</span>
                      <input type="search" name="q" defaultValue={f.q} placeholder={d.search.keywordPlaceholder} className={field} />
                    </label>

                    <label className="block">
                      <span className="lg-label mb-1.5 block">{d.search.category}</span>
                      <select name="category" defaultValue={f.category ?? ""} className={field}>
                        <option value="">{d.search.allCategories}</option>
                        {categories.map((c) => <option key={c.slug} value={c.slug}>{pick(c, "plural", lang)}</option>)}
                      </select>
                    </label>

                    <div>
                      <label className="block">
                        <span className="lg-label mb-1.5 block">{d.search.city}</span>
                        <select name="city" defaultValue={f.city ?? ""} className={field}>
                          <option value="">{f.near ? d.search.nearMeActive : d.search.allCities}</option>
                          {cities.map((c) => <option key={c.slug} value={c.slug}>{pick(c, "name", lang)}</option>)}
                        </select>
                      </label>
                      <NearMeButton label={d.search.nearMe} locating={d.search.locating} denied={d.search.locationDenied} />
                    </div>

                    <DatePicker name="date" defaultValue={f.date} lang={lang} labels={d.date} label={d.search.date} compact />

                    <fieldset>
                      <legend className="lg-label mb-1.5">{d.search.budget}</legend>
                      <div className="grid grid-cols-2 gap-2">
                        <label>
                          <span className="sr-only">{d.search.min}</span>
                          <input type="number" inputMode="numeric" min={0} step={1000} name="min" defaultValue={f.min} placeholder={d.search.min} className={field} />
                        </label>
                        <label>
                          <span className="sr-only">{d.search.max}</span>
                          <input type="number" inputMode="numeric" min={0} step={1000} name="max" defaultValue={f.max} placeholder={d.search.max} className={field} />
                        </label>
                      </div>
                    </fieldset>

                    <label className="block">
                      <span className="lg-label mb-1.5 block">{d.search.guests}</span>
                      <input type="number" inputMode="numeric" min={1} name="guests" defaultValue={f.guests} className={field} />
                    </label>

                    <label className="block">
                      <span className="lg-label mb-1.5 block">{d.search.faith}</span>
                      <select name="faith" defaultValue={f.faith ?? ""} className={field}>
                        <option value="">{d.search.anyFaith}</option>
                        {FAITHS.map((x) => <option key={x} value={x}>{d.faiths[x]}</option>)}
                      </select>
                    </label>

                    <label className="block">
                      <span className="lg-label mb-1.5 block">{d.search.rating}</span>
                      <select name="rating" defaultValue={f.rating ? String(f.rating) : ""} className={field}>
                        <option value="">{d.search.anyRating}</option>
                        {[4.5, 4, 3.5].map((r) => <option key={r} value={r}>{num(r, lang)}+</option>)}
                      </select>
                    </label>

                    <label className="flex min-h-11 items-center gap-3">
                      <input type="checkbox" name="verified" value="1" defaultChecked={f.verified} className="h-5 w-5 accent-accent" />
                      <span>{d.search.verifiedOnly}</span>
                    </label>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button type="submit" className="lg-btn lg-btn--accent flex-1">
                        {d.search.apply}
                      </button>
                      <Link to={base} className="lg-link text-sm">
                        {d.search.reset}
                      </Link>
                    </div>
                  </form>
                </FilterPanel>
              </aside>

              <section aria-live="polite" aria-busy="false">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="font-medium">
                    {res.total === 1 ? d.search.resultsOne : fmt(d.search.results, { count: res.total }, lang)}
                    {f.date && (
                      <span className="text-muted">
                        {" "}· {fmt(d.search.availableOn, { date: `${formatBs(f.date, lang)} (${formatAd(f.date, lang)})` }, lang)}
                      </span>
                    )}
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <form key={`sort-${queryKey}`} action={base} method="get" onSubmit={onFilterSubmit} className="flex items-center gap-2">
                      <HiddenFilters f={f} omit={["sort", "page"]} view={view} />
                      <AutoSubmitSelect
                        name="sort"
                        label={d.search.sort}
                        defaultValue={f.sort}
                        options={(Object.keys(d.search.sorts) as (keyof typeof d.search.sorts)[])
                          .filter((k) => k !== "distance" || f.near || f.city)
                          .map((k) => ({ value: k, label: d.search.sorts[k] }))}
                      />
                      <noscript>
                        <button type="submit" className="lg-btn lg-btn--ghost">{d.search.apply}</button>
                      </noscript>
                    </form>
                    <div className="flex rounded-full bg-blush-100 p-0.5" role="group" aria-label={`${d.search.list} / ${d.search.map}`}>
                      {(["list", "map"] as const).map((v) => (
                        <Link
                          key={v}
                          to={`${base}${filtersToQuery(f, { view: v === "map" ? "map" : undefined, page: undefined })}`}
                          aria-current={view === v ? "page" : undefined}
                          className={`inline-flex min-h-10 min-w-16 items-center justify-center rounded-full px-3 text-sm font-medium transition-colors ${view === v ? "bg-accent text-white" : "text-ink hover:text-accent"}`}
                        >
                          {v === "list" ? d.search.list : d.search.map}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>

                {res.total === 0 ? (
                  <div className="lg-card lg-card--blush text-center">
                    <p className="text-lg font-medium">{d.search.none}</p>
                    <p className="mt-1 text-muted">{d.search.noneHint}</p>
                  </div>
                ) : view === "map" ? (
                  <MapView
                    lang={lang}
                    pins={res.results.map((v) => ({
                      slug: v.slug,
                      name: pick(v, "business_name", lang),
                      sub: `${pick(categories.find((c) => c.slug === v.category_slugs[0]) ?? { name_en: "" }, "name", lang)} · ${pick(cities.find((c) => c.slug === v.city_slug) ?? { name_en: "" }, "name", lang)}`,
                      price: formatPriceRange(v.price_from, v.price_to, v.price_type, lang),
                      lat: v.lat,
                      lng: v.lng,
                    }))}
                  />
                ) : (
                  <>
                    {/* Paid strip only when there are enough results that it doesn't just repeat them */}
                    {f.page === 1 && res.featured.length > 0 && res.total > 6 && (
                      <div className="mb-6 rounded-[var(--r-xl)] bg-blush-100 p-4">
                        <p className="mb-2 px-1 text-sm font-medium">
                          {d.search.featured} <span className="font-normal text-muted">· {d.search.featuredNote}</span>
                        </p>
                        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                          {res.featured.map((v) => (
                            <VendorCard key={v.id} v={v} lang={lang} categories={categories} cities={cities} featuredLabel headingLevel="h2" />
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {res.results.map((v) => (
                        <VendorCard key={v.id} v={v} lang={lang} categories={categories} cities={cities} headingLevel="h2" />
                      ))}
                    </div>
                  </>
                )}

                {pages > 1 && (
                  <nav className="mt-8 flex items-center justify-between gap-3" aria-label="Pagination">
                    <PageLink href={f.page > 1 ? `${base}${filtersToQuery(f, { page: String(f.page - 1), view: view === "map" ? "map" : undefined })}` : null} label={d.search.prev} />
                    <span className="text-sm text-muted">{fmt(d.search.page, { page: f.page, pages }, lang)}</span>
                    <PageLink href={f.page < pages ? `${base}${filtersToQuery(f, { page: String(f.page + 1), view: view === "map" ? "map" : undefined })}` : null} label={d.search.next} />
                  </nav>
                )}
              </section>
            </div>
          );
        })()
      )}
    </div>
  );
}

function HiddenFilters({ f, omit, view }: { f: SearchFilters; omit: string[]; view: string }) {
  const qs = new URLSearchParams(filtersToQuery(f).slice(1));
  for (const k of omit) qs.delete(k);
  if (view === "map") qs.set("view", "map");
  return (
    <>
      {[...qs.entries()].map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
    </>
  );
}

function PageLink({ href, label }: { href: string | null; label: string }) {
  return href ? <Link to={href} className="lg-btn lg-btn--ghost">{label}</Link> : <span className="lg-btn lg-btn--ghost opacity-40" aria-disabled="true">{label}</span>;
}

function SearchSkeleton() {
  return (
    <div className="mt-5 grid gap-6 lg:grid-cols-[330px_1fr]" aria-hidden="true">
      <div className="hidden h-[560px] animate-pulse rounded-[var(--r-xl)] bg-blush lg:block" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => <div key={i} className="h-72 animate-pulse rounded-[var(--r-xl)] bg-blush" />)}
      </div>
    </div>
  );
}
