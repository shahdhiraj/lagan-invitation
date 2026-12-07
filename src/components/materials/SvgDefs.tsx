/**
 * Shared SVG filters, mounted once per page. They are applied to static paper layers only (never to something that
 * animates every frame), so the cost is paid once when the layer is rasterised.
 *
 *   st-torn   a fibrous, irregular tear along an element's edge: a coarse displacement for the big wander of a torn
 *             edge plus a fine one for the broken fibres.
 *   st-deckle the gentler, hand-trimmed edge of heirloom parchment.
 */
export function SvgDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute" }}>
      <defs>
        <filter id="st-torn" x="-6%" y="-6%" width="112%" height="112%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.018 0.026" numOctaves="4" seed="11" result="coarse" />
          <feDisplacementMap in="SourceGraphic" in2="coarse" scale="26" xChannelSelector="R" yChannelSelector="G" result="wander" />
          <feTurbulence type="fractalNoise" baseFrequency="0.32" numOctaves="3" seed="5" result="fine" />
          <feDisplacementMap in="wander" in2="fine" scale="7" xChannelSelector="G" yChannelSelector="B" />
        </filter>
        {/* peacock colours: iridescent barbs, body and neck (used by components/ornaments) */}
        <linearGradient id="or-barb" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2fb8a0" />
          <stop offset="0.45" stopColor="#12806f" />
          <stop offset="1" stopColor="#0a3d3a" />
        </linearGradient>
        <linearGradient id="or-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1f6fb5" />
          <stop offset="0.55" stopColor="#0d4d8a" />
          <stop offset="1" stopColor="#0a2a5e" />
        </linearGradient>
        <linearGradient id="or-neck" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#27a4c4" />
          <stop offset="0.5" stopColor="#1456a8" />
          <stop offset="1" stopColor="#0b2d6b" />
        </linearGradient>
        <filter id="st-deckle" x="-4%" y="-4%" width="108%" height="108%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.03 0.045" numOctaves="3" seed="23" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  );
}
