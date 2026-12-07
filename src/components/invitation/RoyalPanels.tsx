/**
 * The body of the three royal templates: the invitation as a run of aged royal-paper sheets with the two celebration stages
 * (the date reveal and the seven vows) laid between them. Every sheet comes up a little as it scrolls into view.
 */
import type { ReactNode } from "react";
import type { WeddingData } from "@/data/weddingData";
import { DateReveal } from "../fx/DateReveal";
import { SevenVows } from "../fx/SevenVows";
import { RoyalPaper } from "../ornaments/RoyalPaper";
import { useInView } from "../motion/reveals";
import { BaraatDetails, CeremonyTimeline, CoupleNames, FamilyDetails, GaneshMantra, IntroMessage, InvitationClosing, LocationAndContact } from "./InvitationSections";
import "@/styles/stationery-royal.css";

type Panel = { key: string; node: ReactNode; stage?: boolean };

function royalPanels(data: WeddingData, withNames: boolean): Panel[] {
  return [
    ...(withNames ? [{ key: "names", node: <CoupleNames data={data} connector="संग" /> }] : []),
    {
      key: "intro",
      node: (
        <>
          <GaneshMantra data={data} />
          <IntroMessage data={data} />
        </>
      ),
    },
    { key: "date", node: <DateReveal data={data} />, stage: true },
    { key: "families", node: <FamilyDetails data={data} /> },
    { key: "events", node: <CeremonyTimeline data={data} /> },
    { key: "vows", node: <SevenVows />, stage: true },
    { key: "baraat", node: <BaraatDetails data={data} /> },
    { key: "place", node: <LocationAndContact data={data} /> },
    { key: "closing", node: <InvitationClosing data={data} /> },
  ];
}

function Rise({ children, className }: { children: ReactNode; className?: string }) {
  const [ref, seen] = useInView<HTMLDivElement>({ threshold: 0.12 });
  return (
    <div ref={ref} className={`ro-rise ${className ?? ""}`} data-in={seen ? "" : undefined}>
      {children}
    </div>
  );
}

/** `withNames`: lay the couple's names on a sheet of their own (the template's hero may already carry them) */
export function RoyalPanels({ data, withNames = true }: { data: WeddingData; withNames?: boolean }) {
  return (
    <div className="ro-panels">
      {royalPanels(data, withNames).map((p, i) =>
        p.stage ? (
          <Rise key={p.key} className="ro-stage">
            {p.node}
          </Rise>
        ) : (
          <Rise key={p.key} className="ro-sheet">
            <RoyalPaper rotate={i % 2 ? 0.25 : -0.25}>{p.node}</RoyalPaper>
          </Rise>
        ),
      )}
    </div>
  );
}
