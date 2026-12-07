import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { fmt, getDict } from "@/i18n";

gsap.registerPlugin(ScrollTrigger);
import { formatAd, formatBs } from "@/lib/bsdate";
import { pick, pickTriplet } from "@/lib/format";
import { calendarUrl, nepalTimeToEpoch } from "@/lib/invite-format";
import { getVendor } from "@/lib/repo";
import { useAsyncData } from "@/lib/useAsyncData";
import type { Invitation, InviteDesign, Locale } from "@/lib/types";
import { BackToTop } from "@/components/BackToTop";
import { BrandMark } from "@/components/BrandMark";
import { LangToggle } from "@/components/LangToggle";
import { ShareButton } from "@/components/ShareButton";
import { ArrangementsBand } from "./ArrangementsBand";
import { CeremoniesSection, type CeremonyView } from "./CeremoniesSection";
import { CouplePair } from "./CouplePair";
import { DateSection } from "./DateSection";
import { HeroSection } from "./HeroSection";
import { PatraSection } from "./PatraSection";
import { SacredVows } from "./SacredVows";
import { StoryTimeline } from "./StoryTimeline";
import { ART } from "./designs";
import { DESIGNS, themeStyle, type SectionOrderPreset } from "./designs/meta";
import { InviteShell } from "./InviteShell";
import { TravelSection } from "./CeremonyDetails";
import { Memories } from "./Memories";
import { Petals } from "./Petals";
import { RsvpSection } from "./RsvpForm";
import { WeddingVideo } from "./WeddingVideo";
import { PhotoStrip } from "./PhotoStrip";
import { useMusic } from "./useMusic";
import { MARKETPLACE_ENABLED } from "@/lib/features";
import { MusicToggle } from "./MusicToggle";

type SectionKey =
  | "patra"
  | "couple"
  | "story"
  | "date"
  | "vows"
  | "ceremonies"
  | "memories"
  | "video"
  | "travel"
  | "rsvp"
  | "wall";

const SECTION_ORDERS: Record<SectionOrderPreset, SectionKey[]> = {
  classic: ["patra", "couple", "story", "date", "vows", "ceremonies", "memories", "video", "travel", "rsvp", "wall"],
  "story-first": ["story", "couple", "patra", "date", "ceremonies", "memories", "vows", "wall", "video", "travel", "rsvp"],
  "schedule-first": ["patra", "date", "ceremonies", "couple", "story", "memories", "video", "vows", "travel", "rsvp", "wall"],
};

const MUSIC_SOURCES = ["/audio/bansuri.mp3", "/audio/bansuri.ogg"] as const;

/** Fills in venue name, address and coordinates from Lagan when a ceremony is at a listed venue. */
async function resolveCeremonies(inv: Invitation, lang: Locale): Promise<CeremonyView[]> {
  return Promise.all(
    inv.ceremonies.map(async (c) => {
      const base = { ...c, venue: pick(c, "venue", lang), address: pick(c, "address", lang) };
      if (!c.vendor_slug) return base;
      const detail = await getVendor(c.vendor_slug);
      if (!detail) return base;
      const v = detail.vendor;
      return {
        ...base,
        venue: pick(v, "business_name", lang),
        address: pick(v, "address", lang),
        lat: v.lat,
        lng: v.lng,
        href: MARKETPLACE_ENABLED ? `/${lang}/v/${v.slug}` : undefined,
      };
    }),
  );
}

type Dict = ReturnType<typeof getDict>;

/**
 * Full guest invitation across all 17 designs, supporting English / Nepali / Hindi,
 * per-template full-page card formats across every section, reliable viewport reveals,
 * Nimtto-style GSAP/3D animations, custom section toggles, and traditional Mangal Dhun music.
 */
export function InvitationView({
  inv, lang, design, preview = false,
}: { inv: Invitation; lang: Locale; design: InviteDesign; preview?: boolean }) {
  const d = getDict(lang);
  const t = d.invite;
  const meta = DESIGNS[design];
  const { Gate, Emblem, Divider, Ambient } = ART[design];
  const text = d.invitations.designs[design];
  const other: Locale = lang === "en" ? "ne" : "en";
  const show = inv.sections ?? {};

  const resolved = useAsyncData(() => resolveCeremonies(inv, lang), [inv, lang]);
  const ceremonies: CeremonyView[] =
    resolved.status === "ready"
      ? resolved.data
      : inv.ceremonies.map((c) => ({ ...c, venue: pick(c, "venue", lang), address: pick(c, "address", lang) }));

  useEffect(() => {
    if (resolved.status === "ready" && typeof window !== "undefined") {
      const id = window.setTimeout(() => ScrollTrigger.refresh(), 120);
      return () => window.clearTimeout(id);
    }
  }, [resolved.status, design, lang]);

  const stageRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLSpanElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const [gateOpen, setGateOpen] = useState(false);

  const main = ceremonies.find((c) => c.key === inv.main_ceremony) ?? ceremonies[0];
  const one = pick(inv, "partner_one", lang);
  const two = pick(inv, "partner_two", lang);
  const cName = (key: string, l: Locale = lang) => getDict(l).ceremonies[key as keyof Dict["ceremonies"]] ?? key;
  const names = `${one} ${t.and} ${two}`;
  const otherNames = `${pick(inv, "partner_one", other)} ${getDict(other).invite.and} ${pick(inv, "partner_two", other)}`;
  const paper = `inv-paper inv-paper-${meta.paper}`;
  const musicEnabled = show.showMusic !== false;
  const music = useMusic(MUSIC_SOURCES, musicEnabled);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    ScrollTrigger.config({ ignoreMobileResize: true });

    const lenis = new Lenis({
      lerp: 0.088,
      smoothWheel: true,
      wheelMultiplier: 0.92,
      anchors: true,
    });
    lenisRef.current = lenis;
    if (!gateOpen) lenis.stop();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (window as any).__lenis = lenis;

    lenis.on("scroll", ScrollTrigger.update);
    const ticker = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(ticker);
    gsap.ticker.lagSmoothing(0);

    return () => {
      lenisRef.current = null;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      delete (window as any).__lenis;
      gsap.ticker.remove(ticker);
      lenis.destroy();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lenis = lenisRef.current;

    if (lenis) {
      if (gateOpen) {
        lenis.start();
        lenis.resize();
      } else {
        lenis.stop();
      }
    }

    if (reduced || !gateOpen) return;

    const stage = stageRef.current;
    if (!stage) return;

    const ctx = gsap.context(() => {
      if (progressBarRef.current) {
        gsap.fromTo(
          progressBarRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: "none",
            scrollTrigger: {
              trigger: stage,
              start: "top top",
              end: "bottom bottom",
              scrub: 0.25,
            },
          },
        );
      }

      const imgs = stage.querySelectorAll<HTMLElement>(".inv-parallax-img");
      imgs.forEach((img) => {
        gsap.fromTo(
          img,
          { yPercent: -5 },
          {
            yPercent: 5,
            ease: "none",
            scrollTrigger: {
              trigger: img.parentElement ?? img,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.6,
            },
          },
        );
      });
    }, stage);

    const refreshId = window.setTimeout(() => {
      lenisRef.current?.resize();
      ScrollTrigger.refresh();
    }, 120);

    return () => {
      window.clearTimeout(refreshId);
      ctx.revert();
    };
  }, [gateOpen, design, lang, resolved.status]);

  const closingNote = pickTriplet(lang, inv.closing_note_en, inv.closing_note_ne, inv.closing_note_hi);
  const muhurta = pickTriplet(lang, inv.muhurta_en, inv.muhurta_ne, inv.muhurta_hi);
  const sectionOrder = SECTION_ORDERS[meta.layout.order];

  const renderSection = (section: SectionKey): ReactNode => {
    switch (section) {
      case "patra":
        return show.showPatra !== false ? (
          <PatraSection
            key="patra"
            inv={inv}
            lang={lang}
            format={meta.layout.patra}
            paper={paper}
            Emblem={Emblem}
            Divider={Divider}
            labels={{
              patraTitle: t.patraTitle,
              dear: t.dear,
              muhurtaLabel: t.muhurtaLabel,
              wardrobeLabel: t.wardrobeLabel,
              hospitalityLabel: t.hospitalityLabel,
            }}
          />
        ) : null;

      case "couple":
        return show.showCouplePair !== false ? (
          <CouplePair
            key="couple"
            inv={inv}
            lang={lang}
            format={meta.layout.couple}
            paper={paper}
            labels={{
              title: t.coupleTitle,
              brideLabel: t.brideLabel,
              groomLabel: t.groomLabel,
              daughterOf: t.daughterOf,
              sonOf: t.sonOf,
              connector: lang === "en" ? "&" : lang === "hi" ? "एवं" : "तथा",
              eldersTitle: t.eldersTitle,
            }}
          />
        ) : null;

      case "story":
        return show.showStory !== false && inv.story && inv.story.length > 0 ? (
          <StoryTimeline
            key="story"
            chapters={inv.story}
            lang={lang}
            paper={paper}
            format={meta.layout.story}
            labels={{ title: t.storyTitle, subtitle: t.storySubtitle }}
          />
        ) : null;

      case "date":
        return show.showDateSection !== false && main ? (
          <DateSection
            key="date"
            iso={main.date}
            time={main.time}
            targetEpoch={nepalTimeToEpoch(main.date, main.time)}
            ceremonyName={main.title_en ? pickTriplet(lang, main.title_en, main.title_ne, main.title_hi) : cName(main.key)}
            venue={`${main.venue}, ${main.address}`}
            calendarHref={calendarUrl({
              title: `${cName(main.key)} · ${pick(inv, "partner_one", "en")} & ${pick(inv, "partner_two", "en")}`,
              iso: main.date,
              time: main.time,
              location: `${main.venue}, ${main.address}`,
            })}
            shareTitle={names}
            lang={lang}
            paper={paper}
            revealStyle={meta.dateReveal}
            format={meta.layout.date}
            muhurta={muhurta}
            confetti={meta.confetti}
            labels={{
              sectionTitle: t.auspiciousDayTitle,
              kicker: t.auspiciousDayKicker,
              revealHint: t.dateReveal[meta.dateReveal].hint,
              revealLabel: t.dateReveal[meta.dateReveal].label,
              countdownTitle: t.untilMomentTitle,
              days: t.days,
              hours: t.hours,
              minutes: t.minutes,
              seconds: t.seconds,
              today: t.today,
              over: t.over,
              addToCalendar: t.addToCalendar,
              share: t.sendInvite,
              copied: t.copied,
              muhurtaLabel: t.muhurtaLabel,
            }}
          />
        ) : null;

      case "vows":
        return show.showSaptapadi !== false && inv.saptapadi && inv.saptapadi.length > 0 ? (
          <SacredVows
            key="vows"
            vows={inv.saptapadi}
            lang={lang}
            format={meta.layout.vows}
            paper={paper}
            labels={{ title: t.vowsTitle, subtitle: t.vowsSubtitle }}
          />
        ) : null;

      case "ceremonies":
        return show.showCeremonies !== false ? (
          <CeremoniesSection
            key="ceremonies"
            inv={inv}
            ceremonies={ceremonies}
            lang={lang}
            otherLang={other}
            meta={meta}
            paper={paper}
            labels={{
              title: t.ceremoniesTitle,
              subtitle: text.note,
              dayPlan: t.dayPlan,
              dress: t.dress,
              inDays: t.inDays,
              inOneDay: t.inOneDay,
              today: t.today,
              map: t.map,
              viewMap: t.viewMap,
              addToCalendar: t.addToCalendar,
              venueOnLagan: t.venueOnLagan,
              ritualLabel: t.ritualLabel,
              feastLabel: t.feastLabel,
              spotlightLabel: t.spotlightLabel,
              valetLabel: t.valetLabel,
              musicEnsembleLabel: t.musicEnsembleLabel,
              seatingLabel: t.seatingLabel,
            }}
          />
        ) : null;

      case "memories":
        return show.showMemories !== false && inv.memories && inv.memories.length > 0 ? (
          <div key="memories" className="w-full">
            <Memories
              memories={inv.memories}
              lang={lang}
              shape={meta.cardShape}
              labels={{ title: t.memoriesTitle, body: t.memoriesBody, open: t.openPhoto, prev: t.prevPhoto, next: t.nextPhoto, close: t.closePhoto, of: t.photoOf, credits: t.photoCredits, goTo: t.goToPhoto, yearRail: t.yearRail, filmstrip: t.filmstrip, showPhoto: t.showPhoto, story: t.story }}
            />
          </div>
        ) : null;

      case "video":
        return show.showVideo !== false && inv.video ? (
          <WeddingVideo
            key="video"
            video={inv.video}
            inv={inv}
            otherNames={otherNames}
            meta={meta}
            lang={lang}
            shape={meta.cardShape}
            paper={paper}
            format={meta.layout.video}
            labels={{
              title: t.videoTitle || "Wedding Film",
              body: t.videoBody || "A glimpse into our celebration and memories.",
              play: t.videoPlay || "Play film",
              pause: t.videoPause || "Pause film",
              mute: t.videoMute || "Mute sound",
              unmute: t.videoUnmute || "Unmute sound",
              shubhaVivah: t.shubhaVivah,
              blessings: t.blessings,
              andLabel: lang === "en" ? "&" : t.and,
            }}
          />
        ) : null;

      case "travel":
        return show.showTravel !== false ? (
          <div key="travel" className="space-y-12 sm:space-y-16">
            {inv.arrangements && inv.arrangements.length > 0 && (
              <ArrangementsBand
                arrangements={inv.arrangements}
                lang={lang}
                paper={paper}
                labels={{ title: t.arrangementsTitle, subtitle: t.arrangementsSubtitle }}
              />
            )}
            {inv.travel && (
              <TravelSection
                howText={pickTriplet(lang, inv.travel.how_en, inv.travel.how_ne, inv.travel.how_hi)}
                stays={inv.travel.stays}
                contacts={inv.travel.contacts}
                lang={lang}
                format={meta.layout.travel}
                paper={paper}
                labels={{ title: t.travelTitle, how: t.gettingThere, stay: t.whereToStay, questions: t.questions, call: t.call, whatsapp: t.whatsapp, map: t.map }}
              />
            )}
          </div>
        ) : null;

      case "rsvp":
        return show.showRsvp !== false ? (
          <RsvpSection
            key="rsvp"
            inv={inv}
            slug={preview ? `preview-${design}` : inv.slug}
            lang={lang}
            preview={preview}
            paper={paper}
            format={meta.layout.rsvp}
            Divider={Divider}
            rsvpBy={inv.rsvp_by ?? ""}
            rsvpByLabel={inv.rsvp_by ? `${formatBs(inv.rsvp_by, lang)} (${formatAd(inv.rsvp_by, lang)})` : ""}
            ceremonies={ceremonies.map((c) => ({
              key: c.key,
              label: c.title_en ? pickTriplet(lang, c.title_en, c.title_ne, c.title_hi) : cName(c.key),
            }))}
            extraLabels={{
              wardrobeLabel: t.wardrobeLabel,
              hospitalityLabel: t.hospitalityLabel,
              muhurtaLabel: t.muhurtaLabel,
            }}
            labels={{
              rsvpTitle: t.rsvpTitle, rsvpBy: t.rsvpBy, rsvpClosed: t.rsvpClosed, name: t.name, phone: t.phone, phoneHint: t.phoneHint,
              attending: t.attending, yes: t.yes, no: t.no, guests: t.guests, which: t.which, message: t.message,
              submit: t.submit, sending: t.sending, thanksYes: t.thanksYes, thanksNo: t.thanksNo,
              repliedBefore: t.repliedBefore, replyAgain: t.replyAgain, errName: t.errName, errPhone: t.errPhone,
              errCeremony: t.errCeremony, errClosed: t.errClosed, errGeneric: t.errGeneric, previewNote: t.previewNote,
            }}
          />
        ) : null;

      case "wall":
        return show.showPhotoWall !== false && inv.memories && inv.memories.length > 0 ? (
          <PhotoStrip
            key="wall"
            photos={inv.memories}
            lang={lang}
            shape={meta.cardShape}
            labels={{
              title: t.ourPhotosTitle || "Our Moments",
              body: t.ourPhotosBody || "More moments from our journey together.",
              prev: t.prevPhoto,
              next: t.nextPhoto,
              open: t.openPhoto,
              close: t.closePhoto,
              goTo: t.goToPhoto,
              of: t.photoOf,
              credits: t.photoCredits,
            }}
          />
        ) : null;
    }
  };

  return (
    <div data-invite={design} style={themeStyle(design)}>
      <InviteShell
        slug={preview ? `preview-${design}` : inv.slug}
        lang={lang}
        design={design}
        persist={!preview}
        onOpen={() => musicEnabled && music.start()}
        onOpenStateChange={setGateOpen}
        names={names}
        labels={{ shubhaVivah: t.shubhaVivah, youAreInvited: t.youAreInvited, dear: t.dear, openCta: text.cta, skip: t.skip }}
        langToggle={<LangToggle lang={lang} variant="invite" />}
        musicToggle={musicEnabled ? <MusicToggle playing={music.playing} onToggle={music.toggle} lang={lang} labelText={t.musicLabel} /> : undefined}
        art={<Gate names={names} />}
      >
        <div ref={stageRef} className={`inv-stage min-h-dvh text-ink ${preview ? "pb-28 [--inv-bottom-bar:61px]" : "pb-16"}`}>
          <span ref={progressBarRef} className="inv-scroll-progress" aria-hidden="true" />
          {Ambient && <Ambient />}
          {gateOpen && (
            <Petals
              loop
              fixed
              count={22}
              colors={meta.confetti.colors}
              shape={meta.confetti.shape}
              zClass="z-[5]"
            />
          )}

          {/* Top Floating Sticky Controls */}
          <div className="pointer-events-none sticky top-0 z-30 mx-auto flex max-w-[1400px] items-center justify-end gap-2 px-4 pb-1 pt-3 sm:px-6 lg:px-10 [&>*]:pointer-events-auto">
            <LangToggle lang={lang} variant="invite" />
            {musicEnabled && (
              <MusicToggle playing={music.playing} onToggle={music.toggle} lang={lang} labelText={t.musicLabel} />
            )}
          </div>

          <main className="relative z-10 w-full space-y-14 sm:space-y-20">
            {/* 1. Template-Specific Full-Page Hero Format (names & blessings spotlight, dates hidden) */}
            <HeroSection
              inv={inv}
              lang={lang}
              otherLang={other}
              meta={meta}
              paper={paper}
              Emblem={Emblem}
              Divider={Divider}
              otherNames={otherNames}
              labels={{
                shubhaVivah: t.shubhaVivah,
                blessings: t.blessings,
                requestPresence: t.requestPresence,
                scrollHint: t.scrollHint,
                and: t.and,
                wardrobeLabel: t.wardrobeLabel,
                hospitalityLabel: t.hospitalityLabel,
                ceremoniesCta: t.navCeremonies,
                rsvpCta: t.navRsvp,
              }}
            />

            {/* 2–12. Template-Tailored Full-Page Sections */}
            {sectionOrder.map(renderSection)}

            {/* 13. Full-Page Closing Blessings Band & Footer */}
            <div className="mx-auto max-w-5xl px-4">
              <footer className="flex flex-col items-center gap-6 pb-4 pt-4 text-center text-on-stage">
                {show.showGiftNote !== false && closingNote && (
                  <div className="inv-facts w-full max-w-3xl rounded-2xl px-7 py-8 text-center text-ink">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-trim-ink">{t.giftNoteTitle}</p>
                    <p className="mt-2 font-display text-2xl leading-relaxed text-brand">{closingNote}</p>
                    {inv.hashtag && (
                      <span className="mt-3 inline-block rounded-full border border-trim/50 bg-surface px-4 py-1 text-xs font-semibold tracking-wider text-brand">
                        {inv.hashtag}
                      </span>
                    )}
                  </div>
                )}

                <Divider className="h-5 w-48 opacity-90" />
                <p className="inv-gold-foil font-display text-[clamp(34px,7vw,54px)] leading-tight">{names}</p>
                {main && (
                  <p className="-mt-2 text-[15px] text-on-stage/85">
                    {formatBs(main.date, lang)} · {formatAd(main.date, lang)}
                  </p>
                )}
                <div className="mt-1 flex flex-wrap items-center justify-center gap-2.5">
                  <ShareButton title={names} label={t.share} copiedLabel={t.copied} />
                  <BackToTop label={t.backToTop} />
                </div>
                <Link
                  to={`/${lang}/invitations`}
                  className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full border border-trim/50 bg-stage-deep/55 px-4 text-sm text-on-stage transition-colors hover:border-trim hover:bg-stage-deep/85"
                >
                  <BrandMark size={22} />
                  <span>{t.madeWith} · <span className="underline underline-offset-4">{t.makeYours}</span></span>
                </Link>
                {musicEnabled && (
                  <p className="mt-1 text-[11px] text-on-stage/60">
                    Music: Indian Folk Classical Flute Music by MayankSingh33 (CC BY-SA 4.0)
                  </p>
                )}
              </footer>
            </div>
          </main>

          {preview && (
            <div className="fixed inset-x-0 bottom-0 z-40 border-t border-trim/60 bg-stage-deep/95 px-3 py-2 backdrop-blur">
              <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 text-on-stage">
                <Link to={`/${lang}/invitations#designs`} className="inline-flex min-h-11 items-center text-[15px] underline-offset-4 hover:underline">
                  ← {d.invitations.allDesigns}
                </Link>
                <p className="hidden text-sm text-on-stage/85 sm:block">{fmt(d.invitations.previewing, { name: text.name }, lang)}</p>
                <Link
                  to={`/${lang}/dashboard/client?tab=templates&view=designs&slug=${inv.slug}`}
                  className="inline-flex min-h-11 items-center rounded-full border border-trim bg-on-stage px-4 text-[15px] font-medium text-stage hover:opacity-90"
                >
                  {d.invitations.useDesign}
                </Link>
              </div>
            </div>
          )}
        </div>
      </InviteShell>
    </div>
  );
}
