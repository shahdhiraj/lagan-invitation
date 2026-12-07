import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useSpring, useTransform, type Variants } from "framer-motion";
import type { Lang, LuxeInvitation as Invitation } from "./types";
import { LuxeGate } from "./LuxeGate";
import { LuxeSections } from "./LuxeSections";
import { LuxeReel } from "./LuxeReel";
import { useSmoothScroll } from "./useSmoothScroll";
import { useMusic } from "./useMusic";
import { isLiteMode, prefersReducedMotion } from "./motionPrefs";
import "./luxe.css";

/**
 * Plays a luxe invitation from its JSON: the gate (Stage 1), the card (Stage 2) and the sections below (Stage 3).
 * Everything visible comes from `inv`; `backHref` is where the close control goes.
 */
export function LuxeInvitation({ inv, initialLang, backHref, cinematic = false }: { inv: Invitation; initialLang?: Lang; backHref: string; cinematic?: boolean }) {
  const [lang, setLang] = useState<Lang>(initialLang ?? inv.language_default);
  const [gate, setGate] = useState(true);
  const [revealed, setRevealed] = useState(false);
  const [reduced] = useState(prefersReducedMotion);
  const music = useMusic(inv.music?.src, !isLiteMode());
  const heading = useRef<HTMLHeadingElement>(null);
  useSmoothScroll(!gate && !cinematic, reduced);

  // a hairline at the top that fills as the invitation is read, and a card that drifts up and softens as it is left behind
  const { scrollY, scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.3 });
  const cardY = useTransform(scrollY, [0, 640], [0, reduced ? 0 : -70]);
  const cardO = useTransform(scrollY, [0, 520], [1, reduced ? 1 : 0.15]);
  const c = inv.copy;
  const p = inv.theme.palette;

  // no scrolling until the gate has finished
  useEffect(() => {
    const el = document.documentElement;
    const prev = el.style.overflow;
    if (gate) el.style.overflow = "hidden";
    return () => { el.style.overflow = prev; };
  }, [gate]);

  const vars = {
    "--lx-stage-a": p.stage[0], "--lx-stage-b": p.stage[1], "--lx-gold": p.gold, "--lx-gold-soft": p.goldSoft,
    "--lx-on-stage": p.onStage, "--lx-paper": p.paper, "--lx-ink": p.ink, "--lx-accent": p.accent,
    "--lx-display": inv.theme.fonts.display, "--lx-devanagari": inv.theme.fonts.devanagari, "--lx-body": inv.theme.fonts.body,
    "--lx-damask": inv.theme.layers.damask ? `url("${inv.theme.layers.damask}")` : "none",
  } as CSSProperties;

  const show: Variants = {
    hide: { opacity: 0, y: reduced ? 0 : 16 },
    show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } },
  };
  const group: Variants = { hide: {}, show: { transition: { staggerChildren: 0.12 } } };
  const other: Lang = lang === "en" ? "ne" : "en";

  return (
    <div className="lx-root" style={vars} lang={lang}>
      <div className="lx-controls" style={cinematic ? { display: "none" } : undefined}>
        <Link to={backHref} className="lx-ctl" aria-label={c.close[lang]}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </Link>
        <div className="flex gap-2">
          <button type="button" className="lx-ctl" onClick={() => setLang(other)} lang={other}>{c.languageToggle[lang]}</button>
          {music.available && !gate && (
            <button type="button" className="lx-ctl" onClick={music.toggle} aria-pressed={music.playing} aria-label={music.playing ? c.musicOn[lang] : c.musicOff[lang]}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M9 18V6l10-2v12" />
                <circle cx="7" cy="18" r="2" />
                <circle cx="17" cy="16" r="2" />
                {!music.playing && <path d="M4 4l16 16" />}
              </svg>
              {music.playing && <span className="lx-eq" aria-hidden="true"><i /><i /><i /></span>}
            </button>
          )}
        </div>
      </div>

      {!gate && !cinematic && (
        <div className="lx-progress" role="progressbar" aria-label={c.sections.scrollProgress[lang]} aria-valuemin={0} aria-valuemax={100}>
          <motion.span className="lx-progress-fill" style={{ scaleX: progress }} />
        </div>
      )}

      {gate && (
        <LuxeGate
          inv={inv}
          lang={lang}
          cinematic={cinematic}
          pace={cinematic ? 1.3 : 1}
          onOpen={(withMusic) => withMusic && music.start()}
          onReveal={() => setRevealed(true)}
          onDone={() => {
            setGate(false);
            requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
          }}
        />
      )}

      <main style={{ display: "contents" }}>
      {/* Stage 2: the card */}
      <section className="lx-card" aria-labelledby="lx-title">
        <motion.div className="lx-card-shell" style={{ y: cardY, opacity: cardO }}>
        <motion.div className="lx-card-inner" variants={group} initial="hide" animate={revealed ? "show" : "hide"} style={cinematic ? { visibility: "hidden" } : undefined}>
          <motion.p variants={show} className="lx-blessing" lang="ne">{inv.blessing_line[lang]}</motion.p>
          <motion.div variants={show} className="lx-rule" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24"><path d="M12 3c3 4 3 7 0 9-3-2-3-5 0-9zm0 9c4-2 7-1 9 1-3 2-6 2-9-1zm0 0c-4-2-7-1-9 1 3 2 6 2 9-1z" fill="currentColor" /></svg>
          </motion.div>
          <motion.h1 variants={show} id="lx-title" ref={heading} tabIndex={-1} className="lx-title outline-none" lang={lang}>{c.title[lang]}</motion.h1>
          <motion.p variants={show} className="lx-name mt-5" lang={lang}>{inv.couple.partner1.name[lang]}</motion.p>
          <motion.p variants={show} className="lx-connector" lang={lang}>{c.connector[lang]}</motion.p>
          <motion.p variants={show} className="lx-name" lang={lang}>{inv.couple.partner2.name[lang]}</motion.p>
          <motion.p variants={show} className="lx-date" lang={lang}>
            <b lang={lang}>{inv.main.date_bs[lang]}</b>
            {inv.main.date_ad_label[lang]}
          </motion.p>
          <motion.p variants={show} className="lx-venue" lang={lang}>{inv.main.venue[lang]}</motion.p>
        </motion.div>
        </motion.div>
        {!gate && !cinematic && (
          <motion.div className="lx-cue" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6, duration: 0.6 }} aria-hidden="true">
            {c.scrollCue[lang]}
            <svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" /></svg>
          </motion.div>
        )}
        {inv.music && music.playing && !cinematic && <p className="lx-credit">{inv.music.credit[lang]}</p>}
      </section>

      {/* the doors open again, scrubbed by scroll */}
      {!cinematic && <LuxeReel inv={inv} lang={lang} reduced={reduced} />}

      {/* Stage 3: letter, scratch reveal, families, story, ceremonies */}
      <LuxeSections inv={inv} lang={lang} reduced={reduced} />
      </main>
    </div>
  );
}
