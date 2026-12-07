/**
 * A wax seal made the way a real one is lit: an uneven disc of wax with a raised rim and raised initials, rendered by
 * an SVG lighting filter (diffuse + specular) from a height map. Nothing is drawn as a gradient "button"; the highlights
 * come from the surface. The light sits upper left and drifts a few degrees with the pointer, so the specular glint
 * slides over the embossing (bounded: it never leaves the sensible range).
 *
 * The initials are editable (`initials`), and `tone` is the wax: deep burgundy or antique gold.
 */
import { useEffect, useId, useMemo, useRef } from "react";
import { useFinePointer, useReducedMotion } from "../motion/useReducedMotion";

const TONES = {
  burgundy: { wax: "#6d0c1b", light: "#ffd9cf", spec: "#fff0e6", specK: 0.78, exp: 24, diffuse: 1.35 },
  gold: { wax: "#b58f3d", light: "#fff2cf", spec: "#fffbe8", specK: 1.05, exp: 30, diffuse: 1.28 },
} as const;
export type WaxTone = keyof typeof TONES;

/** Deterministic blob: a closed smooth path with an uneven radius, like wax that spread unevenly. */
function blobPath(cx: number, cy: number, r: number, wobble: number, seed: number, points = 26): string {
  const rnd = (i: number) => {
    const x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  const pts = Array.from({ length: points }, (_, i) => {
    const a = (i / points) * Math.PI * 2;
    const rr = r + (rnd(i) - 0.5) * wobble * 2 + Math.sin(a * 3 + seed) * wobble * 0.6;
    return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr] as const;
  });
  const mid = (a: readonly [number, number], b: readonly [number, number]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const;
  let d = `M${mid(pts[points - 1], pts[0]).map((v) => v.toFixed(2)).join(" ")}`;
  for (let i = 0; i < points; i++) {
    const m = mid(pts[i], pts[(i + 1) % points]);
    d += ` Q${pts[i][0].toFixed(2)} ${pts[i][1].toFixed(2)} ${m[0].toFixed(2)} ${m[1].toFixed(2)}`;
  }
  return `${d}Z`;
}

export function WaxSeal({
  initials,
  tone = "burgundy",
  size = 112,
  className,
  reactive = true,
  seed = 3,
  monogram = "wax",
}: {
  initials: string;
  tone?: WaxTone;
  /** CSS length or number of pixels */
  size?: number | string;
  className?: string;
  reactive?: boolean;
  seed?: number;
  /** "gold" lays antique-gold initials, lit like pressed foil, over the raised wax letters */
  monogram?: "wax" | "gold";
}) {
  const t = TONES[tone];
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const diffRef = useRef<SVGFEDistantLightElement>(null);
  const specRef = useRef<SVGFEDistantLightElement>(null);
  const goldDiffRef = useRef<SVGFEDistantLightElement>(null);
  const goldSpecRef = useRef<SVGFEDistantLightElement>(null);
  const fine = useFinePointer();
  const reduced = useReducedMotion();
  const letters = initials.trim().toUpperCase().split("").slice(0, 3);
  const disc = useMemo(() => blobPath(60, 60, 46, 3.2, seed), [seed]);
  const lobe = useMemo(() => blobPath(60, 60, 49, 2.6, seed + 4, 18), [seed]);

  useEffect(() => {
    if (!reactive || !fine || reduced) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const nx = (e.clientX / window.innerWidth) * 2 - 1;
        const ny = (e.clientY / window.innerHeight) * 2 - 1;
        const az = 232 + nx * 38; // light stays in the upper-left to upper-right arc
        const el = 54 - ny * 6;
        for (const ref of [diffRef, specRef, goldDiffRef, goldSpecRef]) {
          ref.current?.setAttribute("azimuth", az.toFixed(1));
          ref.current?.setAttribute("elevation", el.toFixed(1));
        }
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
    };
  }, [reactive, fine, reduced]);

  const fontSize = letters.length > 2 ? 24 : 31;
  return (
    <svg viewBox="0 0 120 120" className={className} style={{ width: size, height: size, display: "block", overflow: "visible" }} role="img" aria-label={`मोम की मुहर ${initials}`}>
      <defs>
        <filter id={`wax-${id}`} x="-12%" y="-12%" width="124%" height="124%" colorInterpolationFilters="sRGB">
          {/* the height map is drawn in grey: its red channel becomes the surface height (alpha) */}
          <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  1 0 0 0 0" result="h0" />
          <feGaussianBlur in="h0" stdDeviation="1.05" result="h1" />
          <feTurbulence type="fractalNoise" baseFrequency="0.62" numOctaves="3" seed={seed + 2} result="nz" />
          <feColorMatrix in="nz" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.2 0" result="nzA" />
          <feComposite in="h1" in2="nzA" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="height" />
          <feDiffuseLighting in="height" surfaceScale="6.5" diffuseConstant={t.diffuse} lightingColor={t.light} result="diff">
            <feDistantLight ref={diffRef} azimuth="232" elevation="54" />
          </feDiffuseLighting>
          <feSpecularLighting in="height" surfaceScale="6.5" specularConstant={t.specK} specularExponent={t.exp} lightingColor={t.spec} result="spec">
            <feDistantLight ref={specRef} azimuth="232" elevation="54" />
          </feSpecularLighting>
          <feComposite in="spec" in2="SourceAlpha" operator="in" result="specM" />
          <feFlood floodColor={t.wax} result="waxC" />
          <feComposite in="waxC" in2="SourceAlpha" operator="in" result="waxM" />
          <feBlend in="diff" in2="waxM" mode="multiply" result="lit" />
          <feComposite in="lit" in2="SourceAlpha" operator="in" result="litM" />
          <feComposite in="litM" in2="specM" operator="arithmetic" k1="0" k2="1" k3="0.8" k4="0" />
        </filter>
        <filter id={`gold-${id}`} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="0.75" result="gb" />
          <feDiffuseLighting in="gb" surfaceScale="3.2" diffuseConstant="1.25" lightingColor="#fff6dc" result="gd">
            <feDistantLight ref={goldDiffRef} azimuth="232" elevation="52" />
          </feDiffuseLighting>
          <feSpecularLighting in="gb" surfaceScale="3.2" specularConstant="1.2" specularExponent="20" lightingColor="#fffbe8" result="gs">
            <feDistantLight ref={goldSpecRef} azimuth="232" elevation="52" />
          </feSpecularLighting>
          <feFlood floodColor="#c7a15a" result="gf" />
          <feComposite in="gf" in2="SourceAlpha" operator="in" result="gm" />
          <feBlend in="gd" in2="gm" mode="multiply" result="gl" />
          <feComposite in="gl" in2="SourceAlpha" operator="in" result="glm" />
          <feComposite in="gs" in2="SourceAlpha" operator="in" result="gsm" />
          <feComposite in="glm" in2="gsm" operator="arithmetic" k1="0" k2="1.15" k3="0.9" k4="0" />
        </filter>
      </defs>
      <g filter={`url(#wax-${id})`}>
        {/* the uneven disc of wax, a lobe where it ran, the stamped recess, a raised rim and the raised initials */}
        <path d={lobe} fill="rgb(104,104,104)" />
        <path d={disc} fill="rgb(128,128,128)" />
        <circle cx="60" cy="60" r="35" fill="rgb(92,92,92)" />
        <circle cx="60" cy="60" r="35.5" fill="none" stroke="rgb(214,214,214)" strokeWidth="3.4" />
        <circle cx="60" cy="60" r="29.5" fill="none" stroke="rgb(190,190,190)" strokeWidth="1.2" />
        <text
          x="60"
          y={60 + fontSize * 0.34}
          textAnchor="middle"
          fontFamily="'Bodoni Moda','Cormorant Garamond',serif"
          fontWeight="700"
          fontSize={fontSize}
          fill="rgb(236,236,236)"
          letterSpacing={letters.length > 1 ? 3 : 0}
        >
          {letters.join(" ").replace(/ /g, " ")}
        </text>
      </g>
      {monogram === "gold" && (
        <g filter={`url(#gold-${id})`}>
          <text x="60" y={60 + fontSize * 0.34} textAnchor="middle" fontFamily="'Cormorant Garamond','Bodoni Moda',serif" fontStyle="italic" fontWeight="600" fontSize={fontSize + 3} fill="#fff" letterSpacing={letters.length > 1 ? 1 : 0}>
            {letters.join("\u2009")}
          </text>
        </g>
      )}
    </svg>
  );
}
