import { Link, Navigate, useParams } from "react-router-dom";
import { fmt, getDict, hasLocale } from "@/i18n";
import { pick } from "@/lib/format";
import { getVendor, listCategories, listCities, searchVendors } from "@/lib/repo";
import { useAsyncData } from "@/lib/useAsyncData";
import { useLang } from "@/lib/useLang";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import { VendorCard } from "@/components/VendorCard";
import { NotFoundPage } from "./NotFoundPage";

/** Landing pages like /en/photographers/pokhara for every category × city. */
export function LandingPage() {
  const lang = useLang();
  const { category, city } = useParams();
  const valid = lang !== undefined && hasLocale(lang) && Boolean(category) && Boolean(city);

  const loaded = useAsyncData(async () => {
    if (!category || !city) return null;
    const [cats, cities] = await Promise.all([listCategories(), listCities()]);
    const cat = cats.find((c) => c.slug === category);
    const ci = cities.find((c) => c.slug === city);
    if (!cat || !ci) {
      // /venues/<name> reaches here: send a venue's name to its own page
      return category === "venues" && (await getVendor(city)) ? { vendor: city } : null;
    }
    const res = await searchVendors({ category, city, sort: "recommended", page: 1 });
    return { cat, ci, cats, cities, res };
  }, [category, city]);

  const d = valid ? getDict(lang) : null;
  const data = loaded.status === "ready" ? loaded.data : null;
  const ready = data?.cat ? data : null;

  useDocumentMeta({
    title:
      valid && d && ready
        ? `${fmt(d.landing.title, { category: pick(ready.cat, "plural", lang), city: pick(ready.ci, "name", lang) }, lang)} · ${d.brand.name}`
        : undefined,
  });

  if (!valid || !d) return <NotFoundPage />;
  if (loaded.status === "loading") return <div className="lg-wrap lg-sec text-muted">…</div>;
  if (loaded.status === "error") return <div className="lg-wrap lg-sec text-err">{loaded.error.message}</div>;
  if (data?.vendor) return <Navigate to={`/${lang}/v/${data.vendor}`} replace />;
  if (!ready) return <NotFoundPage />;

  const { cat, ci, cats, cities, res } = ready;
  const catName = pick(cat, "plural", lang);
  const cityName = pick(ci, "name", lang);

  return (
    <div className="lg-wrap lg-sec--tight">
      <h1 className="lg-h1">{fmt(d.landing.title, { category: catName, city: cityName }, lang)}</h1>
      <p className="lg-lede mt-4">{fmt(d.landing.intro, { count: res.total, category: catName, city: cityName }, lang)}</p>
      <Link
        to={`/${lang}/search?category=${category}&city=${city}`}
        className="lg-btn lg-btn--ghost mt-6"
      >
        {d.landing.seeAll}
      </Link>

      {res.total === 0 ? (
        <p className="lg-card lg-card--blush mt-8 text-center">{d.search.none}</p>
      ) : (
        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {res.results.map((v) => <VendorCard key={v.id} v={v} lang={lang} categories={cats} cities={cities} headingLevel="h2" />)}
        </div>
      )}

      <div className="mt-16 grid gap-10 md:grid-cols-2">
        <section>
          <h2 className="lg-h3">{fmt(d.landing.otherCities, { category: catName }, lang)}</h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {cities.filter((c) => c.slug !== city).map((c) => (
              <li key={c.slug}>
                <Link to={`/${lang}/${category}/${c.slug}`} className="lg-chip">
                  {pick(c, "name", lang)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="lg-h3">{fmt(d.landing.otherCategories, { city: cityName }, lang)}</h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {cats.filter((c) => c.slug !== category).map((c) => (
              <li key={c.slug}>
                <Link to={`/${lang}/${c.slug}/${city}`} className="lg-chip">
                  {pick(c, "plural", lang)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
