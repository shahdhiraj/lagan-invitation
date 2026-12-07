/** The stationery templates. Each is a standalone invitation at /<lang>/invitations/templates/<slug> reading the same wedding data. */
import { TEMPLATE_SLUGS } from "./templateSlugs.ts"; // .ts: the server imports this module directly under Node
export { TEMPLATE_SLUGS };
export type TemplateSlug = (typeof TEMPLATE_SLUGS)[number];

export type TemplateInfo = {
  slug: TemplateSlug;
  name: string;
  hindi: string;
  tagline: string;
  /** how it feels to open it */
  experience: string;
  /** the materials it is made of, shown on the gallery card */
  materials: string[];
  accent: string;
  /** shown on the gallery card when set */
  category?: string;
};

export const TEMPLATES: readonly TemplateInfo[] = [
  {
    slug: "love-letters",
    name: "Scarlet Love Letters",
    hindi: "स्नेह-पत्र",
    tagline: "A letter arrives in a burgundy envelope.",
    experience: "Lift the wax seal, watch the flap fold back along its crease, and draw the cream letter out of its lace lining.",
    materials: ["Velvet", "Cotton paper", "Lace trim", "Wax"],
    accent: "#821c2b",
  },
  {
    slug: "private-invitation",
    name: "Private Royal Invitation",
    hindi: "निजी निमंत्रण",
    tagline: "Delivered to you, and only you.",
    experience: "A quiet editorial opening: slow type, a sealed envelope that moves toward you as you scroll, a gold seal to break.",
    materials: ["Burgundy ground", "Ivory envelope", "Gold wax", "Cream card"],
    accent: "#c7a15a",
  },
  {
    slug: "royal-typewriter",
    name: "Royal Typewriter Story",
    hindi: "टंकित कथा",
    tagline: "The wedding, typed one word at a time.",
    experience: "A real machine types the invitation onto ageing paper that advances line by line as you scroll, then opens as a full letter.",
    materials: ["Enamel", "Brass", "Aged paper", "Ink"],
    accent: "#e6c98d",
  },
  {
    slug: "heritage-scroll",
    name: "Heritage Royal Scroll",
    hindi: "विरासत पत्र",
    tagline: "An heirloom, unsealed.",
    experience: "Break the gold seal and the parchment unrolls downward, its rolled edge travelling with it, until the whole proclamation can be read.",
    materials: ["Parchment", "Gold wax", "Ink", "Studio light"],
    accent: "#c7a15a",
  },
  {
    slug: "royal-parchment",
    name: "Royal Torn Parchment",
    hindi: "राजसी पत्रक",
    tagline: "Layers of handmade paper, one on another.",
    experience: "A wide sheet unfurls sideways as you scroll, then six torn papers stack over one another, each carrying a chapter.",
    materials: ["Torn paper", "Rolled edge", "Ink", "Burgundy"],
    accent: "#b8864a",
  },
  {
    slug: "royal-mandala",
    name: "Royal Mandala Durbar",
    hindi: "राज दरबार",
    tagline: "A palace gate that opens onto a golden mandala.",
    experience: "Two carved doors, which together show one mandala, swing inward under two great golden mandalas turning against each other. Behind them the heading and the names glow; the rest follows on aged royal paper with mandala corners.",
    materials: ["Carved doors", "Gold mandala", "Aged royal paper", "Maroon"],
    accent: "#d6a94a",
  },
  {
    slug: "peacock-palace",
    name: "Peacock Palace",
    hindi: "मयूर महल",
    tagline: "A peacock on either side, tails fanned open.",
    experience: "A peacock-green night with a peacock on each side whose tails fan open feather by feather. Between them, royal old paper carries the heading and names; on a wide screen the birds stay at the edges while the invitation scrolls between them.",
    materials: ["Peacock train", "Gold line work", "Royal old paper", "Teal night"],
    accent: "#17a39a",
  },
  {
    slug: "bansuri-raag",
    name: "Bansuri Raag",
    hindi: "बंसी राग",
    tagline: "The flute plays, and the invitation unfolds.",
    experience: "A moonlit night, a lotus mandala turning behind a bamboo flute, a peacock feather on each side. Touch play: a recorded bansuri begins, notes rise from the flute, petals and feathers fall, and the invitation follows on royal paper.",
    materials: ["Bamboo flute", "Recorded bansuri", "Peacock feather", "Moonlit mandala"],
    accent: "#3d86c6",
  },
  {
    slug: "royal-peacock-classic",
    name: "Royal Peacock Wedding",
    hindi: "राजसी शुभ विवाह",
    category: "Traditional Cinematic",
    tagline: "Ganesh Ji's blessing, then the invitation, like a film.",
    experience:
      "A traditional royal Hindu wedding invitation featuring sacred Ganesh Ji blessings, antique golden parchment, majestic peacocks, elegant Hindi typography, and cinematic animated wedding storytelling. It plays by itself like an invitation film (pause, skip, replay, seek), scrolls scene by scene, or opens as one readable card.",
    materials: ["Two paintings", "Golden parchment", "Hindi calligraphy", "Cinematic reveal"],
    accent: "#b78732",
  },
  {
    slug: "eternal-divine-love",
    name: "Eternal Divine Love",
    hindi: "अनंत प्रेम",
    category: "Radha–Krishna",
    tagline: "Radha and Krishna stay; the wedding unfolds beside them.",
    experience: "A sticky cinematic stage: Radha and Krishna stay anchored on the left while each chapter of the wedding rises through a mask on the parchment, with a golden light sweep and a thin gold progress line.",
    materials: ["One painting","Gold light","Hindi masks","Pinned stage"],
    accent: "#e8bd6a",
  },
  {
    slug: "vrindavan-darshan",
    name: "Vrindavan Darshan",
    hindi: "वृंदावन दर्शन",
    category: "Radha–Krishna",
    tagline: "A slow camera journey into Vrindavan.",
    experience: "A devotional camera journey: the picture begins a little small in its burgundy room, pushes in through the chapters while a soft light travels across it, and pulls back to the whole composition for the blessing.",
    materials: ["One painting","Scrubbed camera","Travelling light","Live mantra"],
    accent: "#174d58",
  },
  {
    slug: "melody-of-love",
    name: "Melody of Love",
    hindi: "प्रेम की बाँसुरी",
    category: "Radha–Krishna",
    tagline: "A calm rhythm, set to the bansuri.",
    experience: "A calm, musical pace on the full-screen golden parchment between two peacocks: slower reveals, chapters that dissolve into each other and text that breathes. An optional sound switch plays the site's bansuri, off by default; the invitation is complete without it.",
    materials: ["One painting","Slow reveals","Soft dissolves","Optional bansuri"],
    accent: "#a87930",
  },
  {
    slug: "sacred-manuscript",
    name: "Sacred Manuscript",
    hindi: "पावन विवाह पत्रिका",
    category: "Radha–Krishna",
    tagline: "A wedding document that opens from its centre.",
    experience: "The picture opens from its centre outward, and numbered chapters are revealed by horizontal clipping while each paragraph comes up line by line, like ink appearing on antique paper.",
    materials: ["One painting","Clip-path opening","Numbered chapters","Ink emergence"],
    accent: "#700b17",
  },
  {
    slug: "seven-sacred-promises",
    name: "Seven Sacred Promises",
    hindi: "सात पवित्र वचन",
    category: "Radha–Krishna",
    tagline: "Seven chapters, each a marker you can touch.",
    experience: "Seven named chapters with a gold marker for each, slow cross-dissolves and a final promise: the whole story of the invitation in seven steps, any of which you can jump to.",
    materials: ["One painting","Seven markers","Slow dissolves","Chapter steps"],
    accent: "#8b1824",
  },
  {
    slug: "royal-parchment-scroll",
    name: "Royal Parchment Scroll",
    hindi: "शाही विवाहपत्र",
    category: "Nepali Royal",
    tagline: "A royal announcement that unrolls in front of you.",
    experience:
      "A closed golden scroll in a dark burgundy room. Tap, or begin to scroll, and the upper roller rises while the parchment unrolls between the rollers, the tassels swing and the first words appear in ink. Then it reads like a long scroll: the paper, the gold edges and the room drift at their own speeds, a gold line draws the programme, and a final action rolls it closed again. Nepali by default, with English alternatives.",
    materials: ["Cut from the supplied picture", "Golden rollers", "Aged parchment", "Ink reveal"],
    accent: "#b47a30",
  },
  {
    slug: "royal-narsingha",
    name: "Royal Narsingha",
    hindi: "शाही मङ्गलधुन",
    category: "Nepali Royal",
    tagline: "A royal banner unfolds to the sound of the Narsingha.",
    experience:
      "A hanging burgundy banner in the dark: the golden rod, then the cloth unfolds downward from it, the Ganesha emblem already on it, with a golden border that draws down its sides. The two ceremonial musicians from the picture come in from the lower edges as the programme scrolls, and the banner ends in its pointed golden border. Nepali by default, with English alternatives.",
    materials: ["Cut from the supplied picture", "Burgundy banner", "Golden borders", "Two musicians"],
    accent: "#740829",
  },
  {
    slug: "royal-heritage-scroll",
    name: "Royal Heritage Scroll",
    hindi: "शाही विरासत पत्र",
    category: "Nepali Royal",
    tagline: "An engraved scroll in a palace of slowly turning gold.",
    experience:
      "A dark leather room lit from the middle, a large antique-gold mandala waking behind it in separate rings that turn slowly in opposite directions, Ganesha and the invocation above a closed engraved scroll. Scroll or tap and the scroll unrolls with its lower roller travelling down; then the invitation reads on parchment with a kalash, diyas and a few petals at the end, while the mandala answers the scroll. Nepali by default, with English alternatives.",
    materials: ["Engraved gold roller", "Antique mandala", "Aged parchment", "Gold dust"],
    accent: "#c89b4f",
  },
  {
    slug: "royal-peacock-scroll",
    name: "Royal Peacock Scroll",
    hindi: "शाही मयूर पत्र",
    category: "Nepali Royal",
    tagline: "The same scroll, with a peacock that lives in it.",
    experience:
      "Everything of the Royal Heritage Scroll, and a blue-green peacock cut from the reference picture standing at the lower right: a dark silhouette at the start, then breathing, small head turns and a slow tail sway, turning toward the invitation at the couple's introduction and lifting its tail at the end, always clear of the text. Nepali by default, with English alternatives.",
    materials: ["Peacock", "Engraved gold roller", "Antique mandala", "Gold dust"],
    accent: "#075c87",
  },
];

export const isTemplateSlug = (s: string | undefined): s is TemplateSlug => !!s && (TEMPLATE_SLUGS as readonly string[]).includes(s);
export const templateBySlug = (slug: TemplateSlug): TemplateInfo => TEMPLATES.find((t) => t.slug === slug) ?? TEMPLATES[0];
