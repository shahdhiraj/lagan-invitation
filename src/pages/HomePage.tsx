import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getDict, hasLocale } from "@/i18n";
import { listCategories, listCities, searchVendors } from "@/lib/repo";
import { pick } from "@/lib/format";
import { useAsyncData } from "@/lib/useAsyncData";
import { useLang } from "@/lib/useLang";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import { DatePicker } from "@/components/DatePicker";
import { VendorArt } from "@/components/VendorArt";
import { VendorCard } from "@/components/VendorCard";
import { DoorPreview } from "@/components/invite/DoorPreview";
import { Destinations, PlannerIntro, PlannerTools, VenueBudgets } from "@/components/planner/HomeSections";
import { plannerText } from "@/i18n/planner";
import { PLANNER_ENABLED } from "@/lib/features";
import { NotFoundPage } from "./NotFoundPage";

export function HomePage() {
  const lang = useLang();
  const navigate = useNavigate();
  const valid = lang !== undefined && hasLocale(lang);
  const d = valid ? getDict(lang) : null;

  useDocumentMeta({
    title: d ? `${d.brand.name} — ${d.brand.tagline}` : undefined,
    description: d?.home.subtitle,
  });

  const loaded = useAsyncData(
    () => Promise.all([listCategories(), listCities(), searchVendors({ sort: "recommended", page: 1 })]),
    [],
  );

  if (!valid || !d) return <NotFoundPage />;
  if (loaded.status === "loading") return <div className="lg-wrap lg-sec text-muted">…</div>;
  if (loaded.status === "error") return <div className="lg-wrap lg-sec text-err">{loaded.error.message}</div>;

  const [categories, cities, featured] = loaded.data;
  const featuredVendors = featured.featured;

  function onSearchSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const qs = new URLSearchParams();
    for (const [k, v] of new FormData(e.currentTarget).entries()) {
      const s = String(v).trim();
      if (s) qs.append(k, s);
    }
    const query = qs.toString();
    navigate(`/${lang}/search${query ? `?${query}` : ""}`);
  }

  return (
    <>
      {/* Hero + search: text renders first; no images to wait for */}
      <section className="lg-sec--tight">
        <div className="lg-wrap">
          <h1 className="lg-display max-w-4xl">{emphasiseLast(d.home.title)}</h1>
          <p className="lg-lede mt-5">{d.home.subtitle}</p>

          <form
            action={`/${lang}/search`}
            method="get"
            onSubmit={onSearchSubmit}
            className="lg-card lg-card--blush mt-10 grid gap-x-4 gap-y-5 md:grid-cols-[1fr_1fr_1.9fr_auto] md:items-start"
          >
            <label className="lg-field">
              <span className="lg-label flex min-h-9 items-center">{d.search.category}</span>
              <select name="category" className="lg-input" defaultValue="">
                <option value="">{d.search.allCategories}</option>
                {categories.map((c) => <option key={c.slug} value={c.slug}>{pick(c, "plural", lang)}</option>)}
              </select>
            </label>
            <label className="lg-field">
              <span className="lg-label flex min-h-9 items-center">{d.search.city}</span>
              <select name="city" className="lg-input" defaultValue="">
                <option value="">{d.search.allCities}</option>
                {cities.map((c) => <option key={c.slug} value={c.slug}>{pick(c, "name", lang)}</option>)}
              </select>
            </label>
            <DatePicker name="date" lang={lang} labels={d.date} label={d.search.date} />
            <button type="submit" className="lg-btn lg-btn--accent lg-btn--lg !min-h-[50px] md:mt-[2.625rem]">
              {d.home.searchCta}
              <Arrow />
            </button>
          </form>
        </div>
      </section>

      {PLANNER_ENABLED && <PlannerIntro lang={lang} />}

      <section className="lg-sec lg-sec--blush" aria-labelledby="cats">
        <div className="lg-wrap">
          <div className="lg-head"><h2 id="cats" className="lg-h2">{d.home.categoriesTitle}</h2></div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((c) => (
              <li key={c.slug}>
                <Link
                  to={`/${lang}/search?category=${c.slug}`}
                  className="lg-lift group flex h-full flex-col overflow-hidden rounded-[var(--r-xl)] bg-white"
                >
                  <VendorArt seed={c.slug} icon={c.icon} className="aspect-[400/240] w-full" />
                  <span className="px-5 py-4 font-display text-[22px] leading-tight">{pick(c, "plural", lang)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {featuredVendors.length > 0 && (
        <section className="lg-sec" aria-labelledby="featured">
          <div className="lg-wrap">
            <div className="lg-head">
              <h2 id="featured" className="lg-h2">{d.home.featuredTitle}</h2>
              <p className="lg-meta">{d.home.featuredNote}</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {featuredVendors.map((v) => (
                <VendorCard key={v.id} v={v} lang={lang} categories={categories} cities={cities} featuredLabel />
              ))}
            </div>
          </div>
        </section>
      )}

      {PLANNER_ENABLED && (
        <>
          <VenueBudgets lang={lang} />
          <PlannerTools lang={lang} />
        </>
      )}

      {/* The premium register: night ground */}
      <section className="lg-sec--tight" aria-labelledby="invites">
        <div className="lg-wrap">
          <Link
            to={`/${lang}/invitations`}
            className="lg-card lg-card--night lg-lift group grid items-center gap-8 !p-[clamp(28px,4vw,56px)] sm:grid-cols-[1fr_auto]"
          >
            <div>
              <h2 id="invites" className="lg-h2 text-white">{d.home.inviteTitle}</h2>
              <p className="mt-4 max-w-xl text-lg text-white/85">{d.home.inviteBody}</p>
              {PLANNER_ENABLED && <p className="mt-3 max-w-xl font-display text-xl text-white">{plannerText(lang).onePlan}</p>}
              <span className="lg-btn lg-btn--white mt-7 group-hover:bg-blush-100">
                {d.home.inviteCta}
                <Arrow />
              </span>
            </div>
            <DoorPreview uid="home" className="mx-auto w-36 sm:w-44" />
          </Link>
        </div>
      </section>

      {PLANNER_ENABLED && <Destinations lang={lang} />}

      <section className="lg-sec--tight" aria-labelledby="cities">
        <div className="lg-wrap">
          <h2 id="cities" className="lg-h3">{d.home.citiesTitle}</h2>
          <ul className="mt-5 flex flex-wrap gap-2">
            {cities.map((c) => (
              <li key={c.slug}>
                <Link to={`/${lang}/search?city=${c.slug}`} className="lg-chip">{pick(c, "name", lang)}</Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="lg-sec lg-sec--blush" aria-labelledby="how">
        <div className="lg-wrap">
          <div className="lg-head"><h2 id="how" className="lg-h2">{d.home.howTitle}</h2></div>
          <Steps title={d.home.howCouples} steps={d.home.couplesSteps} />
          <div className="mt-14">
            <Steps title={d.home.howVendors} steps={d.home.vendorsSteps} />
            <Link to={`/${lang}/for-vendors`} className="lg-btn lg-btn--ghost mt-6">
              {d.home.vendorCta}
              <Arrow />
            </Link>
          </div>
        </div>
      </section>

      <section className="lg-sec" aria-labelledby="faq">
        <div className="lg-wrap max-w-3xl">
          <div className="lg-head"><h2 id="faq" className="lg-h2">{d.home.faqTitle}</h2></div>
          <div className="border-t border-line-2">
            {d.home.faq.map((f) => (
              <details key={f.q} className="lg-faq">
                <summary>
                  {f.q}
                  <i aria-hidden="true" />
                </summary>
                <p className="lg-faq__a">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

/** One word in the accent italic, like a printed invitation: the last word of the headline. */
function emphasiseLast(text: string) {
  const i = text.lastIndexOf(" ");
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i + 1)}
      <em>{text.slice(i + 1)}</em>
    </>
  );
}

function Arrow() {
  return (
    <svg className="lg-ico" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

/** A numbered sequence. The numeral is decorative (the sentence carries the meaning); the last step is the accent card. */
function Steps({ title, steps }: { title: string; steps: string[] }) {
  return (
    <div>
      <h3 className="lg-h3">{title}</h3>
      <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => {
          const last = i === steps.length - 1;
          return (
            <li key={s} className={`lg-card flex min-h-[200px] flex-col ${last ? "lg-card--accent" : ""}`}>
              <span aria-hidden="true" className={`font-sans text-[56px] font-light leading-none tracking-[-0.04em] ${last ? "text-white/60" : "text-rose-300"}`}>
                {i + 1}
              </span>
              <p className={`mt-auto pt-6 font-display text-[clamp(20px,1.7vw,25px)] leading-[1.2] ${last ? "text-white" : "text-ink"}`}>{s}</p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
