/**
 * Original placeholder artwork for vendors (no photos are stored in the seed).
 * Each category has its own simple motif; colours vary by vendor and by gallery index.
 */

const PALETTES: [string, string, string][] = [
  ["#a8231b", "#e8a317", "#fdf1d6"],
  ["#1f5c4a", "#e8a317", "#e3f0ea"],
  ["#7a2e5a", "#f0b84a", "#f8e8f0"],
  ["#2c4a7a", "#e8a317", "#e6edf7"],
  ["#8a4b14", "#f2c14e", "#fbefdc"],
  ["#5b2a86", "#f0a23a", "#efe6f7"],
];

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function Motif({ icon, fg, accent }: { icon: string; fg: string; accent: string }) {
  const stroke = { fill: "none", stroke: fg, strokeWidth: 8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (icon) {
    case "arch":
      return (
        <g>
          <path d="M130 225V125Q200 25 270 125V225" {...stroke} />
          <path d="M155 225V135Q200 70 245 135V225" {...stroke} strokeWidth={4} opacity={0.6} />
          <path d="M110 225H290" {...stroke} />
          <circle cx="200" cy="62" r="10" fill={accent} />
        </g>
      );
    case "aperture":
      return (
        <g>
          <circle cx="200" cy="130" r="72" {...stroke} />
          {Array.from({ length: 6 }, (_, i) => {
            const a = (i * Math.PI) / 3;
            const x1 = 200 + Math.cos(a) * 72, y1 = 130 + Math.sin(a) * 72;
            const x2 = 200 + Math.cos(a + 1.9) * 30, y2 = 130 + Math.sin(a + 1.9) * 30;
            return <path key={i} d={`M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`} {...stroke} strokeWidth={5} />;
          })}
          <circle cx="200" cy="130" r="14" fill={accent} />
        </g>
      );
    case "thali":
      return (
        <g>
          <circle cx="200" cy="135" r="85" {...stroke} />
          <circle cx="200" cy="135" r="34" fill={accent} opacity={0.9} />
          {[0, 1, 2, 3, 4].map((i) => {
            const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
            return <circle key={i} cx={200 + Math.cos(a) * 60} cy={135 + Math.sin(a) * 60} r="15" {...stroke} strokeWidth={5} />;
          })}
        </g>
      );
    case "garland":
      return (
        <g>
          <path d="M60 60Q200 220 340 60" {...stroke} strokeWidth={3} />
          {Array.from({ length: 11 }, (_, i) => {
            const t = i / 10;
            const x = (1 - t) ** 2 * 60 + 2 * (1 - t) * t * 200 + t ** 2 * 340;
            const y = (1 - t) ** 2 * 60 + 2 * (1 - t) * t * 220 + t ** 2 * 60;
            return <circle key={i} cx={x} cy={y} r={i % 2 ? 13 : 17} fill={i % 2 ? fg : accent} />;
          })}
          <path d="M200 140V210" {...stroke} strokeWidth={3} />
          <circle cx="200" cy="218" r="12" fill={accent} />
        </g>
      );
    case "lotus":
      return (
        <g>
          <path d="M200 70C230 110 230 170 200 200C170 170 170 110 200 70Z" fill={accent} />
          <path d="M200 200C160 190 120 160 110 115C150 120 185 150 200 200Z" {...stroke} strokeWidth={6} />
          <path d="M200 200C240 190 280 160 290 115C250 120 215 150 200 200Z" {...stroke} strokeWidth={6} />
          <path d="M120 215H280" {...stroke} />
        </g>
      );
    case "paisley":
      return (
        <g>
          <path d="M215 210C140 210 120 120 175 85C215 60 265 90 255 135C248 165 215 170 205 150" {...stroke} />
          <path d="M215 185C175 182 165 135 190 115" {...stroke} strokeWidth={4} opacity={0.7} />
          <circle cx="222" cy="125" r="11" fill={accent} />
          {[0, 1, 2].map((i) => <circle key={i} cx={130 + i * 22} cy={225} r="5" fill={fg} />)}
        </g>
      );
    case "drum":
      return (
        <g>
          <ellipse cx="200" cy="90" rx="80" ry="24" {...stroke} />
          <path d="M120 90V175Q200 215 280 175V90" {...stroke} />
          <path d="M135 105L175 190M265 105L225 190M200 115V200" {...stroke} strokeWidth={4} opacity={0.7} />
          <path d="M300 40L250 80M100 40L150 80" {...stroke} strokeWidth={5} />
          <circle cx="303" cy="37" r="9" fill={accent} />
          <circle cx="97" cy="37" r="9" fill={accent} />
        </g>
      );
    case "diyo":
      return (
        <g>
          <path d="M120 160Q200 230 280 160Z" fill={fg} />
          <path d="M270 160L300 150" {...stroke} strokeWidth={6} />
          <path d="M200 145C178 120 190 95 205 70C212 95 228 118 200 145Z" fill={accent} />
          <path d="M200 140C193 128 197 115 204 104C207 116 212 128 200 140Z" fill="#fff" opacity={0.7} />
        </g>
      );
    case "knot":
    default:
      return (
        <g>
          <circle cx="170" cy="130" r="55" {...stroke} />
          <circle cx="230" cy="130" r="55" {...stroke} stroke={accent} />
          <circle cx="200" cy="56" r="8" fill={accent} />
        </g>
      );
  }
}

export function VendorArt({
  seed,
  icon,
  variant = 0,
  className,
  title,
}: {
  seed: string;
  icon: string;
  variant?: number;
  className?: string;
  title?: string;
}) {
  const h = hash(seed) + variant * 7;
  const [fg, accent, bg] = PALETTES[h % PALETTES.length];
  const id = `p${hash(seed + variant)}`;
  const rotate = variant ? ((h % 5) - 2) * 4 : 0;
  return (
    <svg
      viewBox="0 0 400 260"
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern id={id} width="26" height="26" patternUnits="userSpaceOnUse" patternTransform={`rotate(${45 + rotate})`}>
          <circle cx="4" cy="4" r="2" fill={fg} opacity="0.12" />
        </pattern>
      </defs>
      <rect width="400" height="260" fill={bg} />
      <rect width="400" height="260" fill={`url(#${id})`} />
      <g transform={`rotate(${rotate} 200 130)`}>
        <Motif icon={icon} fg={fg} accent={accent} />
      </g>
    </svg>
  );
}
