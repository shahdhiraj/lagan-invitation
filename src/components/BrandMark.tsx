/** Lagan's own mark: a marigold under an arch, in the accent red with a warm gold flower. */
export function BrandMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 34 34" aria-hidden="true">
      <path d="M6 31V17a11 11 0 0 1 22 0v14" fill="none" stroke="#a8123a" strokeWidth="3" strokeLinecap="round" />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return <circle key={i} cx={17 + Math.cos(a) * 4.5} cy={16 + Math.sin(a) * 4.5} r="3" fill="#e8a317" />;
      })}
      <circle cx="17" cy="16" r="2.6" fill="#a8123a" />
    </svg>
  );
}
