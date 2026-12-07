import { useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";

/**
 * One design card in the gallery: a tinted full-bleed tile holding a phone frame showing the
 * design opening (`DesignThumb`), palette color dots, architecture pills, and couple preview names.
 * Tracks pointer tilt strictly on hover without re-renders.
 */
export function DesignCard({
  to,
  ariaLabel,
  theme,
  design,
  badge,
  name,
  otherName,
  otherLang,
  tag,
  paperLabel,
  swatches,
  couple,
  blurb,
  cta,
  children,
}: {
  to: string;
  ariaLabel: string;
  /** the design's palette as CSS variables (themeStyle), so the tile and the thumbnail share it */
  theme: CSSProperties;
  design: string;
  /** short action badge inside the tile, e.g. "Open the doors" */
  badge: string;
  name: string;
  otherName: string;
  otherLang: string;
  /** format label beside the name, e.g. "Photoreal · Editorial Split" */
  tag?: string;
  /** paper texture badge, e.g. "lokta" | "silk" */
  paperLabel?: string;
  /** swatch hex values illustrating stage/surface/brand/trim */
  swatches?: string[];
  /** couple & city preview subtitle (dates deliberately omitted) */
  couple?: string;
  blurb: string;
  cta: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLAnchorElement>(null);

  function track(e: PointerEvent<HTMLAnchorElement>) {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--ry", `${((x - 0.5) * 9).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${((0.5 - y) * 6).toFixed(2)}deg`);
    el.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
  }

  function settle() {
    const el = ref.current;
    if (!el) return;
    el.removeAttribute("data-tracking");
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  }

  return (
    <Link
      ref={ref}
      to={to}
      className="lg-dcard group flex flex-col justify-between"
      onPointerEnter={(e) => e.pointerType === "mouse" && ref.current?.setAttribute("data-tracking", "")}
      onPointerMove={track}
      onPointerLeave={settle}
    >
      {/* the link's name is its visible text plus this action (an aria-label would hide the visible text: WCAG 2.5.3) */}
      <span className="sr-only">{ariaLabel}</span>
      <div>
        <div data-invite={design} style={theme} className="lg-dcard__tile overflow-hidden">
          <span className="lg-tag lg-tag--ink lg-dcard__badge">
            <svg viewBox="0 0 12 12" width="9" height="9" aria-hidden="true">
              <path d="M3 1.8 10 6 3 10.2Z" fill="currentColor" />
            </svg>
            <span className="truncate">{badge}</span>
          </span>

          {swatches && swatches.length > 0 && (
            <span
              className="absolute right-3.5 top-3.5 z-10 inline-flex -space-x-1 rounded-full bg-white/80 p-1 shadow-xs backdrop-blur-xs"
              aria-hidden="true"
            >
              {swatches.map((hex, i) => (
                <span
                  key={hex + i}
                  className="h-3.5 w-3.5 rounded-full border border-white/90"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </span>
          )}

          <div className="lg-dcard__phone">
            <span aria-hidden="true" className="lg-dcard__speaker" />
            <div className="lg-dcard__screen">
              {children}
              <span aria-hidden="true" className="lg-dcard__sheen" />
            </div>
          </div>
        </div>

        <div className="px-2 pt-4">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="lg-card-title">
              <span className="lg-dcard__name">{name}</span>
            </h3>
            {tag && <span className="lg-tag lg-tag--night !h-6 !px-2.5 !text-[11px]">{tag}</span>}
            {paperLabel && (
              <span className="lg-tag !h-6 !px-2 !text-[10px] uppercase tracking-wider">{paperLabel}</span>
            )}
          </div>
          <p lang={otherLang} className="lg-ne text-[17px]">{otherName}</p>
          {couple && <p className="mt-0.5 text-xs font-semibold text-accent">{couple}</p>}
          <p className="mt-1.5 line-clamp-2 text-[14.5px] leading-relaxed text-muted">{blurb}</p>
        </div>
      </div>

      <p className="lg-link mt-1.5 px-2 !inline !min-h-0">
        {cta}
        <svg className="lg-ico ml-1.5 inline align-[-4px]" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </p>
    </Link>
  );
}
