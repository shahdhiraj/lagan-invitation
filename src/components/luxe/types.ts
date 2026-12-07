/**
 * The invitation object the luxe renderer plays. The renderer reads only this: every visible string, every colour and
 * every layer image comes from here, so one renderer can play any theme.
 */

/** A string in both languages. */
export type L10n = { en: string; ne: string };
export type Lang = keyof L10n;

/** Image URLs for each gate layer, back to front. Any layer may be omitted. */
export type GateLayers = {
  /** tiling texture over the background gradient (shown at 6% opacity) */
  damask?: string;
  /** the deity or motif behind the doors */
  interior: string;
  doorLeft: string;
  /** omit to mirror the left leaf */
  doorRight?: string;
  /** carved frame with a transparent opening; sits above the doors and never moves */
  frame: string;
  garlandTop?: string;
  /** a hanging garland for the left post; the right one is mirrored */
  garlandSide?: string;
  /** brass pot for the left corner; the right one is mirrored */
  kalash?: string;
};

export type Theme = {
  motif: string;
  palette: {
    /** background gradient, centre to edge */
    stage: [string, string];
    gold: string;
    goldSoft: string;
    /** text on the red stage and card */
    onStage: string;
    paper: string;
    ink: string;
    accent: string;
  };
  fonts: { display: string; devanagari: string; body: string };
  layers: GateLayers;
  /**
   * The doorway in the 360 x 640 design space of the layers: where the doors sit, and the point the camera pushes
   * through. All layer images are drawn on that same 360 x 640 canvas.
   */
  doorway: { x: number; y: number; w: number; h: number };
};

export type Person = { name: L10n };

export type InvitationEvent = {
  name_en: string;
  name_ne: string;
  /** ISO date, e.g. 2027-02-12 */
  date_ad: string;
  /** Bikram Sambat date as written, e.g. "२०८३ माघ २९" */
  date_bs: string;
  /** 24h "HH:MM" */
  start: string;
  end: string;
  venue: L10n;
  map_url: string;
  dress_hint: L10n;
};

export type StoryItem = { year: string; text: L10n; photo?: string };

export type LuxeInvitation = {
  slug: string;
  language_default: Lang;
  theme: Theme;
  couple: {
    partner1: Person;
    partner2: Person;
    photo?: string;
    family: { side1: L10n; side2: L10n };
  };
  /** labels and short copy used by the gate, card and controls */
  copy: {
    invitationLine: L10n;
    openCta: L10n;
    withoutMusic: L10n;
    skip: L10n;
    title: L10n;
    connector: L10n;
    scrollCue: L10n;
    close: L10n;
    musicOn: L10n;
    musicOff: L10n;
    languageToggle: L10n;
    sections: {
      letterTitle: L10n;
      readFull: L10n;
      closeModal: L10n;
      scratchTitle: L10n;
      scratchHint: L10n;
      revealBtn: L10n;
      familiesTitle: L10n;
      storyTitle: L10n;
      eventsTitle: L10n;
      viewOnMap: L10n;
      dressCode: L10n;
      reelCaption: L10n;
      countdownTitle: L10n;
      days: L10n;
      hours: L10n;
      minutes: L10n;
      seconds: L10n;
      countdownDone: L10n;
      addToCalendar: L10n;
      scrollProgress: L10n;
      signOff: L10n;
      shareLabel: L10n;
      copied: L10n;
      backToTop: L10n;
      madeWith: L10n;
      makeYours: L10n;
    };
  };
  blessing_line: L10n;
  letter_body: L10n;
  /** the main ceremony shown on the card */
  main: { date_ad: string; date_bs: L10n; date_ad_label: L10n; venue: L10n };
  events: InvitationEvent[];
  story: StoryItem[];
  music?: { src: string[]; credit: L10n };
};
