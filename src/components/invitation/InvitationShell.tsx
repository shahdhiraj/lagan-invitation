/* eslint-disable react-refresh/only-export-components -- exports a hook or helper next to its components on purpose */
/**
 * The page frame every template shares: the filters, the film grain, a discreet way back to the gallery, and the optional
 * soundtrack. It reads nothing about the wedding except whether sound was asked for. In `embed` mode (the editor's live
 * preview frame) the navigation is hidden.
 */
import { createContext, useContext, useMemo, useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useLang } from "@/lib/useLang";
import { stationeryPath } from "@/lib/stationeryPaths";
import { SvgDefs } from "../materials/SvgDefs";
import { PetalRain, type PetalHandle } from "../fx/PetalRain";
import { useMusic } from "@/components/luxe/useMusic";
import { SOURCES } from "../motion/motionConfig";
import type { WeddingData } from "@/data/weddingData";
import type { TemplateSlug } from "@/data/templateRegistry";
import "@/styles/stationery.css";
import "@/styles/stationery-fx.css";

type ShellApi = {
  startSound: () => void;
  embed: boolean;
  music: { available: boolean; playing: boolean; toggle: () => void };
  /** the celebration effects every template shares */
  fx: { petalBurst: () => void };
};
const NOOP = () => {};
const ShellContext = createContext<ShellApi>({ startSound: NOOP, embed: false, music: { available: false, playing: false, toggle: NOOP }, fx: { petalBurst: NOOP } });
export const useShell = () => useContext(ShellContext);

const MUSIC = [...SOURCES.music];
/** the Radha-Krishna templates: the existing bansuri is offered (muted until asked), and nothing floats over the artwork */
/** the two Nepali templates: the bansuri is offered (off until the guest asks), and no particles are drawn */
const NEPAL_SLUGS = new Set<string>(["royal-parchment-scroll", "royal-narsingha", "royal-heritage-scroll", "royal-peacock-scroll"]);
const RK_SLUGS = new Set<string>(["eternal-divine-love", "vrindavan-darshan", "melody-of-love", "sacred-manuscript", "seven-sacred-promises"]);
/** templates whose artwork carries the title as drawn lettering, without a heading element: the page gets a visually hidden one */
const NO_HEADING = new Set<string>(["love-letters", "royal-mandala", "eternal-divine-love", "vrindavan-darshan", "melody-of-love", "sacred-manuscript", "seven-sacred-promises"]);

export function InvitationShell({ slug, data, embed = false, chrome = true, children }: { slug: TemplateSlug; data: WeddingData; embed?: boolean; /** false when the template draws its own header */ chrome?: boolean; children: ReactNode }) {
  const lang = useLang() ?? "en";
  // the bansuri template is the flute: it always has its music (the guest can switch it off); the others only if the host asked for sound
  const wantsSound = data.sound || slug === "bansuri-raag" || slug === "royal-peacock-classic" || RK_SLUGS.has(slug) || NEPAL_SLUGS.has(slug);
  const music = useMusic(wantsSound ? MUSIC : undefined, false);
  const petals = useRef<PetalHandle>(null);
  const api = useMemo<ShellApi>(
    () => ({
      startSound: wantsSound ? music.start : NOOP,
      embed,
      music: { available: music.available, playing: music.playing, toggle: music.toggle },
      fx: { petalBurst: () => petals.current?.burst() },
    }),
    [wantsSound, music.start, music.available, music.playing, music.toggle, embed],
  );
  return (
    <ShellContext value={api}>
      <div className="st-root" data-template={slug} lang="hi">
        <SvgDefs />
        {/* Royal Peacock Wedding is built from two supplied pictures and CSS alone: no generated particles over them */}
        {!embed && slug !== "royal-peacock-classic" && !RK_SLUGS.has(slug) && !NEPAL_SLUGS.has(slug) && <PetalRain ref={petals} slug={slug} />}
        {!embed && chrome && (
          <nav className="st-nav" aria-label="Invitation controls">
            <Link to={stationeryPath(lang)} className="st-nav-btn">
              <span aria-hidden="true">←</span> Templates
            </Link>
            {music.available && (
              <button type="button" className="st-nav-btn" onClick={music.toggle} aria-pressed={music.playing} aria-label={music.playing ? "संगीत बंद करें" : "संगीत चालू करें"}>
                ♪ {music.playing ? "On" : "Off"}
              </button>
            )}
          </nav>
        )}
        {/* the page's main landmark; display: contents, so it adds no box and changes no layout */}
        <main style={{ display: "contents" }}>
          {NO_HEADING.has(slug) && (
            <h1 className="sr-only">
              {data.heading} · {data.groom.shortName} {data.nepal ? "र" : "एवं"} {data.bride.shortName}
            </h1>
          )}
          {children}
        </main>
        <div className="st-grain" aria-hidden="true" />
      </div>
    </ShellContext>
  );
}
