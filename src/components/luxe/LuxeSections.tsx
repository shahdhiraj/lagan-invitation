import { Fragment, useEffect, useRef, useState, type PointerEvent } from "react";
import { AnimatePresence, motion, useInView, useMotionValue, useScroll, useTransform } from "framer-motion";
import type { InvitationEvent, Lang, LuxeInvitation } from "./types";
import { Link } from "react-router-dom";
import { BrandMark } from "@/components/BrandMark";
import { calendarFile, downloadText } from "./ics";

/**
 * Stage 3: the scroll sections below the card, on cream paper.
 *   countdown -> letter (gold box + modal) -> scratch reveal -> families on red damask -> story timeline -> ceremonies
 * Everything visible comes from the invitation JSON. Scroll effects (word reveals, drawn ornaments, parallax photos,
 * the drifting damask, the timeline bead) are all transform or opacity, and are plain static layouts under reduced motion.
 */
export function LuxeSections({ inv, lang, reduced }: { inv: LuxeInvitation; lang: Lang; reduced: boolean }) {
  return (
    <div className="lx-paper-wrap">
      <Countdown inv={inv} lang={lang} reduced={reduced} />
      <Letter inv={inv} lang={lang} reduced={reduced} />
      <Scratch inv={inv} lang={lang} reduced={reduced} />
      <Families inv={inv} lang={lang} reduced={reduced} />
      <Story inv={inv} lang={lang} reduced={reduced} />
      <Events inv={inv} lang={lang} reduced={reduced} />
      <LuxeFooter inv={inv} lang={lang} reduced={reduced} />
    </div>
  );
}

const EASE = [0.22, 1, 0.36, 1] as const;

/** The reveal used by every block: 500ms fade and 16px rise, from a visible-safe default. */
const rise = (reduced: boolean) => ({
  initial: { opacity: 0, y: reduced ? 0 : 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.25 },
  transition: { duration: 0.5, ease: "easeOut" as const },
});

/** A heading whose words rise out of a mask one after another when it scrolls into view. */
function Words({ text, reduced }: { text: string; reduced: boolean }) {
  if (reduced) return <>{text}</>;
  return (
    <motion.span initial="hide" whileInView="show" viewport={{ once: true, amount: 0.8 }} transition={{ staggerChildren: 0.07 }} style={{ display: "inline" }}>
      {text.split(" ").map((w, i, all) => (
        // the space sits outside the inline-block: a trailing space inside one would collapse and glue the words together
        <Fragment key={i}>
          <span className="lx-word">
            <motion.span className="lx-word-in" variants={{ hide: { y: "110%" }, show: { y: 0, transition: { duration: 0.7, ease: EASE } } }}>{w}</motion.span>
          </span>
          {i < all.length - 1 ? " " : ""}
        </Fragment>
      ))}
    </motion.span>
  );
}

/** The ornament draws itself: two rules grow from the centre and the lotus is traced. */
function Ornament({ reduced }: { reduced: boolean }) {
  const line = { hide: { scaleX: reduced ? 1 : 0 }, show: { scaleX: 1, transition: { duration: 0.8, ease: EASE } } };
  const draw = { hide: { pathLength: reduced ? 1 : 0 }, show: { pathLength: 1, transition: { duration: 1.1, ease: "easeInOut" as const } } };
  return (
    <motion.div className="lx-orn" aria-hidden="true" initial="hide" whileInView="show" viewport={{ once: true, amount: 0.9 }}>
      <motion.span className="lx-orn-line lx-orn-l" variants={line} />
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
        <motion.path variants={draw} d="M12 3c3 4 3 7 0 9-3-2-3-5 0-9z" />
        <motion.path variants={draw} d="M12 12c4-2 7-1 9 1-3 2-6 2-9-1z" />
        <motion.path variants={draw} d="M12 12c-4-2-7-1-9 1 3 2 6 2 9-1z" />
      </svg>
      <motion.span className="lx-orn-line lx-orn-r" variants={line} />
    </motion.div>
  );
}

/* ------------------------------------------------------------------ countdown */
/** The wedding moment in Nepal time (UTC+5:45): the main event's start on the main date, else noon. */
function weddingTime(inv: LuxeInvitation): number {
  const ev = inv.events.find((e) => e.date_ad === inv.main.date_ad);
  const [h, m] = (ev?.start ?? "12:00").split(":").map(Number);
  const [y, mo, d] = inv.main.date_ad.split("-").map(Number);
  return Date.UTC(y, mo - 1, d, h, m) - (5 * 60 + 45) * 60000;
}

function Digit({ value, reduced }: { value: string; reduced: boolean }) {
  return (
    <span className="lx-digit">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: reduced ? 0 : "70%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: reduced ? 0 : "-70%", opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.35, ease: EASE }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function Countdown({ inv, lang, reduced }: { inv: LuxeInvitation; lang: Lang; reduced: boolean }) {
  const s = inv.copy.sections;
  const target = weddingTime(inv);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const left = Math.max(0, target - now);
  const fmt = (n: number) => new Intl.NumberFormat(lang === "ne" ? "ne-NP" : "en", { minimumIntegerDigits: 2, useGrouping: false }).format(n);
  const units: [string, string][] = [
    [fmt(Math.floor(left / 86400000)), s.days[lang]],
    [fmt(Math.floor(left / 3600000) % 24), s.hours[lang]],
    [fmt(Math.floor(left / 60000) % 60), s.minutes[lang]],
    [fmt(Math.floor(left / 1000) % 60), s.seconds[lang]],
  ];
  return (
    <section className="lx-section lx-countdown" aria-labelledby="lx-cd-h">
      <h2 id="lx-cd-h" className="lx-h2" lang={lang}><Words text={left > 0 ? s.countdownTitle[lang] : s.countdownDone[lang]} reduced={reduced} /></h2>
      <Ornament reduced={reduced} />
      {left > 0 && (
        <motion.div className="lx-cd-row" role="timer" {...rise(reduced)}>
          {units.map(([v, label]) => (
            <div key={label} className="lx-cd-unit">
              <span className="lx-cd-num" aria-label={`${v} ${label}`}>{v.split("").map((ch, i) => <Digit key={i} value={ch} reduced={reduced} />)}</span>
              <span className="lx-cd-label" lang={lang}>{label}</span>
            </div>
          ))}
        </motion.div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ letter */
function Letter({ inv, lang, reduced }: { inv: LuxeInvitation; lang: Lang; reduced: boolean }) {
  const s = inv.copy.sections;
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <section className="lx-section" aria-labelledby="lx-letter-h">
      <motion.div className="lx-letter" {...rise(reduced)}>
        <h2 id="lx-letter-h" className="lx-h2" lang={lang}><Words text={s.letterTitle[lang]} reduced={reduced} /></h2>
        <Ornament reduced={reduced} />
        <p className="lx-body" lang={lang}>{inv.letter_body[lang]}</p>
        <button type="button" className="lx-btn" onClick={() => dialog.current?.showModal()} lang={lang}>{s.readFull[lang]}</button>
      </motion.div>

      {/* A native <dialog>: focus is trapped, Esc closes it, and focus returns to the button that opened it. */}
      <dialog
        ref={dialog}
        className="lx-dialog"
        data-lenis-prevent
        aria-labelledby="lx-dialog-h"
        onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}
      >
        <div className="lx-dialog-body" lang={lang}>
          <h2 id="lx-dialog-h" className="lx-h2">{inv.copy.title[lang]}</h2>
          <p className="lx-blessing-ink" lang="ne">{inv.blessing_line[lang]}</p>
          <p className="lx-body">{inv.letter_body[lang]}</p>
          <p className="lx-body"><strong>{inv.couple.partner1.name[lang]}</strong> {inv.copy.connector[lang]} <strong>{inv.couple.partner2.name[lang]}</strong></p>
          <p className="lx-body">{inv.main.date_bs[lang]} · {inv.main.date_ad_label[lang]}<br />{inv.main.venue[lang]}</p>
          <ul className="lx-dialog-events">
            {inv.events.map((e) => (
              <li key={e.name_en}><strong>{lang === "ne" ? e.name_ne : e.name_en}</strong>: {e.start}–{e.end}, {e.venue[lang]}</li>
            ))}
          </ul>
          <button type="button" className="lx-btn" onClick={() => dialog.current?.close()}>{s.closeModal[lang]}</button>
        </div>
      </dialog>
    </section>
  );
}

/* ------------------------------------------------------------------ scratch */
const THRESHOLD = 0.55;

/** One corner flourish (top-left); the four corners are this mirrored, so it is never stretched. */
function Corner({ flip }: { flip: "tl" | "tr" | "bl" | "br" }) {
  return (
    <svg className={`lx-corner lx-corner-${flip}`} viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
      <path d="M4 60 V30 C4 14 14 4 30 4 H60" fill="none" stroke="var(--lx-gold)" strokeWidth="1.4" />
      <path d="M10 54 V32 C10 19 19 10 32 10 H54" fill="none" stroke="var(--lx-gold)" strokeWidth="0.8" opacity="0.7" />
      <g transform="translate(22 22)">
        <circle r="6" fill="var(--lx-accent)" stroke="var(--lx-gold)" strokeWidth="1" />
        <circle r="2.2" fill="var(--lx-gold)" />
        <path d="M0 -6 C3 -10 3 -14 0 -17 C-3 -14 -3 -10 0 -6Z M6 0 C10 3 14 3 17 0 C14 -3 10 -3 6 0Z M0 6 C-3 10 -3 14 0 17 C3 14 3 10 0 6Z M-6 0 C-10 -3 -14 -3 -17 0 C-14 3 -10 3 -6 0Z" fill="var(--lx-gold)" opacity="0.9" transform="scale(0.55)" />
      </g>
    </svg>
  );
}
function FloralCorners() {
  return (
    <>
      <Corner flip="tl" /><Corner flip="tr" /><Corner flip="bl" /><Corner flip="br" />
    </>
  );
}

type Flake = { x: number; y: number; vx: number; vy: number; r: number; spin: number; a: number; size: number; hue: string };

/**
 * A red foil card on a canvas. The guest drags to scratch; flecks of foil fly off the nail, the phone gives a tick of
 * haptics, and at ~55% cleared the rest fades away in 400ms and a shimmer crosses the photo. The date and photo underneath
 * are real DOM, so a screen reader reads them whether or not the foil is scratched; the "Tap to reveal" button is the
 * keyboard and reduced-motion route.
 */
function Scratch({ inv, lang, reduced }: { inv: LuxeInvitation; lang: Lang; reduced: boolean }) {
  const s = inv.copy.sections;
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const flakeCanvas = useRef<HTMLCanvasElement>(null);
  const flakes = useRef<Flake[]>([]);
  const flakeRaf = useRef(0);
  const drawing = useRef(false);
  const moves = useRef(0);
  const [revealed, setRevealed] = useState(false);
  const [gone, setGone] = useState(false);
  const photo = inv.couple.photo;
  const hint = s.scratchHint[lang];

  // paint the foil whenever the size or language changes
  useEffect(() => {
    const el = canvas.current;
    const wrap = box.current;
    if (!el || !wrap || reduced) return;
    const paint = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const { width, height } = wrap.getBoundingClientRect();
      el.width = Math.round(width * dpr);
      el.height = Math.round(height * dpr);
      const g = el.getContext("2d")!;
      g.globalCompositeOperation = "source-over";
      const grad = g.createLinearGradient(0, 0, el.width, el.height);
      grad.addColorStop(0, "#8e1417");
      grad.addColorStop(0.35, "#c3262b");
      grad.addColorStop(0.6, "#9c171c");
      grad.addColorStop(1, "#7a0f14");
      g.fillStyle = grad;
      g.fillRect(0, 0, el.width, el.height);
      // foil sparkle and a gold hairline border
      for (let i = 0; i < 900; i++) {
        g.fillStyle = `rgba(255, 226, 150, ${Math.random() * 0.12})`;
        g.fillRect(Math.random() * el.width, Math.random() * el.height, dpr * (1 + Math.random() * 2), dpr);
      }
      g.strokeStyle = "rgba(246, 220, 154, 0.8)";
      g.lineWidth = 2 * dpr;
      g.strokeRect(10 * dpr, 10 * dpr, el.width - 20 * dpr, el.height - 20 * dpr);
      g.fillStyle = "#fbe7b4";
      g.font = `${22 * dpr}px ${getComputedStyle(wrap).fontFamily}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(hint, el.width / 2, el.height / 2);
      const fc = flakeCanvas.current;
      if (fc) { fc.width = el.width; fc.height = el.height; }
    };
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [hint, reduced]);

  useEffect(() => () => cancelAnimationFrame(flakeRaf.current), []);

  /** Flecks of foil spin off the nail and fall; the loop runs only while some are alive. */
  function tickFlakes() {
    const fc = flakeCanvas.current;
    if (!fc) return;
    const g = fc.getContext("2d")!;
    g.clearRect(0, 0, fc.width, fc.height);
    flakes.current = flakes.current.filter((f) => f.a > 0.02);
    for (const f of flakes.current) {
      f.x += f.vx; f.y += f.vy; f.vy += 0.35 * (fc.width / 400); f.vx *= 0.985; f.a -= 0.022; f.r += f.spin;
      g.save();
      g.globalAlpha = Math.max(0, f.a);
      g.translate(f.x, f.y);
      g.rotate(f.r);
      g.fillStyle = f.hue;
      g.fillRect(-f.size / 2, -f.size / 3, f.size, f.size * 0.66);
      g.restore();
    }
    flakeRaf.current = flakes.current.length ? requestAnimationFrame(tickFlakes) : 0;
  }
  function emitFlakes(x: number, y: number, scale: number) {
    for (let i = 0; i < 3; i++) {
      flakes.current.push({
        x, y, vx: (Math.random() - 0.5) * 5 * scale, vy: (-1.5 - Math.random() * 3) * scale, r: Math.random() * 6, spin: (Math.random() - 0.5) * 0.4, a: 1,
        size: (3 + Math.random() * 6) * scale, hue: ["#c3262b", "#8e1417", "#f6dc9a", "#e8c36a"][Math.floor(Math.random() * 4)],
      });
    }
    if (!flakeRaf.current) flakeRaf.current = requestAnimationFrame(tickFlakes);
  }

  function cleared(): number {
    const el = canvas.current!;
    const g = el.getContext("2d")!;
    const { data } = g.getImageData(0, 0, el.width, el.height);
    let n = 0;
    let total = 0;
    for (let i = 3; i < data.length; i += 64) { // every 16th pixel
      total++;
      if (data[i] < 20) n++;
    }
    return n / total;
  }
  function reveal() {
    setRevealed(true);
    navigator.vibrate?.([18, 30, 28]);
  }
  function scratchAt(e: PointerEvent<HTMLCanvasElement>) {
    const el = canvas.current!;
    const r = el.getBoundingClientRect();
    const k = el.width / r.width;
    const g = el.getContext("2d")!;
    g.globalCompositeOperation = "destination-out";
    g.lineCap = "round";
    g.lineWidth = 46 * k;
    const x = (e.clientX - r.left) * k;
    const y = (e.clientY - r.top) * (el.height / r.height);
    g.beginPath();
    g.moveTo(x - 0.1, y);
    g.lineTo(x, y);
    g.stroke();
    if (moves.current % 2 === 0) emitFlakes(x, y, k);
    if (++moves.current % 8 === 0) navigator.vibrate?.(5);
    if (moves.current % 10 === 0 && cleared() >= THRESHOLD) reveal();
  }

  return (
    <section className="lx-section" aria-labelledby="lx-scratch-h">
      <h2 id="lx-scratch-h" className="lx-h2" lang={lang}><Words text={s.scratchTitle[lang]} reduced={reduced} /></h2>
      <Ornament reduced={reduced} />
      <motion.div ref={box} className="lx-scratch" {...rise(reduced)}>
        <div className="lx-photo">
          {photo && <motion.img src={photo} alt="" draggable={false} animate={{ scale: revealed ? 1 : 1.08 }} transition={{ duration: 1.4, ease: EASE }} />}
          <FloralCorners />
          {revealed && !reduced && <span className="lx-shimmer" aria-hidden="true" />}
        </div>
        {reduced && !gone && (
          <motion.div
            aria-hidden="true"
            className="lx-foil lx-foil-static"
            animate={{ opacity: revealed ? 0 : 1 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            onAnimationComplete={() => revealed && setGone(true)}
          >
            <span>{s.revealBtn[lang]}</span>
          </motion.div>
        )}
        {!reduced && !gone && (
          <>
            <motion.canvas
              ref={canvas}
              aria-hidden="true"
              className="lx-foil"
              animate={{ opacity: revealed ? 0 : 1 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              onAnimationComplete={() => revealed && setGone(true)}
              onPointerDown={(e) => { drawing.current = true; e.currentTarget.setPointerCapture(e.pointerId); scratchAt(e); }}
              onPointerMove={(e) => drawing.current && scratchAt(e)}
              onPointerUp={() => { drawing.current = false; }}
              onPointerCancel={() => { drawing.current = false; }}
            />
            <canvas ref={flakeCanvas} aria-hidden="true" className="lx-flakes" />
          </>
        )}
      </motion.div>
      <p className="lx-date-under" lang={lang}>
        <b>{inv.main.date_bs[lang]}</b>
        {inv.main.date_ad_label[lang]}
      </p>
      {!revealed && (
        <button type="button" className={reduced ? "lx-btn" : "lx-btn lx-btn-quiet"} onClick={reveal} lang={lang}>
          {s.revealBtn[lang]}
        </button>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ families */
function Families({ inv, lang, reduced }: { inv: LuxeInvitation; lang: Lang; reduced: boolean }) {
  const s = inv.copy.sections;
  const ref = useRef<HTMLElement>(null);
  // the damask drifts at a different speed from the page, which gives the block depth
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const bgY = useTransform(scrollYProgress, [0, 1], reduced ? ["0%", "0%"] : ["-9%", "9%"]);
  return (
    <section ref={ref} className="lx-families" aria-labelledby="lx-fam-h">
      <motion.div className="lx-fam-bg" style={{ y: bgY }} aria-hidden="true" />
      <h2 id="lx-fam-h" className="lx-h2 lx-h2-light" lang={lang}><Words text={s.familiesTitle[lang]} reduced={reduced} /></h2>
      <div className="lx-fam-grid">
        <motion.div className="lx-fam-block" {...rise(reduced)}>
          <p className="lx-fam-name" lang={lang}>{inv.couple.partner1.name[lang]}</p>
          <p lang={lang}>{inv.couple.family.side1[lang]}</p>
        </motion.div>
        <motion.div className="lx-medallion" aria-hidden="true" initial={{ opacity: 0, scale: reduced ? 1 : 0.6, rotate: reduced ? 0 : -40 }} whileInView={{ opacity: 1, scale: 1, rotate: 0 }} viewport={{ once: true, amount: 0.8 }} transition={{ duration: 0.9, ease: EASE }}>
          <svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="none" stroke="currentColor" strokeWidth="1.2" /><circle cx="24" cy="24" r="17" fill="none" stroke="currentColor" strokeWidth="0.7" strokeDasharray="2 2.5" /><path d="M24 11c4 5 4 9 0 12-4-3-4-7 0-12zm0 12c5-3 9-2 12 1-4 3-8 3-12-1zm0 0c-5-3-9-2-12 1 4 3 8 3 12-1z" fill="currentColor" /></svg>
        </motion.div>
        <motion.div className="lx-fam-block" {...rise(reduced)}>
          <p className="lx-fam-name" lang={lang}>{inv.couple.partner2.name[lang]}</p>
          <p lang={lang}>{inv.couple.family.side2[lang]}</p>
        </motion.div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ story */
function StoryCard({ it, lang, reduced, i }: { it: LuxeInvitation["story"][number]; lang: Lang; reduced: boolean; i: number }) {
  const ref = useRef<HTMLElement>(null);
  // the photo drifts inside its frame as the card crosses the screen
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const imgY = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [-14, 14]);
  return (
    <motion.article ref={ref} className="lx-story-card" {...rise(reduced)} transition={{ duration: 0.5, delay: i * 0.12, ease: "easeOut" }}>
      <motion.span className="lx-thread" aria-hidden="true" initial={{ scaleX: reduced ? 1 : 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true, amount: 0.6 }} transition={{ duration: 0.7, ease: EASE }} />
      {it.photo && (
        <div className="lx-story-photo">
          <motion.img src={it.photo} alt="" draggable={false} style={{ y: imgY }} />
        </div>
      )}
      <div>
        <p className="lx-year">{it.year}</p>
        <p lang={lang}>{it.text[lang]}</p>
      </div>
    </motion.article>
  );
}

function Story({ inv, lang, reduced }: { inv: LuxeInvitation; lang: Lang; reduced: boolean }) {
  const s = inv.copy.sections;
  const ref = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 60%"] });
  const railH = useMotionValue(0);
  // the bead and the gold fill follow scroll with transform only
  const y = useTransform([scrollYProgress, railH], ([p, h]) => (p as number) * (h as number));
  const fill = useTransform(scrollYProgress, [0, 1], [0, 1]);

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const ro = new ResizeObserver(() => railH.set(el.getBoundingClientRect().height));
    ro.observe(el);
    return () => ro.disconnect();
  }, [railH]);

  if (!inv.story.length) return null;
  return (
    <section className="lx-section" aria-labelledby="lx-story-h">
      <h2 id="lx-story-h" className="lx-h2" lang={lang}><Words text={s.storyTitle[lang]} reduced={reduced} /></h2>
      <Ornament reduced={reduced} />
      <div ref={ref} className="lx-story">
        <div ref={rail} className="lx-rail" aria-hidden="true">
          <motion.span className="lx-rail-fill" style={{ scaleY: reduced ? 1 : fill }} />
          <motion.span className="lx-bead" style={{ y: reduced ? 0 : y }} />
        </div>
        {inv.story.map((it, i) => <StoryCard key={it.year} it={it} lang={lang} reduced={reduced} i={i} />)}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ events */
/** A ceremony card: it tilts toward a mouse pointer with a moving highlight, and can be added to the guest's calendar. */
function EventCard({ e, inv, lang, reduced, i }: { e: InvitationEvent; inv: LuxeInvitation; lang: Lang; reduced: boolean; i: number }) {
  const s = inv.copy.sections;
  const tilt = useRef<HTMLDivElement>(null);
  const inView = useInView(tilt, { once: true, amount: 0.3 });
  function move(ev: PointerEvent<HTMLDivElement>) {
    const el = tilt.current;
    if (!el || reduced || ev.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = (ev.clientX - r.left) / r.width;
    const y = (ev.clientY - r.top) / r.height;
    el.style.setProperty("--ry", `${((x - 0.5) * 7).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${((0.5 - y) * 5).toFixed(2)}deg`);
    el.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
  }
  function rest() {
    tilt.current?.style.setProperty("--rx", "0deg");
    tilt.current?.style.setProperty("--ry", "0deg");
  }
  return (
    <motion.article
      className="lx-event"
      initial={{ opacity: 0, x: reduced ? 0 : i % 2 ? 48 : -48 }}
      animate={inView ? { opacity: 1, x: 0 } : undefined}
      transition={{ duration: 0.7, ease: EASE }}
    >
      <div ref={tilt} className="lx-event-tilt" onPointerMove={move} onPointerLeave={rest}>
        <h3 className="lx-event-name" lang="en">{e.name_en}</h3>
        <p className="lx-event-ne" lang="ne">{e.name_ne}</p>
        <p className="mt-2"><span lang="ne" className="lx-ne">{e.date_bs}</span> · {e.date_ad}</p>
        <p>{e.start} – {e.end}</p>
        <p className="mt-1" lang={lang}>{e.venue[lang]}</p>
        <p className="lx-muted" lang={lang}>{s.dressCode[lang]}: {e.dress_hint[lang]}</p>
        <div className="lx-event-actions">
          <a href={e.map_url} target="_blank" rel="noopener noreferrer" className="lx-maplink" lang={lang}>{s.viewOnMap[lang]}</a>
          <button type="button" className="lx-maplink lx-linkbtn" lang={lang} onClick={() => downloadText(`${inv.slug}-${e.name_en.toLowerCase()}.ics`, calendarFile(inv, e, lang), "text/calendar")}>
            {s.addToCalendar[lang]}
          </button>
        </div>
      </div>
    </motion.article>
  );
}

function Events({ inv, lang, reduced }: { inv: LuxeInvitation; lang: Lang; reduced: boolean }) {
  const s = inv.copy.sections;
  return (
    <section className="lx-section" aria-labelledby="lx-events-h">
      <h2 id="lx-events-h" className="lx-h2" lang={lang}><Words text={s.eventsTitle[lang]} reduced={reduced} /></h2>
      <Ornament reduced={reduced} />
      {inv.events.map((e, i) => <EventCard key={e.name_en} e={e} inv={inv} lang={lang} reduced={reduced} i={i} />)}
    </section>
  );
}

/* ------------------------------------------------------------------ footer */
/**
 * The ending: a damask sign-off with the couple's names and date, ways to pass the invitation on, the music credit the
 * track's licence requires (shown here whether or not it is playing), and the way to make one.
 */
function LuxeFooter({ inv, lang, reduced }: { inv: LuxeInvitation; lang: Lang; reduced: boolean }) {
  const s = inv.copy.sections;
  const [copied, setCopied] = useState(false);
  const names = `${inv.couple.partner1.name[lang]} & ${inv.couple.partner2.name[lang]}`;

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: names, url });
        return;
      } catch {
        /* cancelled: fall through to copying the link */
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      /* clipboard blocked */
    }
  }

  return (
    <footer className="lx-footer">
      <div className="lx-fam-bg" aria-hidden="true" />
      <motion.div className="lx-footer-inner" {...rise(reduced)}>
        <Ornament reduced={reduced} />
        <p className="lx-signoff" lang={lang}>{s.signOff[lang]}</p>
        <p className="lx-footer-names" lang={lang}>{names}</p>
        <p className="lx-footer-date" lang={lang}>{inv.main.date_bs[lang]} · {inv.main.date_ad_label[lang]}</p>
        <div className="lx-footer-actions">
          <button type="button" className="lx-btn lx-btn-light" onClick={share} lang={lang} aria-live="polite">
            <svg className="lx-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 13v6h14v-6" /></svg>
            {copied ? s.copied[lang] : s.shareLabel[lang]}
          </button>
          <button type="button" className="lx-btn lx-btn-ghost-light" lang={lang} onClick={() => window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" })}>
            <svg className="lx-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" /></svg>
            {s.backToTop[lang]}
          </button>
        </div>
        {inv.music && <p className="lx-footer-credit" lang={lang}>{inv.music.credit[lang]}</p>}
        <Link to={`/${lang}/invitations`} className="lx-madewith" lang={lang}>
          <BrandMark size={22} />
          <span>{s.madeWith[lang]} · <u>{s.makeYours[lang]}</u></span>
        </Link>
      </motion.div>
    </footer>
  );
}
