import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { insetPath, shapeGeometry, type CardShape } from "./cardShapes";

/**
 * A box clipped to a design's silhouette (see cardShapes.ts) with a double gold border that follows it. The outer
 * element sets the size (give it an aspect ratio or a height); the shape is drawn in pixels from the measured size.
 */
export function ShapedFrame({ shape, children, className = "", inset = 6 }: { shape: CardShape; children: ReactNode; className?: string; inset?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (w && h) setSize((s) => (s && s.w === w && s.h === h ? s : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const geo = useMemo(() => (size ? { outer: shapeGeometry(shape, size.w, size.h).d, inner: insetPath(shape, size.w, size.h, inset) } : null), [size, shape, inset]);

  return (
    <div className={`relative ${className}`}>
      <div ref={ref} className="absolute inset-0 overflow-hidden" style={{ clipPath: geo ? `path('${geo.outer}')` : undefined }}>
        {children}
      </div>
      {geo && size && (
        <svg className="inv-card-line" width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`} aria-hidden="true">
          <path d={geo.outer} pathLength={1} stroke="var(--color-trim)" strokeWidth="2" strokeLinejoin="round" />
          <path d={geo.inner} pathLength={1} transform={`translate(${inset} ${inset})`} stroke="var(--color-trim)" strokeWidth="1" strokeOpacity="0.6" strokeLinejoin="round" />
        </svg>
      )}
    </div>
  );
}
