/** A venue as the planner shows it: what the listing states, what it does not, and why it was suggested. */
import { Link } from "react-router-dom";
import { VerifiedBadge } from "@/components/VendorCard";
import { VendorArt } from "@/components/VendorArt";
import { plannerText, type PlannerKey } from "@/i18n/planner";
import { num, rating } from "@/lib/format";
import type { VenueEntry } from "@/lib/plannerApi";
import type { Locale } from "@/lib/types";
import type { Recommendation } from "@/planner/venues";
import { SampleTag } from "./ui";
import { dateText, filled, money, plateText } from "./util";

export function VenueTile({
  entry, rec, guests, lang, comparing, onCompare, onShortlist,
}: {
  entry: VenueEntry;
  rec?: Recommendation;
  guests?: number;
  lang: Locale;
  comparing?: boolean;
  onCompare?: () => void;
  onShortlist?: () => void;
}) {
  const t = plannerText(lang);
  const v = entry.facts;
  const name = lang !== "en" && v.nameNe ? v.nameNe : v.name;
  const words = (prefix: "r_" | "g_" | "l_", list: string[]) => list.map((x) => t[`${prefix}${x}` as PlannerKey]).join(", ");
  const href = `/${lang}/v/${v.slug}`;

  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-[var(--r-xl)] border border-line-2 bg-white">
      <div className="relative aspect-[400/220] overflow-hidden">
        <VendorArt seed={v.slug} icon="arch" className="h-full w-full" />
        <span className="absolute left-3 top-3 flex flex-wrap gap-1">
          {v.sample && <SampleTag lang={lang} />}
          {v.featured && <span className="lg-tag lg-tag--ink">{t.sponsored}</span>}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4 text-sm">
        <div className="flex items-start justify-between gap-2">
          <h3 className="lg-card-title min-w-0 break-words">
            <Link to={href}>{name}</Link>
          </h3>
          {v.verified && <VerifiedBadge label={t.verified} />}
        </div>
        <p className="text-muted">{entry.vendor.address_en && lang === "en" ? entry.vendor.address_en : entry.vendor.address_ne || entry.vendor.address_en}</p>
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1">
          <div><dt className="text-muted">{t.plateRange}</dt><dd className="font-semibold">{plateText(v, lang)}</dd></div>
          <div><dt className="text-muted">{t.capacity}</dt><dd className="font-semibold">{v.capacity ? num(v.capacity, lang) : t.unknown}</dd></div>
          {v.rental !== null && <div><dt className="text-muted">{t.rental}</dt><dd className="font-semibold">{money(v.rental, lang)}</dd></div>}
          {v.perPlateMin === null && v.startingPrice !== null && <div><dt className="text-muted">{t.startingPrice}</dt><dd className="font-semibold">{money(v.startingPrice, lang)}</dd></div>}
          {rec?.total != null && guests ? <div><dt className="text-muted">{filled(t.estTotal, { guests }, lang)}</dt><dd className="font-semibold text-accent">{money(rec.total, lang)}</dd></div> : null}
          {v.rating !== null && v.verified && <div><dt className="text-muted">{t.sort_rating}</dt><dd className="font-semibold">★ {rating(v.rating, lang)} ({num(v.ratingCount, lang)})</dd></div>}
        </dl>
        <p className="text-muted">{v.priceUpdated ? filled(t.priceUpdated, { date: dateText(v.priceUpdated, lang) }, lang) : t.priceUndated} · {t.notConfirmed}</p>
        {rec && (
          <details>
            <summary className="flex min-h-11 cursor-pointer items-center font-medium">{filled(t.matchScore, { n: rec.score }, lang)} · {t.why}</summary>
            {rec.reasons.length > 0 && <p>{words("r_", rec.reasons)}</p>}
            {rec.limitations.length > 0 && <p className="text-muted">{t.limits}: {words("l_", rec.limitations)}</p>}
            {rec.missing.length > 0 && <p className="text-muted">{t.unknown}: {words("g_", rec.missing)}</p>}
          </details>
        )}
        <div className="mt-auto flex flex-wrap gap-2 pt-2">
          <Link className="lg-btn lg-btn--accent lg-btn--sm !min-h-11" to={href}>{t.view}</Link>
          <Link className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" to={`${href}#enquiry`}>{t.quote}</Link>
          {onShortlist && <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" onClick={onShortlist}>{t.save}</button>}
          {onCompare && (
            <label className="lg-chip pl-pick !min-h-11">
              <input type="checkbox" checked={!!comparing} onChange={onCompare} />
              {t.compare}
            </label>
          )}
        </div>
      </div>
    </article>
  );
}
