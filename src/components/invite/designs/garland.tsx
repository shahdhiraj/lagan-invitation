/** A thin marigold garland used as a divider by Phuldwar and Resham. Colours come from the palette roles. */
const FLOWERS = Array.from({ length: 13 }, (_, i) => 16 + i * 14.5);

export function GarlandLine({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 20" className={className} aria-hidden="true">
      <path d="M2 10 Q100 22 198 10" fill="none" className="stroke-trim" strokeWidth="0.8" />
      {FLOWERS.map((x, i) => {
        // The line is the quadratic M2 10 Q100 22 198 10: x = 2 + 196t, y = 10 + 24t(1-t). Sit each flower on it.
        const t = (x - 2) / 196;
        const y = 10 + 24 * t * (1 - t);
        return <circle key={i} cx={x} cy={Math.round(y * 10) / 10} r={i % 4 === 3 ? 2.6 : 3.4} className={i % 4 === 3 ? "fill-trim" : i % 2 ? "fill-brand" : "fill-trim"} opacity={i % 4 === 3 ? 0.7 : 1} />;
      })}
    </svg>
  );
}
