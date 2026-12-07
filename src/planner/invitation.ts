/**
 * Fills the existing invitation's data (data/weddingData.ts, which every card template reads) from the planner, so a
 * couple types their details once. The invitation renderer and the chosen template are untouched. Anything the
 * planner does not know keeps what the invitation already says.
 */
import type { WeddingData, WeddingEvent } from "../data/weddingData.ts";
import type { Answers, WeddingEventItem } from "./types.ts";

export type InvitationExtras = {
  groomFather: string;
  groomMother: string;
  brideFather: string;
  brideMother: string;
  contactName: string;
  contactPhone: string;
};

export function weddingToInvitation(
  answers: Answers,
  events: WeddingEventItem[],
  current: WeddingData,
  extras: InvitationExtras,
  dateLabel: (iso: string) => string,
): WeddingData {
  const or = (next: string, old: string) => next.trim() || old;
  const initial = (s: string) => Array.from(s.trim())[0]?.toUpperCase() ?? "";
  const dated = events.filter((e) => e.date).sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
  const list: WeddingEvent[] = dated.map((e) => ({
    // "vivah" is the id the templates and the admin registry treat as the wedding itself
    id: e.key === "wedding" ? "vivah" : e.key || e.id,
    title: e.name,
    dateLabel: dateLabel(e.date),
    iso: e.date,
    ...(e.start ? { time: e.start } : {}),
    ...(e.venue ? { place: e.venue } : {}),
  }));
  const janti = dated.find((e) => e.key === "janti");
  const wedding = dated.find((e) => e.key === "wedding");
  const seal = initial(answers.groomName) + initial(answers.brideName);
  // running text that names the couple must not keep the previous names (the full, honoured form first)
  const swaps = [
    [current.groom.name, answers.groomName], [current.bride.name, answers.brideName],
    [current.groom.shortName, answers.groomName], [current.bride.shortName, answers.brideName],
  ].filter(([from, to]) => from.trim() && to.trim() && from !== to.trim());
  const rename = (s: string) => swaps.reduce((text, [from, to]) => text.split(from).join(to.trim()), s);
  return {
    ...current,
    introBody: rename(current.introBody),
    groom: { ...current.groom, name: or(answers.groomName, current.groom.name), shortName: or(answers.groomName, current.groom.shortName), father: or(extras.groomFather, current.groom.father), mother: or(extras.groomMother, current.groom.mother) },
    bride: { ...current.bride, name: or(answers.brideName, current.bride.name), shortName: or(answers.brideName, current.bride.shortName), father: or(extras.brideFather, current.bride.father), mother: or(extras.brideMother, current.bride.mother) },
    events: list.length ? list : current.events,
    baraat: janti
      ? { departure: janti.start, date: dateLabel(janti.date), from: janti.venue, destination: wedding?.venue ?? "" }
      : current.baraat,
    contact: { name: or(extras.contactName, current.contact.name), mobile: or(extras.contactPhone, current.contact.mobile) },
    sealInitials: seal || current.sealInitials,
  };
}
