# Lagan · लगन — Nepali wedding vendor marketplace

Couples search venues, photographers, caterers, decorators, makeup and mehendi artists, panche baja, pandits and planners by city, BS/AD date, budget and ceremony tradition. Built from `../wedding-vendor-marketplace-prompt.md`.

## Run it

```powershell
npm install
npm run dev:all
```

Open http://localhost:5173 (redirects to `/en`, `/ne` or `/hi`). `npm run dev:all` starts the site (Vite) and the API on :8787; `npm run dev` starts the site alone.

Production: `npm run verify` (typecheck, lint, tests, build), then `npm start` with the variables in `.env.example`. Launch status, the issue register, deployment, rollback and manual actions are in [docs/launch/](docs/launch/README.md).

With no environment variables, the app reads the bundled seed data (`src/data/seed.ts`). To use Supabase instead:

1. Create a Supabase project. Run `supabase/migrations/0001_init.sql`, `0002_invitations.sql`, `0003_invitation_designs.sql`, `0004_more_invitation_designs.sql`, `0005_agni_design.sql`, `0006_saptapadi_sindoor_designs.sql`, `0007_saubhagya_design.sql`, `0008_shree_rajmahal_designs.sql`, then `supabase/seed.sql`, in the SQL editor.
2. Copy `.env.example` to `.env.local` and fill in the URL and anon key.
3. Restart. The footer shows which data source is in use.

## Accounts, database and dashboards

Real accounts live in a SQLite file (`server/data/lagan.db`, ignored by git) behind a small API in `server/` (Node 24, no extra packages). Start both with `npm run dev:all` (site on :5173, API on :8787; Vite proxies `/api`). Without the API the site still runs; sign-in then offers only the demo accounts, kept on this device.

- **Three sign-ups, three dashboards.** `/sign-up/client` (couple), `/sign-up/vendor`, `/sign-up/admin`. Each role has its own dashboard and the server checks the role on every route. Dashboards are full-screen apps with no site header or footer; they are reached from the account menu and the sign-in redirect.
- **Demo accounts** (`demo.client@`, `demo.vendor@`, `demo.admin@lagan.example`, password `demo-lagan-2026`) hold sample data and cannot be suspended or deleted. On by default in development; in production set `LAGAN_DEMO=1`.
- **Admin sign-up** needs `LAGAN_ADMIN_CODE` (development default `lagan-admin-dev`; in production admin sign-up is off until you set one).
- **Vendors** fill in their listing, packages and calendar; an admin approves the application; then the vendor appears in search, with the dates they blocked. Enquiries from the vendor page land in the vendor's inbox (and in the couple's "My enquiries" when signed in).
- **Couples and admins** choose a design under *My invitation* (live previews), then edit it in the editor. The choice and the wedding details belong to the account and sync to the database, so they follow the account across devices.
- Passwords are hashed with scrypt; the session cookie is HttpOnly and SameSite=Lax (Secure in production). Production: `npm run build`, then `NODE_ENV=production npm run start` with the variables above.
- Not built: email verification, password reset, payments, e-mail notifications.

Other commands:

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests for the BS/AD converter, NPR formatting and invitation time/calendar helpers |
| `npm run build` / `npm start` | Production build and server |
| `npm run seed:sql` | Regenerates `supabase/seed.sql` from `src/data/seed.ts` |

## Wedding planner (Lagan AI)

**Currently switched off, along with the vendor marketplace: the site is invitation cards only.** `MARKETPLACE_ENABLED` and `PLANNER_ENABLED` in `src/lib/features.ts` hide their pages, links, dashboard tabs and admin tabs; set them to `true` and rebuild to restore them (the planner needs the marketplace). Also restore the title in `index.html` and `public/site.webmanifest`. Guest RSVP links, quotation checks and the server APIs stay on. The routes below apply when the planner is on.

Public: `/wedding-planner` (`/start`, `/results`, `/ai`), `/venues` (`/compare`), `/price-guide`, `/wedding-packages`, `/destination-weddings`, `/rsvp/<token>`. Signed-in couples: `/my-wedding/<section>` (budget, expenses, guests, seating, checklist, timeline, bookings, invitations and more). All of these sit under the language prefix.

- **Needs the API** (`npm run dev:all`) for saving, family access, RSVP links, the assistant and price records. The planner's questions, plan, venue search, packages and calculators work without it.
- **Code:** `src/planner/` holds the rules and money arithmetic (integer paisa, tested; the language model never computes a total), `server/planner*.mjs` the records and permissions, `server/assistant.mjs` and `server/ai.mjs` the assistant.
- **Assistant:** answers from fixed rules unless a provider is configured (see `.env.example`). With one, the couple's question and planning figures go to Anthropic; guest names and contacts do not.
- **Prices:** figures labelled "planning allowances" are editable assumptions, not market data. The price guide shows only records an administrator published as vendor-confirmed or from a named source.
- **Listings:** the seed businesses are fictional and labelled "Sample". Real venues enter through vendor sign-up, or the administrator's research queue (never public).
- **Venue terms:** vendors can state rental, minimum guests, charges, deposit, exclusions, validity, seasonal rates, add-ons, halls and menus. A blank stays "not stated"; nothing is filled in for them.
- **Files:** quotations, receipts and contracts (PDF or image, 5 MB each, 30 files and 50 MB a wedding) are stored in the database, so back it up accordingly. With a provider configured, a quotation can be read by AI after consent; nothing is saved until the couple reviews it.
- **Marketplace:** visitors can report a listing; the administrator reviews reports, holds packages and sees inquiry and data-quality figures. Vendors send quotations from an inquiry and keep their own note of payments received. Lagan moves no money.
- **Packages:** photo cards and a builder (`src/planner/estimateBill.ts`) that makes a cost estimate or a blank-price quotation request, saved as a PDF through the browser's print window. Saved estimates stay in the browser; "Save to my wedding" keeps a draft quotation. Photo credits are in `public/packages/README.md`.
- **Family roles:** parents see money and guest contacts but cannot change money records. Change `SEES_FINANCE` in `src/planner/permissions.ts` if they should not.
- **Not built:** payment gateways, streaming assistant replies, a venue photo gallery.
- **Wizard:** full screen, with icon choices on all eleven steps, a photo that follows the city and tradition, one-tap guest counts and budgets (or a slider), an optional "warn me" budget limit, Need it / Already have / Not needed for each service, and a running estimate. Municipality and ward are typed, not picked. Icons are in `src/components/planner/wizard/Icon.tsx`; the photos are the credited Commons illustrations listed in `art.ts`.

### Vendor quotations and PDF

A vendor writes a quotation from an inquiry in four steps (event, services and prices, terms and payment, check and issue). Issuing gives it a number (`LAG-QTN-YYYY-000001`) and a frozen version. The couple views it, downloads the PDF (English, Nepali or Hindi), and accepts, declines or asks for changes; an accepted quotation cannot be edited. The QR code opens `/quotation/verify/<token>`, which shows no customer details. Code: `server/quotes.mjs`, `server/doc-html.mjs`, `server/pdf.mjs`, `src/components/marketplace/`.

Set up before using it:

- **Chrome or Chromium on the server.** PDFs are printed by it. Common install paths are found; otherwise set `LAGAN_CHROME`. Without it the PDF button reports that PDFs are unavailable. `LAGAN_CHROME_NO_SANDBOX=1` turns off Chrome's sandbox for containers that cannot run it; avoid it where possible.
- **`SITE_URL`**, so QR links keep pointing at the public address. Without it they use the address of the request.
- **Admin dashboard, document settings:** phone, email, website and address for the letterhead and footer. Nothing is filled in with invented contacts. Vendor legal name, PAN and VAT numbers appear only after an administrator approves them.
- **Existing quotation records** get a number and version 1 the first time the server starts with this code. Back up the database first.

No tax is added unless the vendor states a rate; otherwise the final amount reads as pending. Amounts in words are English only. The Nepali and Hindi wording needs review by a native reader. Not built: quotations without an inquiry, one request sent to several vendors, uploaded outside quotations as their own type, PDFs for cost estimates, comparisons or the wedding plan, a vendor logo, and an AI quotation writer.

## Where things are

| Path | What |
| --- | --- |
| `src/app/[lang]/` | Pages. Every route sits under `/en` or `/ne`. Marketplace pages are in the `(site)` group (header and footer); guest invitations at `i/[slug]` render full screen without them |
| `src/components/invite/` | Wedding invitation: the page (`InvitationView`), gate, scratch-to-reveal date, ceremony cards, RSVP form |
| `src/components/invite/designs/` | One file per invitation design (artwork, emblem, divider, background motion) plus `meta.ts` (palette, font, timing, shapes). Motion is in `../invite.css` |
| `src/lib/repo/invites.ts` | Invitations and guest replies (seed + `.data/rsvps.json` locally, Supabase functions otherwise) |
| `src/proxy.ts` | Redirects `/` and other locale-less URLs to the saved or browser language |
| `src/i18n/en.json`, `ne.json` | All UI strings. TypeScript fails if the Nepali file is missing a key |
| `src/lib/bsdate.ts` | The one BS/AD conversion util (wraps `nepali-date-converter`), tested in `bsdate.test.ts` |
| `src/lib/repo/` | Data layer: `local.ts` (seed) and `supabase.ts` (RLS-protected anon reads), same interface |
| `src/lib/filters.ts` | Parses and validates search URL params. Bad values are dropped |
| `supabase/migrations/0001_init.sql` | Full schema for all phases, RLS policies, indexes, `search_vendors()` |

## Luxe invitation renderer

A JSON-driven invitation player at `/[lang]/luxe` and `/[lang]/luxe/[slug]`. Each invitation is one file in `src/data/luxe/` (types in `src/components/luxe/types.ts`, sample `mandir.json`); every visible string (English and Nepali), colour, font and layer image comes from it, so one renderer plays any theme.

- **Gate** (`LuxeGate.tsx`, Framer Motion): separate layers (damask, interior, two door leaves hinged on their outer edges, carved frame, garlands, kalash) on one 9:16 stage with **depth parallax** (each layer moves by its own depth with the pointer or device tilt), a slow camera breathe, foreground bokeh and gold sparks. On tap the doors swing inward with a gold seam of light and a specular sheen, an anamorphic lens flare and god rays pour through, the lotus surfaces, the camera pushes through into light and the card dissolves in (about 3.4 s). Skip control; reduced motion is a 400 ms cross-fade; lite mode (save-data or a 2G/3G connection) slides the doors apart in 2D and drops sparks, rays, flare, bokeh and parallax.
- **Smooth scroll and the reprise** (`useSmoothScroll.ts`, `LuxeReel.tsx`): after the gate, wheel scrolling glides (Lenis; touch stays native). A pinned, scroll-scrubbed reprise replays the opening from scroll position through a spring, so you scrub the doors, rays, flare and camera push forwards and back like a video, live and sharp. A hairline progress bar fills as you read; the card parallax-collapses as you leave it.
- **Card and scroll sections** (`LuxeInvitation.tsx`, `LuxeSections.tsx`): the card (names largest, 500 ms staggered reveals), then on cream paper: a live countdown with flipping digits (Nepal time), the formal letter with a native-`<dialog>` modal, a canvas scratch-reveal (foil flecks fly off the nail, haptic ticks, auto-reveals at 55% with a shimmer; the date is real text underneath; a "Tap to reveal" button for keyboard and reduced motion), families on drifting red damask, a story timeline whose bead follows scroll with parallax photos and drawn threads, and ceremony cards that tilt toward the pointer with a moving highlight and an "Add to calendar" (.ics) button. Headings reveal word by word and ornaments draw themselves.
- **Layers**: SVG sources in `scripts/luxe-src/<theme>/`; `node scripts/rasterize-layers.mjs <theme>` writes transparent WebP to `public/luxe/<theme>/` (232 KB for the gate, budget 600 KB). They are authored placeholders: replace any file with a photoreal WebP on the same 360 x 640 canvas (2x) and keep the JSON URL. The couple photo and story photos are placeholders too (`photo-placeholder.svg`).
- **Music** (`useMusic.ts`, Howler): never autoplays; starts on the tap unless the guest chooses "without music"; streams, fades in, loops; toggle in the top bar. The audio element is prepared in idle time (metadata only; skipped in lite mode). Track and licence: `public/audio/README.md` (CC BY-SA 4.0, credited on the card while it plays).
- **Film**: `/[lang]/luxe?cinematic=1` hides all text and opens by itself at 2 s at a slower pace; `MSYS_NO_PATHCONV=1 node scripts/record-film.mjs` records it as a 720 x 1280 video in `public/films/`.
- **Not built**: the OG share image (this is a client-side app, so link crawlers never see per-invitation tags; it needs server rendering or a prerender step) and verification on a real mid-range Android phone (only headless Chrome with CPU throttling so far).

## Online wedding invitations

A couple gets one link for every guest: `/[lang]/i/[slug]`. Try the fictional sample at `/en/i/aarati-sujan`, or `/en/i/aarati-sujan?to=Ram%20mama` for a personal greeting.

- **Nineteen designs**, each with its own opening, palette, shapes and background motion. Artwork is original SVG and CSS, except four photoreal gates (`sindoor`, `diyo`, `himal`, `resham`) built from AI-generated images in `public/art/` (provenance in `public/art/README.md`). Every design works in English and Nepali:

  | Design | Opening | Behind the card |
  | --- | --- | --- |
  | `dhoka` | Carved doors with brass rings swing open under a toran of mango leaves and marigolds | – |
  | `envelope` | A gold wax seal pops, the flap lifts and the card slides out | Twinkling gold dust |
  | `himal` | A photoreal Himalayan dawn held in a night exposure; on tap it opens to sunrise as the camera eases back, prayer flags flutter | Drifting clouds |
  | `diyo` | A photoreal brass thali of five clay lamps; a glow blooms round each lamp in turn and floods the screen | Rising lanterns |
  | `kamal` | A lotus bud blooms petal by petal on a pond | Ripples and fireflies |
  | `mandala` | Rings of petals unfurl from a bud and keep turning | A huge, faint, slowly turning mandala |
  | `mehendi` | Henna vines draw themselves over a dotted sketch | Falling leaves |
  | `gulabi` | A blush arch's gold outline draws itself, lanterns drop in and swing, blossoms open | Rose petals |
  | `phuldwar` | Hanging marigold garlands sway and part to a warm glow | Marigold petals |
  | `durbar` | A satin bow comes untied and a golden palace gate slides apart | Ivory petals |
  | `jaimala` | A marigold garland and a rose garland glide together and interlock | Marigold and rose petals |
  | `bagaincha` | Watercolour leaves grow in around a white garden pavilion that lights up | Butterflies |
  | `resham` | Photoreal crimson silk drapes under a marigold garland gather to either side as golden light blooms behind | Gold dust |
  | `agni` | The sacred fire rises from a havan kunda under a marigold mandap with banana plants; sparks, smoke, then a flood of light | Rising embers |
  | `saptapadi` | Seven lotus marks ring the sacred fire; a spark of light walks the seven steps and lights each, then the glow floods the screen | Rising embers |
  | `sindoor` | A photoreal enamelled brass sindoor box: the lid lifts along its seam and vermilion powder billows up and floods the screen | Gold dust |
  | `saubhagya` | A carved Newar gate hung with marigolds and a brass kalash at each side; the red doors swing open on Shri Ganesh | Marigold petals |
  | `shree` | Royal heritage in plum and antique gold: a golden Ganesh in a cusped arch under three hanging brass diyas; the lotus opens and light fills the arch | Gold dust |
  | `rajmahal` | A symmetrical palace at dusk with jharokha windows and hanging lamps; the carved doors swing slowly inward on a lit courtyard with a mandap and Ganesh | Marigold petals |

  Fire (Agni, Diyo) is layered gradient flames moved by an animated SVG turbulence filter, which is switched off for reduced motion. Every card is printed on a paper chosen per design (`paper` in `designs/meta.ts`): handmade Nepali **lokta**, **cotton**, **linen** or **silk**, drawn with faint inline SVG noise in `invite.css`.

  The gallery is on the landing page (`/[lang]/invitations#designs`). Each thumbnail replays its opening, and links to a live preview of the sample card in that design at `/[lang]/designs/[design]` (the reply form is switched off there). A real card uses the `design` column of its invitation.
- **The card:** both families, names in both scripts, the wedding date under gold foil to scratch off (with a "Reveal the date" button for keyboard and screen-reader users), and a live countdown.
- **Seven ways to reveal the date** (`dateReveal` in `designs/meta.ts`, built in `DateReveal.tsx`): `foil` scratch gold foil, `gulal` brush away coloured powder, `shadow` wipe a night sky with lamplight, `seal` tap a wax seal to shatter it and fold four paper flaps away, `lotus` tap a bud to bloom, `gate` slide a knob to part ornate gates, `scroll` drag a tassel to unroll a scroll. The date is always real text underneath; `gate` and `scroll` are a native range input, so arrow keys work.
- **Video previews in the gallery:** each card on `/[lang]/invitations` plays a real recording of that design opening (closed gate, tap, opening, card). The videos live in `public/previews/` and are recorded from the running app by `node scripts/record-previews.mjs [baseUrl] [design ...]` (needs Chrome; it uses Chrome's own encoder, no ffmpeg). Re-run it after changing a design's opening; it rewrites `src/data/previews.ts`. The grid rests on each closed gate: hovering or focusing a card plays its opening once and holds on the card, with a progress hairline, a gentle pointer-tracked tilt and a glass sheen (touch screens play a card while it is mostly on screen). Videos are fetched as cards near the viewport, and the live artwork stands in until one plays or if it fails. The photoreal designs lead the gallery.
- **A silhouette per design** (`cardShapes.ts`): every ceremony card (and every memories photo frame) has its own shape, drawn in pixels from its measured size: temple arch, envelope flap, mountain ridge, diya bowl, lotus petal, octagon, ogee, scalloped dome, garland edge, scooped plaque, squircle, pavilion roof, swagged drape, lancet, heptagon, teardrop, stepped Newar window. The shape clips the card and is stroked as a double gold border that draws itself as the card appears. Cards lift on hover, tilt toward a mouse pointer with a moving sheen, and settle when pressed. `meta.test.ts` keeps the shapes distinct.
- **Ceremony details:** a date plaque (weekday, Bikram Sambat day, month), an italic note, the time range, an "in N days" chip, dress-colour swatches that pop in, and a collapsible day plan. All optional per ceremony (`end_time`, `note_*`, `dress_*`, `dress_colors`, `schedule`).
- **Photo memories** (`Memories.tsx`): a wrap-around cover-flow of ten photos in the design's own frame. The focused photo sits centred at full size and colour; neighbours turn and sink away on both sides. Card size and overlap follow the screen (a phone shows slivers of the neighbours, a laptop shows five, with arrows). Drag/swipe with momentum, arrows, keyboard (arrows, Home, End), horizontal wheel, tap a side card to bring it forward, tap the centred one for the lightbox (swipe, filmstrip, credit; the row follows where you left off). Under it: counter, place, story, year rail, dots. Implementation: one spring-animated number sets each card's `--d` (distance from centre); CSS turns that into transform/opacity/parallax. Optional `memories` on the invitation (with `place_*`, `story_*`); the demo uses credited Wikimedia Commons photos (`public/memories/README.md`).
- **Travel, stay and contact:** a collapsible block (`travel` on the invitation) with directions, places to stay and call/WhatsApp links.
- **Ceremonies:** each one is a card that appears as it scrolls into view (doors, mist or silk curtains, a widening circle, unfolding paper, surfacing from water or dropping in like a lantern, depending on the design). It shows the weekday, BS and AD dates, Nepali time of day (बिहान/दिउँसो/साँझ), venue, a map link and an "Add to calendar" link. A ceremony held at a Lagan venue (`vendor_slug`) uses that listing's address and links to it.
- **RSVP:** guests reply with name, optional phone, yes or no, headcount, ceremonies and a note. Replies are validated in a server action and close after `rsvp_by` (Nepal time). There is a honeypot field for bots.
- **Couple's replies page:** `/[lang]/invitations/[slug]/replies?key=…` shows totals, headcount per ceremony, every reply, and a personal-link builder. In local mode the sample key is in `src/data/invitations.ts`. A wrong key returns 404.
- **Landing page:** `/[lang]/invitations`, linked from the header and the home page.
- **Supabase:** `0002_invitations.sql` adds `invitations` and `invitation_rsvps`. Guests read a `public_invitations` view (no host key hash) and reply through `submit_rsvp()`, which checks the invitation is published and open and rate-limits it. `invitation_replies(slug, key)` checks `sha256(key)`. Owners get RLS access once accounts exist.
- **Adding a design:** add its id to `INVITE_DESIGNS` (`src/lib/types.ts`) and to the check constraint in a new migration, an entry in `designs/meta.ts`, a file in `designs/` with its artwork, the motion in `invite.css`, its strings under `invitations.designs` in both JSON files, and register it in `designs/index.tsx`. `designs/meta.test.ts` fails if any of these are missing or if a palette is hard to read.
- **Motion and accessibility:** the gate artwork is static markup; `InviteShell` writes `data-stage` and `data-open` on the gate and `invite.css` animates from those, so a design costs no extra client JavaScript. With reduced motion the gate is skipped, transitions are instant, and the background layers are hidden. Colours come from role tokens (`--color-stage`, `--color-brand`…), and the test checks every design's text pairs reach WCAG AA (4.5:1).
- **Not built yet:** creating or editing an invitation and choosing its design (needs couple accounts, phase 3), background music, photo galleries and video. "Make yours" goes to the sign-in page. Local replies go to `.data/rsvps.json`, which needs a writable disk, so use Supabase in production.

## Stationery templates

Five photographic, physical invitation experiences that share one wedding (Hindi, from the family's own text). They sit outside the language routes.

- **Routes** (inside the invitations section, with the language prefix): `/<lang>/invitations/templates` (gallery, also linked from the "Stationery templates" section of `/<lang>/invitations#stationery`), `/<lang>/invitations/templates/<slug>` for `love-letters`, `private-invitation`, `royal-typewriter`, `heritage-scroll`, `royal-parchment`, and `/<lang>/invitations/templates/editor`. The first addresses (`/templates`, `/editor`, `/invite/<slug>`) redirect there and keep a shared link's `#d=` data.
- **One data model:** `src/data/weddingData.ts` (typed, with the real defaults). Templates only read it. The editor writes it to `localStorage`; the chosen template is stored separately, so choosing a template never changes the data. "Copy link" puts the data in the URL (`#d=…`), so another phone shows the same invitation. No RSVP is collected, and no ceremony times are shown because none were supplied.
- **Layers:** `src/components/materials` (RealisticPaper, PhysicalEnvelope, WaxSeal, ParchmentScroll, TexturedSurface, GoldEmboss, SvgDefs), `src/components/motion` (ParallaxLayer + MotionStage, ScrollScene for GSAP/ScrollTrigger, TextReveal/WordReveal/MaskReveal/InkReveal/TypewriterReveal/GoldFoilReveal, motionConfig for every timing), `src/components/invitation` (the content blocks), `src/templates` (the five).
- **Materials:** photographs from Wikimedia Commons (`public/stationery/README.md` has the credits): velvet, paper, an Olivetti Valentine typewriter. Wax seals are lit by an SVG lighting filter from a height map (editable initials, pointer-reactive glint); torn and deckled edges use SVG displacement on the paper layer only; the envelope flap hinges in 3D; the scroll's lower roll travels with the paper.
- **Scarlet Love Letters** (`/<lang>/invitations/templates/love-letters`, `src/templates/scarlet/`): the first template, rebuilt from the art-direction image. A scarlet velvet-paper envelope made of separate layers (back, hinged flap with real lace, left and right folds, bottom pocket, wax seal with pressed-gold initials) opens through a GSAP timeline in explicit states (closed, opening, opened, closing; clicks during a transition are ignored). It then continues as a run of stationery: sacred opening, formal invitation (line-by-line reveal), two cards that slide in, a parchment scroll that unfurls with the scroll, the baraat letter, a contact card with tap-to-call, and a closing letter with Replay, Close Letter and Share (native share, else the clipboard). Skip Animation, keyboard operation and reduced motion are supported. Assets and what is built in code: `public/assets/scarlet-love-letters/README.md`.
- **Royal templates 06 to 08** (`src/templates/{RoyalMandalaTemplate,PeacockPalaceTemplate,BansuriRaagTemplate}.tsx`, ornaments in `src/components/ornaments`, styles in `src/styles/stationery-royal.css`): drawn, not photographed. They use the same wedding data, petal rain, date reveal and seven vows as the first five.
  - *Royal Mandala Durbar* (`royal-mandala`): a carved palace gate whose two doors together show one mandala; touch it and the doors swing inward onto the heading and names, under two golden mandalas turning against each other.
  - *Peacock Palace* (`peacock-palace`): a peacock on each side whose tail fans open feather by feather (each feather ends in an eye); on a wide screen the birds stay at the edges while the invitation scrolls between them.
  - *Bansuri Raag* (`bansuri-raag`): a moonlit night, a lotus mandala behind a bamboo flute, a peacock feather each side. Play starts the recorded bansuri (`public/audio`, CC BY-SA 4.0, credit shown on the page), the finger holes glow, notes rise, petals and feathers fall. This is the only template that always has music (the guest can switch it off in the header); the others only play it if the host switches sound on in the editor.
  - *Royal old paper* (`RoyalPaper`): the parchment photograph aged further with CSS (scorched corners, foxing, fold creases), a double gold border, a mandala watermark and a quarter-mandala in each corner. The mandala (`Mandala`) is generated from geometry; the peacock is an SVG drawing, so it is an illustration in the miniature-painting manner, not a photograph.
  - On the invitations page this section is the featured band directly under the hero; its cards are lazy and show all eight live previews.
- **Royal Peacock Wedding** (`royal-peacock-classic`, "Traditional Cinematic", `src/templates/royalPeacock/`): built on exactly two supplied pictures (`public/assets/royal-peacock-classic/`, 1672 x 941, used unchanged; `.webp` is the same pixels) and CSS, HTML and GSAP only. It deliberately has no petal rain, fireworks or other generated particles.
  - *Scroll, not play:* there is no play button and no timeline. The stage fills the page and is pinned; scrolling changes the scene (the Ganesh Ji opening dissolves into the parchment, then each part of the invitation reveals its words), scrubs a barely-there camera on the picture (parallax: at most 1.5% zoom and 4px, plus up to 4px of pointer parallax on a desktop mouse) and fills a thin gold progress line, and it reverses when you scroll back. Floating controls: nine scene markers that jump, sound (existing bansuri, off by default), Read Full Invitation, Share. On a phone it is a natural flowing page, and reduced motion opens as Reading Mode.
  - *Timing:* each scene's share of the scroll follows its text length (`config.ts`, pure functions with tests).
  - *Layout:* the stage keeps the images' 16:9; on a wide screen text sits in a safe area (23% / 23% / 40% / 12%) below the painted heading and between the peacocks; under 1000px the picture is shown whole and the words move to a parchment panel beneath it.
  - *Known limit:* the painted heading is higher in the Ganesh picture than in the parchment picture, so the dissolve between them is split by region (the idol dissolves slowly, the heading band hands over in 0.3s). A trace of both headings shows for under half a second; removing it would mean editing the artwork.
  - The audio switch uses the existing bansuri track (default off); the page credits it while it plays.
- **Radha-Krishna five** (`src/templates/radhaKrishna/`: `eternal-divine-love`, `vrindavan-darshan`, `melody-of-love`, `sacred-manuscript`, `seven-sacred-promises`): four use the supplied painting (`public/assets/radha-krishna/`, 1672 x 941, unchanged) and Melody of Love uses the parchment-and-peacocks picture that Royal Peacock Wedding already has (`art: "peacock"` in its spec: the very same file, not a copy). The painted शुभ विवाह is never typed again and the same wedding data, petal-free, with scroll-driven full-screen stages. One engine (`useChapterScroll`, a ScrollTrigger scrub) and one set of reveal primitives (shared with Royal Peacock), five specs in `config.ts`:
  - Eternal Divine Love: pinned stage, chapters rise through a vertical mask, golden light sweep per chapter. Vrindavan Darshan: the picture starts at 0.97 scale, a scrubbed camera pushes in to 1.015 and pulls back to 1.0 for the blessing, with a travelling light and the mantra as live text. Melody of Love: reveals at 1.7x the usual delay, dissolves, breathing text, optional bansuri switch, a still picture shown exactly as it is (whole, uncropped, unzoomed, with no light or vignette over it), words centred between the peacocks. Sacred Manuscript: the picture opens from its centre by clip-path, numbered chapters, horizontal clip wipes. Seven Sacred Promises: seven named chapters with direct markers, and steps inside chapters (families, the formal invitation in two readings that rejoin to the exact text, then contact, blessing and the final promise).
  - Text sits in a safe area (46% / 20% / 40% / 17%) to the right of the figures and clear of the lower-right flowers; on a phone, with reduced motion or after Read Full Invitation the painting is a full-width header over a parchment-colour reading page.
- **Auto scroll, music, date reveal and sacred fire on cards 09 to 14** (Royal Peacock Wedding and the five Radha-Krishna templates):
  - *Start screen* (`OpeningGate`): browsers only allow sound after a tap, so the invitation opens with "begin with music" (the existing bansuri) or "begin without music". Either one starts the auto scroll; the page does not move before that.
  - *Auto scroll* (`components/fx/autoScroll.ts`): one rAF loop moves the pinned stage through its chapters at a pace set per chapter (a long paragraph and the seven vows get longer), with its own fractional position. The visitor takes over by the wheel, a drag, a navigation key or any scroll it did not make itself; an `Auto` switch in the controls turns it on again. Not used with reduced motion; on a phone or in Read Full Invitation it is a steady pace on the flowing page.
  - *Date reveal and the seven vows as scenes inside the stage* (`components/fx/StageOverlays.tsx`): the picture dims to a night scene; the date's digits roll and lock, with a flash, confetti and fireworks (`DateOverlay`), and the havan fire grows while one vow at a time is shown and its lamp lit, one vow per scroll step (`VowOverlay`). They fade in and out, so scrolling back replays them. Seven Sacred Promises keeps its seven chapters by holding them as steps (date inside "पावन बंधन", the vows inside "मांगलिक उत्सव"). The couple scene no longer prints the date: the reveal does. In Read Full Invitation and on a phone they are the stand-alone `DateReveal` and `SevenVows` sections.
  - Melody of Love shows its background exactly as supplied (whole, uncropped, unzoomed, nothing laid over it) except during the date and fire scenes.
- **Royal Parchment Scroll and Royal Narsingha** (cards 15 and 16; `src/templates/royalParchmentScroll`, `src/templates/royalNarsingha`, shared Nepali parts in `src/templates/nepal`):
  - *Artwork*: each is cut from one supplied picture (`public/assets/royal-parchment-scroll/source-scroll.png`, `public/assets/royal-narsingha/source-banner.png`, each with a README listing the layers). Nothing is redrawn: rollers, tassels, edges, paper, banner head (rod, emblem and invocation as printed), borders, pointed end and the two musicians are the picture's own pixels, and the fabric and paper extend by tiling, never by stretching.
  - *Opening* (`nepal/opening.ts`): until it is open the page does not scroll; the first scroll gestures (wheel, drag, arrow keys) move an opening progress, reversible while incomplete, or a tap plays it in about 2.4 s. The scroll unrolls (a clip between the rollers, the lower roller travelling, tassels swinging damped); the banner unfolds from its rod (a clip tilted back on the rod, a small damped settle). Then the page scrolls normally; "close the invitation" / "watch again" rolls it back. Reduced motion: opened at once, everything shown, nothing moves.
  - *Scroll effects* (`nepal/scrollFx.ts`, plain data attributes): reversible reveals (`data-rv`), layered parallax (`data-par`, `data-fixed-par`: room 0.10, light 0.15, paper/cloth 0.28-0.30, edges/borders 0.5-0.55, musicians 0.75), a gold line that draws with the scroll (`data-grow`), a progress line; the Narsingha borders also draw down the sides as the page is read.
  - *Data*: `WeddingData.nepal` (optional; absent on every other wedding) holds the ceremony instant (`2026-12-05T11:00:00+05:45`, Asia/Kathmandu), venue/map, the template texts and an English alternative for each; events gained optional `time`/`place`. The two templates show the **Nepali demo preset** (`data/nepal/preset.ts`, registered in `data/weddingPresets.ts`) until the host has saved details of their own; the preset is never written over saved data, and the editor loads it only on request (Presets group) or by editing from it. All of it is editable in the editor (Nepali templates group, English alternatives, event time/place/date). Dates: the Gregorian ISO date is the source of truth and the Bikram Sambat day, weekday and Nepali numerals are derived (`data/nepal/calendar.ts`, tables for 2081-2086 BS, checked in the tests; outside the table it says so and shows the typed text).
  - *Live parts*: a countdown to the Asia/Kathmandu instant in Nepali numerals (then "हाम्रो वैवाहिक यात्रा सुरु भयो।"), an RSVP form (validated; replies and wishes are kept on the device, `lib/nepalReplies.ts`, and wishes appear on the blessings wall; nothing is sent anywhere), an .ics calendar file, the share sheet (or the clipboard), a map button that stays inactive until a link or coordinates are configured, language switch, music (the existing bansuri, off until asked) with a volume that reaches mute.
  - *Known demo-data point*: the supplied demo text pairs 20 Mangsir 2083 with Saturday 5 December 2026, but 5 December 2026 is 19 Mangsir 2083 (20 Mangsir is Sunday 6 December). The preset keeps the Gregorian date and weekday and derives 19 (and 17, 18, 19, 20 for the five events); a test records the mismatch.
- **Royal Heritage Scroll and Royal Peacock Scroll** (cards 17 and 18; `src/templates/royalHeritage`, one shared `RoyalHeritageInvitation`, the peacock one adds `LivingPeacock`):
  - *Artwork*: ornaments cut from the supplied royal reference (`public/assets/royal-heritage`, README lists the layers): the engraved roller (the lower one is the same picture turned over), Ganesha, the kalash and the peacock. The mandala is drawn as SVG in five rings (outer floral, engraved border, geometric star, lotus petals, central motif). Not included: the sword (would not cut cleanly) and the elephants (not in the reference).
  - *Intro film* (~4.6 s, with a skip link): dark leather, a warm light, the mandala through a growing circle, Ganesha and the invocation above the closed scroll, the scroll arriving in perspective, then the gold button. Then the same reversible opening as the other Nepali templates (tap, or scroll gestures; scrolling up from the top reverses it); the rollers' highlights turn with the scroll and the opening.
  - *Mandala*: rings turn 85-130 s a turn (some clockwise, some counter-clockwise), a little faster or slower with the scroll direction, drift at their own parallax speeds, fade between scenes (`data-mo`), and settle to a 15-degree-symmetrical angle in the finale (`data-finale-zone`).
  - *Peacock*: one piece of art, so it cannot blink or fan its tail; it breathes, turns its head a degree or two and sways its tail at random intervals (soft-masked copies of the same picture), turns toward the invitation at the couple's introduction (`data-pose`) and lifts the tail slightly at the end. A dark silhouette shows at the start.
  - *Also*: marigold petals only while the finale is on screen, gold dust (fewer on a phone), brass diyas with the existing animated flames, floral flourishes drawn line by line, ribbon headings, a gold timeline that draws with the scroll. One motion config (`motion.ts`). Reduced motion: opened at once, no ambient motion.
  - *Data*: the second Nepali demo preset (`data/nepal/preset2.ts`: Aditya Sharma and Srishti Adhikari, programme 18-20 Mangsir 2083 which is Fri 4 to Sun 6 December 2026, Shubham Party Palace), registered with the first; `data/nepal/presets.ts` says which preset each Nepali template starts from. `NepalCopy.inviteHeading` and `NepalPerson.lines` were added.
- **Accounts and the dashboard** (`lib/account.ts`, `components/AccountMenu.tsx`, `components/dashboard/*`, `i18n/account.ts`): the top bar and footer no longer link to the dashboard; a signed-in person gets an avatar menu (Dashboard, Profile, Settings, Admin console for admins, Sign out). The dashboard routes need an account (`RequireAccount` sends anyone else to sign in and back); the admin console also needs the admin role. With no auth server configured, signing in creates a local account on the device (name, optional phone; Supabase OTP/Google sign-ins create the same account). The dashboard shell gained a notifications bell (new guest replies since it was last opened, open planner tasks), Profile (name, email, phone, city, wedding date, avatar colour, completeness, days to the wedding, validation) and Settings (notification, privacy, compact and language switches; download all my data as JSON; reset the sample data; delete everything and sign out). Micro-interactions live in `styles/account.css` and are off for reduced motion.
- **Language-based demo data** (`data/demoWedding.ts`, `data/useWedding.ts`): until a host saves details of their own, every template, the gallery and the editor show the demo wedding of the page language: /hi the Hindi wedding, /ne the Nepali preset, /en an English version (the four Nepali templates read their own preset, opening in English on /en). Saved details always win.
- **Visibility audit** (a scratch tool, not in the repo): it scrolled all 18 templates in a headless browser and measured each piece of text's contrast from the rendered pixels. Fixed: dark-gold names on parchment (stationery `st-gold`), small eyebrow labels, the chapter numbers, the Private Invitation names over the envelope (the envelope now fades out), clipped Devanagari matras in gradient-filled headings, the crimson selection colour, and the Narsingha border cut-off line. Headings use calligraphy fonts (Amita for Devanagari, Great Vibes for Latin).
- **Celebration effects** (`src/components/fx`, styles in `src/styles/stationery-fx.css`), shared by all five templates:
  - *Petal rain:* `PetalRain` (mounted by `InvitationShell`, off in the editor's embed frame) is one fixed canvas of rose petals and leaves in each template's colours (crimson, blush and gold, red, marigold). Fewer on a phone, and a slow device sheds density by itself. `useShell().fx.petalBurst()` sends a shower when an invitation opens or the date is revealed.
  - *Date reveal:* the first page carries no date. `DateReveal` is a night-sky stage placed after the names: when well in view its digits roll and lock left to right, then a flash, confetti cannons from both corners and volleys of fireworks (peony, ring, willow, a heart) fire on its own canvas. It can be replayed. Screen readers get the date as plain text.
  - *सात वचन:* `SevenVows` shows a burning havan fire (flickering nested flames, a rippled edge, rising embers) that grows with each vow; each of the seven vows lights its own lamp as it scrolls in. The wording is the traditional seven vows in `src/data/sevenVows.ts` (not family-supplied, so it is not in `WeddingData`).
  - Placement: Scarlet (between the families and the ceremonies; vows after the ceremonies), Private Invitation (stages between the paper panels), Typewriter (after the typed story; the typed story leaves out the dates), Heritage Scroll (date stage inside the scroll, vows below it), Parchment (stages among the torn papers).
  - With reduced motion there are no petals or fireworks, the date is simply shown and every lamp is lit. Simulation classes (`petals.ts`, `bursts.ts`, `embers.ts`) are plain data with tests in `fx.test.ts`.
- **Hindi:** text is only split at words or grapheme clusters (`motion/segment.ts`), never code points; no letter-spacing on Devanagari; tests check clusters stay whole.
- **Motion rules:** transform and opacity only while animating; one parallax loop per stage; every GSAP timeline lives in a `gsap.context` that reverts on unmount; with reduced motion nothing is pinned, envelopes open instantly and all text is shown.

## Phase report

The prompt's build order has 7 phases. **Phases 1 and 2 are done.**

### Works

- **Bilingual everywhere.** `/en` and `/ne` routes, a language toggle in the header that keeps the current page and filters, and Devanagari digits in Nepali. Nepali body text is set slightly larger than English.
- **BS and AD side by side.** The date picker defaults to BS with an AD toggle and always shows the other calendar. The vendor calendar is a BS month grid with the AD date under each day. 17 unit tests cover known New Year dates and a two-year round trip.
- **Home:** search bar (category, city, BS date), category tiles, labelled Featured vendors, cities, how it works, FAQ.
- **Search (`/search`):**
  - Filters: name, category, city or "near me", date availability, budget, guests (venue capacity), tradition, minimum rating, verified only.
  - Six sort orders, list/map toggle and pagination. The URL holds all filter state, and the filter form works without JavaScript.
  - Featured vendors appear only in a labelled "Paid placement" strip. Normal ranking ignores tier.
- **Map:** MapLibre with OpenStreetMap tiles. It loads only when the Map tab is opened.
- **Vendor profile (`/v/[slug]`):**
  - Name in both scripts, verified/featured badges, rating, response time, price range, gallery, packages with advance %.
  - Availability calendar with sample lagan dates highlighted, category attributes, service areas, traditions, Google Maps link, reviews with vendor replies, similar vendors, share button.
- **SEO landing pages:** all 108 category × city × language pages (e.g. `/en/photographers/pokhara`) are prerendered.
- **Contact privacy:** phone numbers are never sent to the browser. In the database they live in `vendor_contacts`, readable only by the owner, admins, or a couple who has sent an enquiry.
- **Database (verified):** the migration and seed were loaded into Postgres + PostGIS (PGlite). Checked there:
  - `search_vendors()` returns the same counts as the local search.
  - Anonymous users see 41 published vendors and 0 contact rows or settings.
  - Anonymous users cannot insert enquiries.
  - A second booking of the same vendor, date and slot is rejected.
- **Build:** 229 pages prerendered. ESLint and TypeScript are clean.

### Stubbed / not built yet

| Feature | Status | Phase |
| --- | --- | --- |
| Sign-in (phone OTP + Google), couple accounts | "Sign in", "Send enquiry" and "Shortlist" go to a placeholder page | 3 |
| Wedding setup, shortlist, compare, enquiries, messaging, quotes | Tables and RLS exist; no UI | 3 |
| Vendor onboarding, dashboard, calendar editing, quote builder | "For vendors" is a placeholder page | 4 |
| Khalti / eSewa / Fonepay / PayPal, tiers, advances, payout ledger | Tables exist (`payments` is unique on provider + ref for idempotency); no routes | 5 |
| Transactional date claiming on payment | Unique key prevents double booking; the claiming route isn't written | 5 |
| Admin panel (verification, moderation, disputes, payouts, lagan dates) | Not built | 6 |
| Writing reviews, budget planner, SMS/email notifications, OG share images | Not built | 7 |
| Real vendor photos | Original SVG placeholder artwork per category; `vendor_media` table is ready | 4 |
| Masking phone numbers in first enquiry messages | Not built | 3 |
| Supabase repo against a live project | Written to match the migration; only tested in PGlite, not a hosted project | — |

### Things to know

- **The lagan dates in the seed are samples, not official saait.** An admin must replace them yearly from a trusted patro.
- **All businesses, people and reviews in the seed are fictional.**
- **i18n uses Next's built-in `[lang]` routing** with JSON dictionaries instead of `next-intl`. It avoids a dependency that would have to keep up with Next 16's Cache Components.
- **The BS year dropdown** offers 2082–2087 (`BS_YEARS` in `src/components/DatePicker.tsx`). Extend it yearly.
- **MapLibre's worker** is copied to `public/maplibre/` on install, dev and build, because bundlers break its self-relative worker URL.
- **Stale prerendered pages after a rebuild:** if you change the seed or the search code and prerendered pages (landing pages, vendor pages) still show old data, delete `.next` and rebuild. Next can reuse cached `"use cache"` results between local builds.
- **The OSM tile server is fine for development.** Use a tile provider (MapTiler, Stadia, or self-hosted) before launch.
