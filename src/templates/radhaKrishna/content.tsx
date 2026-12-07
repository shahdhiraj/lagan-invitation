/**
 * What each chapter says. The wedding information (couple, families, ceremonies, baraat, contact, blessing) is the very same
 * scene content the Royal Peacock template uses, reading the one WeddingData; this file adds only the opening and closing lines
 * each template was asked to carry (for example "प्रेम की बाँसुरी") and the sacred invocation, which is live HTML text.
 * The painted "शुभ विवाह" is part of the picture and is never typed again.
 */
import type { CSSProperties, ReactNode } from "react";
import { dateOnly, mainEvent, type WeddingData } from "@/data/weddingData";
import { DateReveal } from "@/components/fx/DateReveal";
import { SevenVows } from "@/components/fx/SevenVows";
import { firstNames } from "@/templates/royalPeacock/config";
import { GoldSeparator, InkReveal, LineReveal, MaskReveal, RevealProvider } from "@/templates/royalPeacock/reveal";
import { SceneContent } from "@/templates/royalPeacock/scenes";
import { segmentBody, type ChapterDef, type TemplateSpec } from "./config";

const Lines = ({ children }: { children: ReactNode }) => <div className="rp-scene rk-lines">{children}</div>;

function OpeningScene({ spec, data, full }: { spec: TemplateSpec; data: WeddingData; full: boolean }) {
  const names = firstNames(data);
  switch (spec.id) {
    case "eternal-divine-love":
      return (
        <Lines>
          <MaskReveal as="h2" className="rp-head" lines={["प्रेम और विश्वास का पावन बंधन"]} delay={0.2} />
          <GoldSeparator delay={1} />
          <InkReveal as="p" className="rp-name" delay={1.5}>
            {names}
          </InkReveal>
          {!full && (
            <InkReveal as="p" className="rk-hint" lang="hi" delay={2.6}>
              नीचे स्क्रॉल करें
            </InkReveal>
          )}
        </Lines>
      );
    case "vrindavan-darshan":
      return (
        <Lines>
          <MaskReveal as="h2" className="rp-name" lines={["राधे राधे"]} delay={0.2} />
          <GoldSeparator delay={1} />
          <InkReveal as="p" className="rp-parent" delay={1.4}>
            प्रेम और समर्पण का पावन उत्सव
          </InkReveal>
        </Lines>
      );
    case "melody-of-love":
      return (
        <Lines>
          <MaskReveal as="h2" className="rp-name" lines={["प्रेम की बाँसुरी"]} delay={0.2} />
          <GoldSeparator delay={1} />
          <InkReveal as="p" className="rp-parent" delay={1.4}>
            दो हृदय, एक पावन बंधन
          </InkReveal>
          <InkReveal as="p" className="rp-date" delay={2.3}>
            {names}
          </InkReveal>
        </Lines>
      );
    default:
      return (
        <Lines>
          <MaskReveal as="h2" className="rp-head" lines={["पावन विवाह पत्रिका"]} delay={0.2} />
          <GoldSeparator delay={1} />
          <InkReveal as="p" className="rp-parent" delay={1.4}>
            {data.introTitle}
          </InkReveal>
        </Lines>
      );
  }
}

/** the sacred opening, as live type (there is no second picture of Ganesh Ji) */
function Invocation({ data }: { data: WeddingData }) {
  return (
    <Lines>
      <InkReveal as="p" className="rp-head" delay={0.2}>
        {data.invocation}
      </InkReveal>
      <GoldSeparator delay={0.9} />
      <div className="rk-mantra" lang="sa">
        {data.mantra.map((l, i) => (
          <LineReveal key={i} className="rp-para rk-mantra-line" text={l} lang="sa" delay={1.2 + i * 0.7} step={0.2} />
        ))}
      </div>
    </Lines>
  );
}

/** the formal invitation in consecutive readings: only the first carries the heading and the greeting */
function FormalSegment({ data, step, steps }: { data: WeddingData; step: number; steps: number }) {
  const segs = segmentBody(data.introBody, steps);
  const first = step === 0;
  return (
    <div className="rp-scene rp-formal">
      {first ? (
        <>
          <MaskReveal as="h2" className="rp-head" lines={[data.introTitle]} delay={0} />
          <InkReveal className="rp-greet" delay={0.7}>
            {data.salutation}
          </InkReveal>
        </>
      ) : (
        <GoldSeparator delay={0} />
      )}
      <LineReveal className="rp-para" text={segs[step] ?? segs[segs.length - 1]} delay={first ? 1.2 : 0.5} step={0.2} />
    </div>
  );
}

/** a closing title with the names and the date */
function PromiseScene({ title, sub, data }: { title: string; sub?: string; data: WeddingData }) {
  const ev = mainEvent(data);
  return (
    <Lines>
      <MaskReveal as="h2" className="rp-head" lines={[title]} delay={0.2} />
      {sub && (
        <InkReveal as="p" className="rp-parent" delay={1}>
          {sub}
        </InkReveal>
      )}
      <GoldSeparator delay={1.6} />
      <MaskReveal as="h3" className="rp-name" lines={[firstNames(data)]} delay={2} />
      <InkReveal as="p" className="rp-date" delay={2.8}>
        {ev ? dateOnly(ev.dateLabel) : ""}
      </InkReveal>
    </Lines>
  );
}

/** the words of one step of one chapter */
/** the date and the fire are night scenes drawn over the stage: the words layer has nothing to say for them */
const Empty = () => <div className="rk-empty" aria-hidden="true" />;

export function chapterStep(spec: TemplateSpec, def: ChapterDef, data: WeddingData, step: number, full = false): ReactNode {
  switch (def.id) {
    case "date":
    case "vows":
      return <Empty />;
    case "coupledate":
      return step === 0 ? <SceneContent id="couple" data={data} /> : <Empty />;
    case "programvows":
      return step === 0 ? <SceneContent id="program" data={data} /> : <Empty />;
    case "opening":
      return <OpeningScene spec={spec} data={data} full={full} />;
    case "invocation":
      return <Invocation data={data} />;
    case "formal":
      return <FormalSegment data={data} step={step} steps={def.steps} />;
    case "families":
      return <SceneContent id={step === 0 ? "groom" : "bride"} data={data} />;
    case "closing":
      if (spec.id === "melody-of-love") return step === 0 ? <SceneContent id="blessing" data={data} /> : <PromiseScene title="प्रेम, विश्वास और जीवनभर का साथ" data={data} />;
      return step === 0 ? <SceneContent id="contact" data={data} /> : <SceneContent id="blessing" data={data} />;
    case "promise":
      return step === 0 ? <SceneContent id="contact" data={data} /> : step === 1 ? <SceneContent id="blessing" data={data} /> : <PromiseScene title="सात जन्मों का साथ" sub="प्रेम और विश्वास का पावन बंधन" data={data} />;
    default:
      return <SceneContent id={def.id} data={data} />;
  }
}

/** everything a chapter says, at once, for Reading Mode: the invitation in full and in order, with no step hidden */
export function chapterFull(spec: TemplateSpec, def: ChapterDef, data: WeddingData): ReactNode {
  if (def.id === "date") return <DateReveal data={data} />;
  if (def.id === "vows") return <SevenVows />;
  if (def.id === "coupledate")
    return (
      <>
        <SceneContent id="couple" data={data} />
        <div className="rk-full-step">
          <DateReveal data={data} />
        </div>
      </>
    );
  if (def.id === "programvows")
    return (
      <>
        <SceneContent id="program" data={data} />
        <div className="rk-full-step">
          <SevenVows />
        </div>
      </>
    );
  if (def.id === "formal") return <SceneContent id="formal" data={data} />;
  if (def.steps <= 1) return chapterStep(spec, def, data, 0, true);
  return (
    <>
      {Array.from({ length: def.steps }, (_, s) => (
        <div key={s} className="rk-full-step">
          {chapterStep(spec, def, data, s)}
        </div>
      ))}
    </>
  );
}

/** the number shown above a chapter ("01"), for the templates that number their chapters; the opening has none */
export function chapterNumber(spec: TemplateSpec, i: number): string | null {
  if (!spec.numbered) return null;
  const n = spec.chapters[0].id === "opening" ? i : i + 1;
  return n > 0 ? String(n).padStart(2, "0") : null;
}

export const Tempo = ({ spec, children }: { spec: TemplateSpec; children: ReactNode }) => (
  <div className="rk-tempo" style={{ ["--tempo" as string]: spec.tempo } as CSSProperties}>
    <RevealProvider play>{children}</RevealProvider>
  </div>
);
