/**
 * The nine scenes of Royal Peacock Wedding. Each is plain content: it knows its words (all from WeddingData) and when each
 * piece reveals (the delays follow the scene timings in the brief), and it takes its size from the `--s-*` typography tokens, so
 * the same component sits on the painted parchment, on a phone's parchment panel and in Reading Mode. Nothing here draws a heading
 * or the Ganesh mantra: both are part of the supplied artwork and are only described in text for screen readers.
 */
import { createContext, useContext } from "react";
import { dateOnly, mainEvent, telHref, type WeddingData } from "@/data/weddingData";
import { baraatDateLabel, firstNames, parentsLine, type SceneId } from "./config";
import { GoldSeparator, HindiTextReveal, InkReveal, LineReveal, MaskReveal } from "./reveal";

export type RpActions = { replay: () => void; read: () => void; share: () => void; status: string };
const ActionsCtx = createContext<RpActions>({ replay: () => {}, read: () => {}, share: () => {}, status: "" });
export const ActionsProvider = ActionsCtx.Provider;

/** the picture already carries the heading and the mantra: screen readers get them as text, sighted visitors see no second copy */
function GaneshIntroScene({ data }: { data: WeddingData }) {
  return (
    <div className="rp-sr">
      <h1>{data.heading}</h1>
      <p>{data.invocation}</p>
      {data.mantra.map((l, i) => (
        <p key={i} lang="sa">
          {l}
        </p>
      ))}
    </div>
  );
}

/** the date is not written here: the date reveal that follows shows it */
function CoupleIntroduction({ data }: { data: WeddingData }) {
  return (
    <div className="rp-scene rp-couple">
      <GoldSeparator delay={0} />
      <MaskReveal as="h2" className="rp-name" lines={[data.groom.name]} delay={0.8} />
      <InkReveal className="rp-conn" delay={1.8}>
        संग
      </InkReveal>
      <MaskReveal as="h2" className="rp-name" lines={[data.bride.name]} delay={2.4} />
    </div>
  );
}

function FormalInvitation({ data }: { data: WeddingData }) {
  return (
    <div className="rp-scene rp-formal">
      <MaskReveal as="h2" className="rp-head" lines={[data.introTitle]} delay={0} />
      <InkReveal className="rp-greet" delay={0.7}>
        {data.salutation}
      </InkReveal>
      <LineReveal className="rp-para" text={data.introBody} delay={1.2} step={0.2} />
    </div>
  );
}

function Family({ data, who }: { data: WeddingData; who: "groom" | "bride" }) {
  const p = who === "groom" ? data.groom : data.bride;
  return (
    <div className="rp-scene rp-family">
      <MaskReveal as="h2" className="rp-label" lines={[who === "groom" ? "वर परिचय" : "वधू परिचय"]} delay={0} />
      <InkReveal as="h3" className="rp-name" delay={0.6}>
        {p.name}
      </InkReveal>
      <GoldSeparator delay={1.3} />
      <HindiTextReveal className="rp-parent" text={parentsLine(p, who === "groom" ? "सुपुत्र" : "सुपुत्री")} effect="ink" delay={1.8} />
      <address className="rp-addr">
        {p.address.map((l, i) => (
          <InkReveal key={i} as="span" className="rp-addr-line" delay={2.4 + i * 0.45}>
            {l}
          </InkReveal>
        ))}
      </address>
    </div>
  );
}

function CeremonySchedule({ data }: { data: WeddingData }) {
  return (
    <div className="rp-scene rp-program">
      <MaskReveal as="h2" className="rp-head" lines={["मांगलिक कार्यक्रम"]} delay={0} />
      <GoldSeparator delay={0.5} />
      <ol className="rp-sched">
        {data.events.map((e, i) => (
          <li key={e.id} data-main={e.id === "vivah" ? "" : undefined}>
            <InkReveal as="p" className="rp-ev-date" delay={1 + i * 1.5}>
              <time dateTime={e.iso}>{e.dateLabel}</time>
            </InkReveal>
            <span className="rp-ev-sep" aria-hidden="true" />
            <InkReveal as="p" className="rp-ev-title" delay={1.6 + i * 1.5}>
              {e.title}
            </InkReveal>
          </li>
        ))}
      </ol>
    </div>
  );
}

function BaraatDetails({ data }: { data: WeddingData }) {
  const b = data.baraat;
  return (
    <div className="rp-scene rp-baraat">
      <MaskReveal as="h2" className="rp-head" lines={["बारात प्रस्थान"]} delay={0} />
      <InkReveal className="rp-date" delay={0.8}>
        {baraatDateLabel(data)}
      </InkReveal>
      <InkReveal as="p" className="rp-time" delay={1.6}>
        {b.departure}
      </InkReveal>
      <GoldSeparator delay={2.4} />
      <InkReveal className="rp-parent" delay={2.9}>
        {b.from} से
      </InkReveal>
      <InkReveal className="rp-parent rp-dest" delay={3.5}>
        {b.destination} के लिए
      </InkReveal>
    </div>
  );
}

function ContactScene({ data }: { data: WeddingData }) {
  return (
    <div className="rp-scene rp-contact">
      <MaskReveal as="h2" className="rp-head" lines={["संपर्क सूत्र"]} delay={0} />
      <GoldSeparator delay={0.5} />
      <InkReveal className="rp-parent" delay={0.9}>
        {data.contact.name}
      </InkReveal>
      <InkReveal className="rp-phone" delay={1.5}>
        <span lang="hi">{data.contact.mobile}</span>
      </InkReveal>
      <InkReveal as="div" className="rp-call-wrap" delay={2.2}>
        <a className="rp-call" href={telHref(data.contact.mobile)}>
          संपर्क करें
        </a>
      </InkReveal>
    </div>
  );
}

function BlessingScene({ data }: { data: WeddingData }) {
  const { replay, read, share, status } = useContext(ActionsCtx);
  const ev = mainEvent(data);
  return (
    <div className="rp-scene rp-blessing">
      <LineReveal className="rp-para rp-msg" text={data.closingMessage} delay={0} step={0.4} />
      <InkReveal className="rp-bless" delay={1.7}>
        {data.closingBlessing}
      </InkReveal>
      <GoldSeparator delay={2.5} />
      <MaskReveal as="h2" className="rp-name" lines={[firstNames(data)]} delay={2.9} />
      <InkReveal className="rp-date" delay={3.7}>
        {ev ? dateOnly(ev.dateLabel) : ""}
      </InkReveal>
      <InkReveal as="div" className="rp-actions" delay={4.4}>
        <button type="button" className="rp-btn" onClick={replay}>
          पुनः देखें
        </button>
        <button type="button" className="rp-btn" onClick={share}>
          निमंत्रण साझा करें
        </button>
        <button type="button" className="rp-btn" onClick={read}>
          पूरा निमंत्रण पढ़ें
        </button>
      </InkReveal>
      <p className="rp-status" role="status" aria-live="polite">
        {status}
      </p>
    </div>
  );
}

export function SceneContent({ id, data }: { id: SceneId; data: WeddingData }) {
  switch (id) {
    case "date":
    case "vows":
      return null; // drawn as a night scene over the stage (or as its own section in Reading Mode)
    case "ganesh":
      return <GaneshIntroScene data={data} />;
    case "couple":
      return <CoupleIntroduction data={data} />;
    case "formal":
      return <FormalInvitation data={data} />;
    case "groom":
      return <Family data={data} who="groom" />;
    case "bride":
      return <Family data={data} who="bride" />;
    case "program":
      return <CeremonySchedule data={data} />;
    case "baraat":
      return <BaraatDetails data={data} />;
    case "contact":
      return <ContactScene data={data} />;
    case "blessing":
      return <BlessingScene data={data} />;
  }
}

