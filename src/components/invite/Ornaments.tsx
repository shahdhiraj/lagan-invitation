/** Small original ornaments for invitation cards. Decorative only. */
import type { ReactNode } from "react";

const GOLD = "#c9971f";
const RED = "#a8231b";
const LEAF = "#3f7d3a";

export function KalashEmblem({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="34" r="29" fill="none" stroke={GOLD} strokeWidth="1.2" />
      <circle cx="32" cy="34" r="25" fill="none" stroke={GOLD} strokeWidth="0.6" strokeDasharray="2 3" />
      <path d="M18 24 Q22 12 30 22 M46 24 Q42 12 34 22 M24 22 Q32 6 40 22" fill={LEAF} stroke={LEAF} strokeWidth="1" />
      <circle cx="32" cy="17" r="5" fill="#b8742a" />
      <rect x="25" y="24" width="14" height="5" rx="1.5" fill={GOLD} />
      <path d="M20 40 Q20 29 32 29 Q44 29 44 40 Q44 52 32 52 Q20 52 20 40 Z" fill={GOLD} />
      <path d="M21 38 H43" stroke={RED} strokeWidth="2" />
      <circle cx="32" cy="45" r="2.6" fill={RED} />
      <path d="M26 45 h-3 M38 45 h3" stroke={RED} strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

/** Horizontal divider: lines with a lotus bud in the middle. */
export function Ornament({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 20" className={className} aria-hidden="true">
      <path d="M2 10 H80 M120 10 H198" stroke={GOLD} strokeWidth="1" />
      <circle cx="78" cy="10" r="2" fill={GOLD} />
      <circle cx="122" cy="10" r="2" fill={GOLD} />
      <path d="M100 2 Q108 10 100 18 Q92 10 100 2 Z" fill={RED} />
      <path d="M100 6 Q114 6 112 16 Q104 14 100 18 M100 6 Q86 6 88 16 Q96 14 100 18" fill="none" stroke={GOLD} strokeWidth="1" />
    </svg>
  );
}

export function CeremonyIcon({ kind, className = "" }: { kind: string; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" fill="none" stroke={GOLD} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="24" cy="24" r="22" stroke={GOLD} strokeWidth="1" opacity="0.6" />
      {ICONS[kind] ?? ICONS.wedding}
    </svg>
  );
}

const ICONS: Record<string, ReactNode> = {
  // a mehendi paisley
  mehendi: (
    <>
      <path d="M26 12 C14 14 12 28 20 34 C28 40 36 32 32 24 C29 18 22 20 23 26" stroke={LEAF} />
      <circle cx="23.5" cy="26" r="1.6" fill={LEAF} stroke="none" />
      <path d="M26 12 C30 10 33 12 33 15" stroke={LEAF} />
    </>
  ),
  // a bowl of turmeric paste
  haldi: (
    <>
      <path d="M11 24 H37 C37 32 31 37 24 37 C17 37 11 32 11 24 Z" />
      <path d="M14 24 C17 19 31 19 34 24" fill="#e8b20e" stroke="#e8b20e" />
      <path d="M30 14 L36 20" />
    </>
  ),
  // a dhime-style drum for the janti procession
  janti: (
    <>
      <ellipse cx="24" cy="24" rx="7" ry="11" />
      <path d="M24 13 H34 C38 13 38 35 34 35 H24" />
      <path d="M17 18 L34 14 M17 30 L34 34" stroke={RED} strokeWidth="1.2" />
      <path d="M8 12 L14 18" />
    </>
  ),
  // the sacred fire
  wedding: (
    <>
      <path d="M24 10 C30 17 31 22 27 27 C29 22 25 19 24 17 C22 21 18 24 20 29 C16 26 17 18 24 10 Z" fill="#f2a417" stroke={RED} strokeWidth="1.2" />
      <path d="M14 32 H34 L31 38 H17 Z" />
      <path d="M12 32 H36" />
    </>
  ),
  // a festive plate
  reception: (
    <>
      <circle cx="24" cy="26" r="11" />
      <circle cx="24" cy="26" r="6" stroke={RED} strokeWidth="1.2" />
      <path d="M24 9 V13 M15 11 L17 14 M33 11 L31 14" />
    </>
  ),
  // two rings
  engagement: (
    <>
      <circle cx="20" cy="27" r="7" />
      <circle cx="28" cy="27" r="7" />
      <path d="M22 16 L24 13 L26 16" stroke={RED} />
    </>
  ),
};
