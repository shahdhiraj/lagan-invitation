/** The dashboard's card designs: each one plays its opening, with a button that puts it on the couple's guest card. */
import { useState } from "react";
import { DesignCard } from "@/components/invite/DesignCard";
import { DesignThumb } from "@/components/invite/DesignThumb";
import { ART } from "@/components/invite/designs";
import { DESIGNS, themeStyle } from "@/components/invite/designs/meta";
import { designsIn, type DesignFilter } from "@/components/invite/designGroups";
import { PREVIEW_HAS_MP4, PREVIEW_VERSION, PREVIEW_VIDEOS } from "@/data/previews";
import { fmt, getDict } from "@/i18n";
import { accountText } from "@/i18n/account";
import { INVITE_DESIGNS, type InviteDesign, type Locale } from "@/lib/types";

const FILTERS: DesignFilter[] = ["all", "photoreal", "doors", "floral", "sacred"];

export default function DesignGallery({ lang, current, names, onUse }: { lang: Locale; current: InviteDesign; names: string; onUse: (id: InviteDesign) => void }) {
  const d = getDict(lang);
  const t = d.invitations;
  const x = accountText(lang);
  const otherLang: Locale = lang === "en" ? "ne" : "en";
  const otherDict = getDict(otherLang);
  const [filter, setFilter] = useState<DesignFilter>("all");
  const labels: Record<DesignFilter, string> = {
    all: fmt(t.filterAll, { count: INVITE_DESIGNS.length }, lang),
    photoreal: t.filterPhotoreal,
    doors: t.filterDoors,
    floral: t.filterFloral,
    sacred: t.filterSacred,
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2" role="group" aria-label={t.designsTitle}>
        {FILTERS.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            aria-pressed={filter === id}
            className={`min-h-10 rounded-full border px-4 text-sm font-semibold transition-colors ${filter === id ? "border-accent bg-accent text-white" : "border-line-2 bg-white text-ink-2 hover:border-accent hover:text-accent"}`}
          >
            {labels[id]}
          </button>
        ))}
      </div>

      <ul className="grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {designsIn(filter).map((id, i) => {
          const { Gate } = ART[id];
          const meta = DESIGNS[id];
          const text = t.designs[id];
          const chosen = id === current;
          return (
            <li key={id} className="flex flex-col gap-3">
              <DesignCard
                to={`/${lang}/designs/${id}`}
                ariaLabel={`${text.name}: ${x.tplPreview}`}
                theme={themeStyle(id)}
                design={id}
                badge={text.cta}
                name={text.name}
                otherName={otherDict.invitations.designs[id].name}
                otherLang={otherLang}
                tag={d.invite.heroFormats[meta.layout.hero]}
                swatches={[meta.palette.stage, meta.palette.surface, meta.palette.brand, meta.palette.trim]}
                blurb={text.blurb}
                cta={x.tplPreview}
              >
                <DesignThumb
                  aspect={meta.aspect}
                  delay={i * 180}
                  compactAspect
                  video={PREVIEW_VIDEOS.includes(id) ? { base: `/previews/${id}`, version: PREVIEW_VERSION, hasMp4: PREVIEW_HAS_MP4 } : undefined}
                >
                  <Gate names={names} />
                </DesignThumb>
              </DesignCard>
              <button
                type="button"
                onClick={() => onUse(id)}
                disabled={chosen}
                aria-pressed={chosen}
                className={`lg-btn lg-btn--sm lg-btn--block mt-auto ${chosen ? "lg-btn--ghost" : "lg-btn--accent"}`}
              >
                {chosen ? x.tplInUse : x.tplUse}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
