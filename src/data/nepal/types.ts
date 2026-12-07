/**
 * The extra, optional part of a wedding that the Nepali templates read. It rides inside `WeddingData.nepal`, so it is stored,
 * shared (`#d=` link) and edited with the rest of the wedding, and every other template simply ignores it.
 * Every string here is editable. English alternatives are optional: a missing one falls back to the Nepali text.
 */
export type NepalCopy = {
  taglineEyebrow: string;
  taglineLines: string[];
  monogram: string;
  saveNote: string;
  /** the heading above the invitation message */
  inviteHeading: string;
  groomSide: string[];
  brideSide: string[];
  venueName: string;
  venueAddress: string;
  countdownTitle: string;
  countdownDone: string;
  rsvpTitle: string;
  rsvpNote: string;
  rsvpSuccess: string;
  blessingTitle: string;
  blessingBody: string;
  closingHeading: string;
  closingLines: string[];
  closingMonogram: string;
  closingNote: string;
  closingBless: string;
  musicLines: string[];
};

export type NepalEventCopy = { title: string; time: string; place: string };

export type NepalEnglish = NepalCopy & {
  groomHonor: string;
  brideHonor: string;
  groomName: string;
  brideName: string;
  groomParents: string;
  brideParents: string;
  groomHome: string;
  brideHome: string;
  heading: string;
  introTitle: string;
  salutation: string;
  introBody: string;
  events: NepalEventCopy[];
};

export type NepalExtras = {
  /** the language the invitation opens in */
  lang: "ne" | "en";
  /** the ceremony's instant, written with its Asia/Kathmandu offset: "2026-12-05T11:00:00+05:45" */
  startsAt: string;
  /** the location button only works when one of these is filled in: never invented */
  map: { url: string; lat: number | null; lng: number | null };
  /** the honorifics and the name, split the way the card sets them */
  groomHonor: string;
  brideHonor: string;
  copy: NepalCopy;
  en: NepalEnglish;
};
