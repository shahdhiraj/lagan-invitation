/**
 * The invitation's content blocks. They only read `WeddingData` (nothing is written inside a template) and take their
 * colours from CSS variables set by the paper or ground they sit on, so one block serves all five templates.
 * No time is shown for any ceremony: none was provided.
 */
import type { ReactNode } from "react";
import type { WeddingData, Person } from "@/data/weddingData";
import { telHref } from "@/data/weddingData";
import { useLang } from "@/lib/useLang";
import { DateReveal } from "../fx/DateReveal";
import { GoldEmboss } from "../materials/GoldEmboss";
import { InkReveal, MaskReveal, TextReveal, WordReveal } from "../motion/reveals";

export function WeddingHeading({ data, size = "lg" }: { data: WeddingData; size?: "md" | "lg" }) {
  return (
    <header className="st-sec st-heading" data-size={size}>
      <InkReveal as="p" className="st-invocation st-deva-display">
        {data.invocation}
      </InkReveal>
      <MaskReveal as="h1" className="st-title st-deva-display" lines={[data.heading]} delay={0.1} />
    </header>
  );
}

export function GaneshMantra({ data }: { data: WeddingData }) {
  return (
    <div className="st-sec st-mantra" lang="sa">
      {data.mantra.map((line, i) => (
        <InkReveal key={i} as="p" delay={i * 0.25} className="st-deva-display" lang="sa">
          {line}
        </InkReveal>
      ))}
    </div>
  );
}

export function IntroMessage({ data }: { data: WeddingData }) {
  return (
    <section className="st-sec st-intro" aria-label={data.introTitle}>
      <TextReveal as="h2" className="st-h2 st-deva-display">
        {data.introTitle}
      </TextReveal>
      <p className="st-salutation st-deva-text">{data.salutation}</p>
      <WordReveal text={data.introBody} className="st-body st-deva-text" step={0.03} />
    </section>
  );
}

/** The two names, in the arrangement the template asks for. */
export function CoupleNames({ data, layout = "stack", connector = "संग" }: { data: WeddingData; layout?: "stack" | "inline"; connector?: string }) {
  const lang = useLang();
  // the word between the two names follows the page language
  const word = lang === "en" ? "&" : lang === "ne" ? "सङ्ग" : connector;
  return (
    <div className="st-sec st-couple" data-layout={layout}>
      <MaskReveal as="p" lines={[data.groom.shortName]} className="st-name st-deva-display" />
      <TextReveal as="p" className="st-connector st-deva-text" delay={0.15}>
        {word}
      </TextReveal>
      <MaskReveal as="p" lines={[data.bride.shortName]} className="st-name st-deva-display" delay={0.2} />
    </div>
  );
}

function Family({ person, role, side }: { person: Person; role: string; side: string }) {
  return (
    <article className="st-family">
      <p className="st-eyebrow st-deva-text">{side}</p>
      <GoldEmboss as="h3" className="st-family-name st-deva-display">
        {person.name}
      </GoldEmboss>
      <dl className="st-dl st-deva-text">
        <div>
          <dt>पिता</dt>
          <dd>{person.father}</dd>
        </div>
        <div>
          <dt>माता</dt>
          <dd>{person.mother}</dd>
        </div>
      </dl>
      <p className="st-eyebrow st-deva-text">{role}</p>
      <address className="st-address st-deva-text">
        {person.address.map((l, i) => (
          <span key={i}>{l}</span>
        ))}
      </address>
    </article>
  );
}

export function FamilyDetails({ data, only }: { data: WeddingData; only?: "groom" | "bride" }) {
  return (
    <section className="st-sec st-families" aria-label="परिवार" data-only={only}>
      {only !== "bride" && <Family person={data.groom} side="वर पक्ष" role="निवास" />}
      {only !== "groom" && <Family person={data.bride} side="वधू पक्ष" role="निवास" />}
    </section>
  );
}

export function CeremonyTimeline({ data }: { data: WeddingData }) {
  return (
    <section className="st-sec st-ceremonies" aria-labelledby="st-cer-h">
      <TextReveal as="h2" className="st-h2 st-deva-display" >
        <span id="st-cer-h">मांगलिक कार्यक्रम</span>
      </TextReveal>
      <ol className="st-timeline">
        {data.events.map((e, i) => (
          <li key={e.id}>
            <InkReveal as="p" delay={i * 0.12} className="st-date st-deva-text">
              <time dateTime={e.iso}>{e.dateLabel}</time>
            </InkReveal>
            <MaskReveal as="p" lines={[e.title]} className="st-event st-deva-display" delay={i * 0.12 + 0.08} />
          </li>
        ))}
      </ol>
    </section>
  );
}

export function BaraatDetails({ data }: { data: WeddingData }) {
  const b = data.baraat;
  return (
    <section className="st-sec st-baraat" aria-labelledby="st-bar-h">
      <TextReveal as="h2" className="st-h2 st-deva-display">
        <span id="st-bar-h">बारात प्रस्थान</span>
      </TextReveal>
      <InkReveal as="p" className="st-baraat-time st-deva-display">
        {b.departure}
      </InkReveal>
      <dl className="st-dl st-deva-text st-route">
        <div>
          <dt>तिथि</dt>
          <dd>{b.date}</dd>
        </div>
        <div>
          <dt>प्रस्थान स्थल</dt>
          <dd>{b.from}</dd>
        </div>
        <div>
          <dt>गंतव्य</dt>
          <dd>{b.destination}</dd>
        </div>
      </dl>
    </section>
  );
}

/** Only the destination and addresses the family gave are shown: no venue is invented and there is no map pin. */
export function LocationAndContact({ data }: { data: WeddingData }) {
  return (
    <section className="st-sec st-location" aria-labelledby="st-loc-h">
      <TextReveal as="h2" className="st-h2 st-deva-display">
        <span id="st-loc-h">स्थान एवं संपर्क</span>
      </TextReveal>
      <p className="st-eyebrow st-deva-text">गंतव्य</p>
      <p className="st-venue st-deva-display">{data.baraat.destination}</p>
      <address className="st-address st-deva-text">
        {data.bride.address.map((l, i) => (
          <span key={i}>{l}</span>
        ))}
      </address>
      <ContactAction data={data} />
    </section>
  );
}

export function ContactAction({ data }: { data: WeddingData }) {
  return (
    <div className="st-contact st-deva-text">
      <p className="st-eyebrow">संपर्क</p>
      <p className="st-contact-name">{data.contact.name}</p>
      <a className="st-call" href={telHref(data.contact.mobile)} lang="hi">
        <span aria-hidden="true">☎</span> {data.contact.mobile}
      </a>
    </div>
  );
}

export function InvitationClosing({ data }: { data: WeddingData }) {
  return (
    <footer className="st-sec st-closing">
      <WordReveal text={data.closingMessage} className="st-body st-deva-text" step={0.04} />
      <GoldEmboss as="p" className="st-blessing st-deva-display">
        {data.closingBlessing}
      </GoldEmboss>
    </footer>
  );
}

/** Every block in reading order: the full letter. */
export function InvitationDocument({ data, className, reveal = false }: { data: WeddingData; className?: string; /** lay the date-reveal stage between the names and the families */ reveal?: boolean }): ReactNode {
  return (
    <div className={`st-doc ${className ?? ""}`}>
      <WeddingHeading data={data} />
      <GaneshMantra data={data} />
      <span className="st-rule" aria-hidden="true" />
      <IntroMessage data={data} />
      <CoupleNames data={data} />
      {reveal && <DateReveal data={data} className="st-doc-fx" />}
      <span className="st-rule" aria-hidden="true" />
      <FamilyDetails data={data} />
      <span className="st-rule" aria-hidden="true" />
      <CeremonyTimeline data={data} />
      <span className="st-rule" aria-hidden="true" />
      <BaraatDetails data={data} />
      <span className="st-rule" aria-hidden="true" />
      <LocationAndContact data={data} />
      <span className="st-rule" aria-hidden="true" />
      <InvitationClosing data={data} />
    </div>
  );
}
