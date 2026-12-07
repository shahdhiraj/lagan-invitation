/**
 * The physical pieces of the two royal templates: the engraved scroll rollers, the parchment with its deckled edges, the Ganesha and kalash
 * ornaments, the living peacock, the diyas, the floating petals and gold dust, the floral border flourish and the word-by-word text reveal.
 * The artwork is cut from the supplied reference picture (see public/assets/royal-heritage/README.md); the mandala and the flourishes are drawn.
 */
import { Fragment, useEffect, useMemo, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";
import gsap from "gsap";
import { Flame, FlameDefs, Lamp } from "@/components/fx/Flame";
import { MOTION, rand } from "./motion";

export const ART = "/assets/royal-heritage";
const PAPER = "/assets/royal-parchment-scroll/paper.webp";
const d = (n: number) => ({ "--d": n }) as CSSProperties;

/** a roller: the engraved gold scroll roller of the reference. `--rot` (written by the page from the scroll and the opening) slides a soft highlight round it, as a turning cylinder would */
export function ScrollRoller({ position }: { position: "top" | "bottom" }) {
  return (
    <div className={`rh-roller rh-roller-${position}`} aria-hidden="true">
      <img src={`${ART}/roller-top.webp`} alt="" width={941} height={170} decoding="async" draggable={false} />
      <span className="rh-roller-glint" />
    </div>
  );
}

/** the deckled edge of the parchment: a seamless, periodic wave as an SVG tile, used as a mask so the paper's edge is torn rather than ruled */
function deckleTile(seed: number, mirror: boolean): string {
  const W = 40;
  const H = 400;
  const ph = [seed * 1.7, seed * 2.9, seed * 4.3];
  const pts: string[] = [];
  for (let y = 0; y <= H; y += 5) {
    const t = (y / H) * Math.PI * 2;
    const x = 17 + 4.2 * Math.sin(t * 3 + ph[0]) + 2.6 * Math.sin(t * 8 + ph[1]) + 1.4 * Math.sin(t * 21 + ph[2]);
    pts.push(`${(mirror ? W - x : x).toFixed(1)},${y}`);
  }
  const edge = mirror ? `${W},${H} ${W},0` : `${W},${H} ${W},0`;
  const path = mirror ? `0,0 ${pts.join(" ")} 0,${H}` : `${edge} ${pts.join(" ")}`;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${H}' viewBox='0 0 ${W} ${H}'><polygon points='${mirror ? path : path}' fill='black'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** the parchment surface: the supplied paper texture (tiled, never stretched), a warm ivory wash, soft crease shadows and the deckled edges */
export function AnimatedParchment({ children }: { children: ReactNode }) {
  const style = useMemo(() => ({ "--edge-l": deckleTile(2.1, false), "--edge-r": deckleTile(5.3, true), "--paper": `url(${PAPER})` }) as CSSProperties, []);
  return (
    <div className="rh-sheet" style={style}>
      <div className="rh-paper" data-par="0.3" data-par-amp="60" aria-hidden="true" />
      <div className="rh-creases" aria-hidden="true" />
      <div className="rh-shade" aria-hidden="true" />
      <div className="rh-content">{children}</div>
    </div>
  );
}

export function SacredGaneshIntro({ invocation }: { invocation: string }) {
  return (
    <header className="rh-crest">
      <div className="rh-ganesh" data-glow>
        <img src={`${ART}/ganesh.webp`} alt="" width={186} height={134} decoding="async" draggable={false} />
        <span className="rh-ganesh-light" aria-hidden="true" />
      </div>
      <p className="rh-invocation">
        <span>{invocation}</span>
      </p>
    </header>
  );
}

/** the brass kalash: it stays still while a soft warm light pulses on it and its flowers sway a hair */
export function Kalash() {
  return (
    <div className="rh-kalash" data-rv="up" aria-hidden="true">
      <img src={`${ART}/kalash.webp`} alt="" width={148} height={142} loading="lazy" decoding="async" draggable={false} />
      <span className="rh-kalash-light" />
    </div>
  );
}

/** a gold flourish drawn line by line as it enters (two mirrored curls with leaves) */
export function RoyalFloralBorder({ delay = 0, className = "" }: { delay?: number; className?: string }) {
  return (
    <svg className={`rh-flourish ${className}`} viewBox="0 0 400 40" data-rv="draw" style={d(delay)} aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
        <path pathLength={1} d="M200 20 C186 20 178 8 164 8 C150 8 146 22 158 24 C168 26 170 16 162 14" />
        <path pathLength={1} d="M164 8 C140 8 120 22 96 22 C70 22 56 12 24 18" />
        <path pathLength={1} d="M130 21 C124 8 112 6 104 10 C112 12 120 14 130 21Z" />
        <path pathLength={1} d="M200 20 C214 20 222 8 236 8 C250 8 254 22 242 24 C232 26 230 16 238 14" />
        <path pathLength={1} d="M236 8 C260 8 280 22 304 22 C330 22 344 12 376 18" />
        <path pathLength={1} d="M270 21 C276 8 288 6 296 10 C288 12 280 14 270 21Z" />
      </g>
      <path d="M200 14 L206 20 L200 26 L194 20Z" fill="currentColor" className="rh-flourish-gem" />
    </svg>
  );
}

/** text revealed a whole word at a time through a soft vertical mask: a word is never split, so no conjunct or matra is ever broken */
export function CinematicText({ as: Tag = "p", text, className, delay = 0, step = 0.11 }: { as?: ElementType; text: string; className?: string; delay?: number; step?: number }) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <Tag className={className} aria-label={text} data-rv="words">
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className="rh-w" aria-hidden="true" style={{ "--wd": `${(delay + i * Math.min(step, 0.09)).toFixed(3)}s` } as CSSProperties}>
            {w}
          </span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </Tag>
  );
}

/** a ribbon heading in the reference's manner: maroon cloth, gold edge, gold lettering */
export function Ribbon({ children, as: Tag = "h2", className = "", delay = 0 }: { children: ReactNode; as?: ElementType; className?: string; delay?: number }) {
  return (
    <Tag className={`rh-ribbon ${className}`} data-rv="mask" style={d(delay)}>
      <span>{children}</span>
    </Tag>
  );
}

/** brass diyas along the lower composition, with real flickering flames (the existing animated Flame and Lamp) */
export function AnimatedDiya({ count = 3 }: { count?: number }) {
  return (
    <div className="rh-diyas" data-rv="fade" aria-hidden="true">
      <FlameDefs />
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className="rh-diya" style={{ "--i": i } as CSSProperties}>
          <Flame className="rh-flame" />
          <Lamp />
        </span>
      ))}
      <span className="rh-smoke" />
    </div>
  );
}

/** a handful of marigold petals that fall only while the scene is on screen (`data-on`), each at its own pace */
export function FloatingPetals({ count }: { count: number }) {
  const petals = useMemo(() => Array.from({ length: count }, (_, i) => ({ left: (i * 97) % 100, delay: (i * 1.7) % 9, dur: 9 + ((i * 3.1) % 6), size: 9 + ((i * 5) % 9), drift: ((i * 37) % 80) - 40, hue: i % 3 })), [count]);
  return (
    <div className="rh-petals" aria-hidden="true">
      {petals.map((p, i) => (
        <i key={i} data-hue={p.hue} style={{ left: `${p.left}%`, width: p.size, height: p.size * 1.35, animationDelay: `-${p.delay}s`, animationDuration: `${p.dur}s`, ["--dx" as string]: `${p.drift}px` }} />
      ))}
    </div>
  );
}

/** slow drifting gold dust, in different sizes; fewer on a phone, and paused while the page is hidden */
export function GoldDust({ count }: { count: number }) {
  const dots = useMemo(() => Array.from({ length: count }, (_, i) => ({ left: (i * 61 + 7) % 100, top: (i * 43 + 11) % 100, size: 1.5 + ((i * 7) % 5) * 0.9, dur: 14 + ((i * 5) % 12), delay: (i * 2.3) % 14, blur: i % 4 === 0 ? 1.5 : 0 })), [count]);
  return (
    <div className="rh-dust" aria-hidden="true">
      {dots.map((p, i) => (
        <i key={i} style={{ left: `${p.left}%`, top: `${p.top}%`, width: p.size, height: p.size, animationDuration: `${p.dur}s`, animationDelay: `-${p.delay}s`, filter: p.blur ? `blur(${p.blur}px)` : undefined }} />
      ))}
    </div>
  );
}

/**
 * The peacock, cut from the reference picture as one piece. It cannot be articulated (the picture has no separate head, neck or tail art), so it moves
 * the way a real bird at rest does and no more: a slow breath, small irregular head turns, a slow tail sway, each on its own random interval. Two
 * soft-masked copies of the same picture (the head and neck, the tail) move over the body by under a degree, which cannot tear the picture.
 * `data-pose` (set by the page as the invitation is read) turns the head toward the text, and lifts the tail at the end.
 */
export function LivingPeacock({ reduced }: { reduced: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el || reduced) return;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    const body = el.querySelector(".rh-pk-body");
    const head = el.querySelector(".rh-pk-head");
    const tail = el.querySelector(".rh-pk-tail");
    const pose = () => el.dataset.pose ?? "rest";
    const ctx = gsap.context(() => {
      const breathe = () => {
        gsap.to(body, { scaleY: 1.007, scaleX: 1.002, duration: rand(...MOTION.peacock.breath), ease: "sine.inOut", yoyo: true, repeat: 1, transformOrigin: "60% 100%", onComplete: () => void gsap.delayedCall(rand(0.2, 1.6), breathe) });
      };
      breathe();
      const turn = () => {
        if (!visible) return void gsap.delayedCall(2, turn);
        const base = pose() === "turn" ? -3.2 : 0;
        gsap.to(head, { rotation: base + rand(-1.1, 1.1), x: rand(-1.2, 1.2), duration: rand(1.8, 3.4), ease: "sine.inOut", transformOrigin: "89% 40%", onComplete: () => void gsap.delayedCall(rand(MOTION.peacock.head[0] * 0.3, MOTION.peacock.head[1]), turn) });
      };
      turn();
      const sway = () => {
        if (!visible) return void gsap.delayedCall(2, sway);
        const lift = pose() === "lift";
        gsap.to(tail, { rotation: (lift ? -1.8 : 0) + rand(-0.7, 0.7), scale: lift ? 1.035 : 1 + rand(0, 0.006), duration: rand(...MOTION.peacock.tail), ease: "sine.inOut", transformOrigin: "75% 52%", onComplete: sway });
      };
      sway();
    }, el);
    return () => {
      io.disconnect();
      ctx.revert();
    };
  }, [reduced]);
  const src = `${ART}/peacock.webp`;
  return (
    <div className="rh-peacock" ref={root} data-pose="rest" aria-hidden="true">
      <span className="rh-pk-shadow" />
      <div className="rh-pk-body">
        <img src={src} alt="" width={641} height={522} loading="lazy" decoding="async" draggable={false} />
      </div>
      <div className="rh-pk-layer rh-pk-tail">
        <img src={src} alt="" width={641} height={522} loading="lazy" decoding="async" draggable={false} />
      </div>
      <div className="rh-pk-layer rh-pk-head">
        <img src={src} alt="" width={641} height={522} loading="lazy" decoding="async" draggable={false} />
      </div>
    </div>
  );
}
