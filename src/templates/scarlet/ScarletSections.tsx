/**
 * The pieces of stationery that follow the envelope in Scarlet Love Letters. Each one is its own physical object on the velvet:
 * an ivory sheet, a pair of cards, a parchment scroll that unfurls, a handwritten letter, a contact card, the closing letter.
 * All words come from WeddingData; nothing is typed in here except labels.
 */
import { useState, type CSSProperties, type ReactNode } from "react";
import type { WeddingData, Person } from "@/data/weddingData";
import { telHref } from "@/data/weddingData";
import { DateReveal } from "@/components/fx/DateReveal";
import { SevenVows } from "@/components/fx/SevenVows";
import { RealisticPaper, type PaperTone } from "@/components/materials/RealisticPaper";
import { TexturedSurface } from "@/components/materials/TexturedSurface";
import { WaxSeal } from "@/components/materials/WaxSeal";
import { POINTER } from "@/components/motion/motionConfig";
import { ParallaxLayer } from "@/components/motion/ParallaxLayer";
import { GoldFoilReveal, InkReveal, LineReveal, MaskReveal, TextReveal, WordReveal } from "@/components/motion/reveals";
import { ScrollScene } from "@/components/motion/ScrollScene";
import { useReducedMotion } from "@/components/motion/useReducedMotion";

const firstWord = (n: string) => n.split(" ")[0];

/* ---------- the backdrop ---------- */

/** Photographed velvet under studio light, with a vignette; fixed, drifting a little more slowly than the page. */
export function VelvetBackground() {
  return (
    <div className="sc-bg" aria-hidden="true">
      <ParallaxLayer className="sc-bg-velvet" depth={0.15} pointer={POINTER.background} fixed>
        <TexturedSurface />
      </ParallaxLayer>
      <ParallaxLayer className="sc-bg-light" depth={0.2} pointer={20} fixed />
      <div className="sc-bg-vignette" />
    </div>
  );
}

/**
 * A section that arrives like paper laid down: it rises and turns flat as it enters. Elements marked data-enter come in
 * together (data-from="left"|"right" slides a card in from the side). Each paper's cast shadow develops with it.
 */
export function ParallaxScene({ children, id, className, label }: { children: ReactNode; id?: string; className?: string; label?: string }) {
  return (
    <ScrollScene
      as="section"
      className={`sc-scene ${className ?? ""}`}
      build={({ gsap, q }) => {
        q("[data-enter]").forEach((el) => {
          const from = el.dataset.from;
          const trigger = { trigger: el, start: "top 86%", once: true };
          gsap.from(el, { x: from === "left" ? -30 : from === "right" ? 30 : 0, y: from ? 0 : 44, rotate: from === "left" ? -2 : from === "right" ? 2 : 0, rotateX: from ? 0 : 4, opacity: 0, duration: 0.85, ease: "power3.out", scrollTrigger: trigger });
          const shadow = el.querySelector(".st-paper-shadow");
          if (shadow) gsap.from(shadow, { opacity: 0, duration: 1.2, ease: "power2.out", scrollTrigger: trigger });
        });
      }}
      id={id}
      aria-label={label}
    >
      {children}
    </ScrollScene>
  );
}

/* ---------- paper ---------- */

/** Handmade paper with a fine gold rule just inside its edge. */
export function InvitationPaper({ children, tone = "ivory", rotate = 0, className, style }: { children: ReactNode; tone?: PaperTone; rotate?: number; className?: string; style?: CSSProperties }) {
  return (
    <RealisticPaper tone={tone} rotate={rotate} className={`sc-ip ${className ?? ""}`} style={style}>
      <span className="sc-ip-frame" aria-hidden="true" />
      {children}
    </RealisticPaper>
  );
}

export function PaperCard({ children, rotate = 0, className }: { children: ReactNode; rotate?: number; className?: string }) {
  return (
    <RealisticPaper tone="ivory" rotate={rotate} className={`sc-card-paper ${className ?? ""}`} shadow={1.1}>
      <span className="sc-ip-frame" aria-hidden="true" />
      {children}
    </RealisticPaper>
  );
}

const Rule = ({ diamond = true }: { diamond?: boolean }) => (
  <span className={`sc-rule ${diamond ? "sc-rule-d" : ""}`} aria-hidden="true" />
);

/* ---------- the card inside the envelope ---------- */

/** The first page carries no date: it is kept for the reveal further down (see DateReveal). */
export function InvitationCardFace({ data, revealed }: { data: WeddingData; revealed: boolean }) {
  return (
    <InvitationPaper className="sc-face-card" rotate={0}>
      <div className="sc-cf">
        <InkReveal as="p" className="sc-cf-inv st-deva-display" trigger={revealed}>
          {data.invocation}
        </InkReveal>
        <Rule />
        <MaskReveal as="p" className="sc-cf-title" lines={[data.heading]} trigger={revealed} delay={0.12} step={0} />
        <MaskReveal as="p" className="sc-cf-name st-deva-display" lines={[data.groom.name]} trigger={revealed} delay={0.5} />
        <InkReveal as="p" className="sc-cf-conn st-deva-text" trigger={revealed} delay={0.72}>
          <span aria-hidden="true" className="sc-cf-line" /> संग <span aria-hidden="true" className="sc-cf-line" />
        </InkReveal>
        <MaskReveal as="p" className="sc-cf-name st-deva-display" lines={[data.bride.name]} trigger={revealed} delay={0.94} />
        <Rule />
        <InkReveal as="p" className="sc-cf-event st-deva-text" trigger={revealed} delay={1.2}>
          विवाह समारोह
        </InkReveal>
      </div>
    </InvitationPaper>
  );
}

/* ---------- Sacred opening and the formal invitation ---------- */

export function SacredOpening({ data }: { data: WeddingData }) {
  return (
    <ParallaxScene id="invitation" label="गणेश वंदना" className="sc-sacred">
      <div data-enter>
        <InvitationPaper className="sc-sheet" rotate={-0.25}>
          <div className="sc-sheet-body">
            <InkReveal as="p" className="sc-invocation st-deva-display">{data.invocation}</InkReveal>
            <Rule />
            <div className="sc-mantra st-deva-display" lang="sa">
              {data.mantra.map((l, i) => (
                <InkReveal key={i} as="p" delay={0.2 + i * 0.3} lang="sa">{l}</InkReveal>
              ))}
            </div>
            <GoldFoilReveal as="h2" className="sc-big-title st-deva-display" delay={0.4}>{data.heading}</GoldFoilReveal>
            <Rule />
          </div>
        </InvitationPaper>
      </div>
    </ParallaxScene>
  );
}

export function FormalInvitation({ data }: { data: WeddingData }) {
  return (
    <ParallaxScene className="sc-formal" label={data.introTitle}>
      <div data-enter>
        <InvitationPaper tone="cream" className="sc-sheet sc-sheet-formal" rotate={0.3}>
          <div className="sc-sheet-body">
            <MaskReveal as="h2" className="sc-h2 st-deva-display" lines={[data.introTitle]} />
            <Rule diamond={false} />
            <p className="sc-salutation st-deva-text">{data.salutation}</p>
            <LineReveal text={data.introBody} className="sc-body st-deva-text" step={0.16} />
          </div>
        </InvitationPaper>
      </div>
    </ParallaxScene>
  );
}

/* ---------- Bride and groom ---------- */

function Side({ person, label, relation, from }: { person: Person; label: string; relation: string; from: "left" | "right" }) {
  return (
    <div data-enter data-from={from} className="sc-side">
      <PaperCard rotate={from === "left" ? -0.5 : 0.5}>
        <div className="sc-side-body">
          <p className="sc-eyebrow st-deva-text">{label}</p>
          <MaskReveal as="h3" className="sc-side-name st-deva-display" lines={[person.name]} />
          <TextReveal as="p" className="sc-side-parents st-deva-text" delay={0.35}>
            {relation} – {person.father} एवं {person.mother}
          </TextReveal>
          <Rule diamond={false} />
          <InkReveal as="address" className="sc-side-address st-deva-text" delay={0.7}>
            {person.address.map((l, i) => (
              <span key={i}>{l}</span>
            ))}
          </InkReveal>
        </div>
      </PaperCard>
    </div>
  );
}

export function FamilyCards({ data }: { data: WeddingData }) {
  return (
    <ParallaxScene id="families" label="वर और वधू" className="sc-families">
      <div className="sc-pair">
        <Side person={data.groom} label="वर" relation="सुपुत्र" from="left" />
        <Side person={data.bride} label="वधू" relation="सुपुत्री" from="right" />
      </div>
    </ParallaxScene>
  );
}

/* ---------- the date reveal and the seven vows: dark stages laid between the papers ---------- */

export function DateScene({ data }: { data: WeddingData }) {
  return (
    <div id="date" className="sc-fx">
      <DateReveal data={data} />
    </div>
  );
}

export function VowsScene() {
  return (
    <div id="vows" className="sc-fx">
      <SevenVows />
    </div>
  );
}

/* ---------- Mangalik ceremonies: the parchment unfurls ---------- */

/**
 * A parchment scroll that is let out as you scroll to it: the sheet opens from the middle, a roll travels with each edge and
 * its texture turns as it goes, and the shadow follows the shape. The dates and titles come up once it is mostly open.
 * On a phone the scroll opens downward instead (a horizontal sheet would be too narrow to read).
 */
export function ParchmentTimeline({ data }: { data: WeddingData }) {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const shown = open || reduced;
  return (
    <ScrollScene
      className="sc-unfurl"
      build={({ gsap, q, root }) => {
        const scroll = q("[data-scroll]")[0];
        gsap.fromTo(scroll, { "--u": 0 }, {
          "--u": 1,
          ease: "none",
          scrollTrigger: { trigger: root, start: "top 90%", end: "top 40%", scrub: 0.8, onUpdate: (self) => { if (self.progress > 0.6) setOpen(true); } },
        });
      }}
    >
      <div className="sc-scroll" data-scroll style={reduced ? ({ ["--u" as string]: 1 } as CSSProperties) : undefined}>
        <div className="sc-scroll-paper">
          <RealisticPaper tone="parchment" deckle shadow={0} className="sc-parch">
            <ol className="sc-events" data-open={shown ? "" : undefined}>
              {data.events.map((e, i) => (
                <li key={e.id} style={{ ["--i" as string]: i } as CSSProperties}>
                  <InkReveal as="p" className="sc-ev-date st-deva-display" trigger={shown} delay={0.15 + i * 0.22}>
                    <time dateTime={e.iso}>{e.dateLabel}</time>
                  </InkReveal>
                  <span className="sc-ev-sep" aria-hidden="true" />
                  <MaskReveal as="p" className="sc-ev-title st-deva-display" lines={[e.title]} trigger={shown} delay={0.3 + i * 0.22} />
                </li>
              ))}
            </ol>
          </RealisticPaper>
        </div>
        <i className="sc-roll sc-roll-a" aria-hidden="true" />
        <i className="sc-roll sc-roll-b" aria-hidden="true" />
      </div>
    </ScrollScene>
  );
}

export function CeremonySchedule({ data }: { data: WeddingData }) {
  return (
    <section id="ceremonies" className="sc-ceremonies" aria-labelledby="sc-cer-h">
      <div className="sc-heading-on-velvet">
        <TextReveal as="h2" className="sc-h2-light st-deva-display">
          <span id="sc-cer-h">मांगलिक कार्यक्रम</span>
        </TextReveal>
        <span className="sc-gold-line" aria-hidden="true" />
      </div>
      <ParchmentTimeline data={data} />
    </section>
  );
}

/* ---------- Baraat departure: a handwritten-style letter ---------- */

export function BaraatLetter({ data }: { data: WeddingData }) {
  const b = data.baraat;
  const full = data.events.find((e) => e.dateLabel.includes(b.date))?.dateLabel ?? b.date;
  return (
    <ParallaxScene className="sc-baraat" label="बारात प्रस्थान">
      <div data-enter>
        <InvitationPaper tone="cream" className="sc-letter" rotate={-0.4}>
          <div className="sc-letter-body">
            <MaskReveal as="h2" className="sc-h2 st-deva-display" lines={["बारात प्रस्थान"]} />
            <Rule diamond={false} />
            <InkReveal as="p" className="sc-baraat-date st-deva-text" delay={0.2}>
              <time>{full}</time>
            </InkReveal>
            <MaskReveal as="p" className="sc-baraat-time st-deva-display" lines={[b.departure]} delay={0.35} />
            <InkReveal as="p" className="sc-baraat-route st-deva-text" delay={0.7}>
              {b.from} से
            </InkReveal>
            <InkReveal as="p" className="sc-baraat-route sc-baraat-dest st-deva-display" delay={0.9}>
              {b.destination} के लिए
            </InkReveal>
          </div>
        </InvitationPaper>
      </div>
    </ParallaxScene>
  );
}

/* ---------- Contact and location ---------- */

const PhoneIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 4h3l1.5 4-2 1.5a11 11 0 0 0 5 5l1.5-2 4 1.5v3a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z" />
  </svg>
);

export function ContactDetails({ data }: { data: WeddingData }) {
  return (
    <ParallaxScene id="location" label="संपर्क एवं स्थान" className="sc-contact">
      <div data-enter>
        <InvitationPaper className="sc-contact-card" rotate={0.25}>
          <div className="sc-contact-body">
            <MaskReveal as="h2" className="sc-h2 st-deva-display" lines={["संपर्क एवं स्थान"]} />
            <Rule diamond={false} />
            <div className="sc-contact-cols">
              <div className="sc-contact-person">
                <p className="sc-eyebrow st-deva-text">संपर्क</p>
                <p className="sc-contact-name st-deva-display">{data.contact.name}</p>
                <a className="sc-call" href={telHref(data.contact.mobile)} lang="hi">
                  <PhoneIcon />
                  <span>{data.contact.mobile}</span>
                </a>
              </div>
              <div className="sc-contact-places st-deva-text">
                <div>
                  <p className="sc-eyebrow">प्रस्थान स्थल</p>
                  <p className="sc-place st-deva-display">{data.baraat.from}</p>
                  <address>
                    {data.groom.address.map((l, i) => (
                      <span key={i}>{l}</span>
                    ))}
                  </address>
                </div>
                <div>
                  <p className="sc-eyebrow">गंतव्य</p>
                  <p className="sc-place st-deva-display">{data.baraat.destination}</p>
                  <address>
                    {data.bride.address.map((l, i) => (
                      <span key={i}>{l}</span>
                    ))}
                  </address>
                </div>
              </div>
            </div>
          </div>
        </InvitationPaper>
      </div>
    </ParallaxScene>
  );
}

/* ---------- Closing blessing ---------- */

export function ClosingBlessing({ data, onReplay, onClose, onShare, status, canClose }: { data: WeddingData; onReplay: () => void; onClose: () => void; onShare: () => void; status: string; canClose: boolean }) {
  return (
    <ParallaxScene id="blessing" label="आशीर्वाद" className="sc-closing">
      <div data-enter>
        <InvitationPaper className="sc-final" rotate={-0.2}>
          <div className="sc-final-body">
            <WordReveal text={data.closingMessage} className="sc-body sc-final-msg st-deva-display" step={0.05} />
            <GoldFoilReveal as="p" className="sc-blessing st-deva-display" delay={0.3}>{data.closingBlessing}</GoldFoilReveal>
            <TextReveal as="p" className="sc-final-names st-deva-display" delay={0.4}>
              {firstWord(data.groom.shortName)} एवं {firstWord(data.bride.shortName)}
            </TextReveal>
            <div className="sc-final-seal">
              <WaxSeal initials={data.sealInitials} monogram="gold" size="clamp(84px, 22vw, 118px)" seed={7} />
            </div>
          </div>
        </InvitationPaper>
      </div>
      <div className="sc-actions" role="group" aria-label="निमंत्रण">
        <button type="button" className="sc-btn" onClick={onReplay}>
          Replay Invitation
        </button>
        <button type="button" className="sc-btn" onClick={onClose} disabled={!canClose}>
          Close Letter
        </button>
        <button type="button" className="sc-btn" onClick={onShare}>
          Share Invitation
        </button>
      </div>
      <p className="sc-status st-latin" role="status" aria-live="polite">
        {status}
      </p>
    </ParallaxScene>
  );
}

