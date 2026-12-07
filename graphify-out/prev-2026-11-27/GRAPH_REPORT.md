# Graph Report - lagan-code  (2026-11-27)

## Corpus Check
- 250 files · ~109,100 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: .css 5, .example 1, (none) 1)

## Summary
- 1002 nodes · 2500 edges · 50 communities (48 shown, 2 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 118 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- App Shell and Routing
- Calendar Export and Luxe Sections
- Card Silhouette Builders
- Availability Calendar
- Node Scripts and Image Pipeline
- Nimtto Component API Docs
- Ceremony Details and Travel
- Gallery Design Cards
- Nimtto Button and Chip Previews
- Bagaincha and Diyo Designs
- Seed Data and SQL Generation
- Date Reveal Styles
- Dev Dependencies
- Ambient Effects
- Asset Manifest
- Search Filters and Types
- Dhoka Design
- Fire and Himal Designs
- TypeScript Config
- Product Brief
- Garland and Phuldwar Designs
- Runtime Dependencies
- Repo Interface
- Invitation Feature Notes
- Art Provenance and Licensing
- Mehendi Design
- Saubhagya Design
- Guest Name and RSVP
- ESLint Setup
- Plans and Offer Bar
- Countdown and Memories Gallery
- Local Vendor Repo
- Nimtto Logos and Cover
- NPM Scripts
- Luxe Renderer and Music
- Jaimala Design
- Supabase Repo
- Stack and i18n
- Designs and Previews Docs
- Data Layer and Project README
- Agni Design
- Durbar Design
- Gulabi Design
- Map View
- Occasion and Step Cards
- Kamal Design
- Repo Index
- Field Component
- Vite Env Types

## God Nodes (most connected - your core abstractions)
1. `n()` - 56 edges
2. `react` - 42 edges
3. `getDict()` - 39 edges
4. `css()` - 36 edges
5. `InvitationView()` - 33 edges
6. `Locale` - 33 edges
7. `SearchPage()` - 31 edges
8. `VendorPage()` - 30 edges
9. `react-router-dom` - 28 edges
10. `useDocumentMeta()` - 27 edges

## Surprising Connections (you probably didn't know these)
- `Nepali plus English occasion heading pattern` --semantically_similar_to--> `Every string in English and Nepali, TypeScript-enforced`  [INFERRED] [semantically similar]
  Nimtto/components/OccasionCard/preview.html → PRODUCT.md
- `How it works four-step sequence` --conceptually_related_to--> `Online wedding invitations (one link for every guest)`  [INFERRED]
  Nimtto/components/StepCard/preview.html → PRODUCT.md
- `No fabricated photos, testimonials or unlicensed imagery rule` --semantically_similar_to--> `Do not present as photographs of a real venue, couple or product`  [INFERRED] [semantically similar]
  PRODUCT.md → public/art/README.md
- `OccasionCard (nm-occ, default and lead variants)` --conceptually_related_to--> `Nepal-native ceremony-aware card (BS/AD, Nepali time of day)`  [INFERRED]
  Nimtto/components/OccasionCard/preview.html → PRODUCT.md
- `Four pricing plans: Standard, Pro, Pro Max, Custom` --conceptually_related_to--> `Seventeen invitation designs table`  [INFERRED]
  Nimtto/components/PlanCard/README.md → README.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Nimtto content card components** — nimtto_api_components_occasioncard, nimtto_api_components_designcard, nimtto_api_components_stepcard, nimtto_api_components_featuretile, nimtto_api_components_plancard [INFERRED 0.85]
- **Nimtto design token groups** — nimtto_api_tokens_color_tokens, nimtto_api_tokens_type_styles, nimtto_api_tokens_spacing_tokens, nimtto_api_tokens_radius_tokens, nimtto_api_tokens_shadow_tokens [EXTRACTED 1.00]
- **Components composed when building a Nimtto page** — nimtto_api_components_offerbar, nimtto_api_components_button, nimtto_api_components_faqitem, nimtto_api_components_field, nimtto_api_components_plancard [INFERRED 0.75]
- **Button looks: accent, ghost, white** — nimtto_components_button_readme_accent_look, nimtto_components_button_readme_ghost_look, nimtto_components_button_readme_white_look [EXTRACTED 1.00]
- **Lead occasion card composition on accent ground** — nimtto_components_occasioncard_readme_lead_variant, nimtto_components_chip_readme_chip, nimtto_components_designcard_preview_phone, nimtto_components_button_readme_white_look [INFERRED 0.75]
- **Cover art composition** — nimtto_components_cover_preview_cover, nimtto_components_cover_preview_arch_pattern, nimtto_components_cover_preview_wax_seal [EXTRACTED 1.00]
- **Pricing tier system (PlanCard, TierBadge, Most chosen flag)** — nimtto_components_plancard_plancard, nimtto_components_tierbadge_tierbadge, nimtto_components_tierbadge_most_chosen_flag, nimtto_components_plancard_four_plans [EXTRACTED 1.00]
- **Luxe invitation renderer pipeline (gate, reel, sections, music, layers)** — readme_luxe_gate, readme_luxe_reel_smooth_scroll, readme_luxe_invitation_sections, readme_luxe_music, readme_luxe_layers [EXTRACTED 1.00]
- **Third-party asset provenance and licensing (art, audio, memories)** — public_art_readme_ai_generated_art, public_audio_readme_bansuri_track, public_memories_readme_wikimedia_photos [INFERRED 0.85]

## Communities (50 total, 2 thin omitted)

### Community 0 - "App Shell and Routing"
Cohesion: 0.07
Nodes (79): react-router-dom, App(), LocaleRedirect(), preferredLocale(), ScrollManager(), BrandMark(), InviteLinkBuilder(), LangToggle() (+71 more)

### Community 1 - "Calendar Export and Luxe Sections"
Cohesion: 0.07
Nodes (53): RFC-5545, framer-motion, react, calendarFile(), downloadText(), esc(), utcStamp(), EASE_DOOR (+45 more)

### Community 2 - "Card Silhouette Builders"
Cohesion: 0.07
Nodes (32): builders, CARD_SHAPES, CardShape, f(), insetPath(), scallops(), ShapeGeometry, shapeGeometry() (+24 more)

### Community 3 - "Availability Calendar"
Cohesion: 0.11
Nodes (36): vitest, AvailabilityCalendar(), fromIndex(), Labels, Legend(), Month, monthIndex(), STATUS_CLS (+28 more)

### Community 4 - "Node Scripts and Image Pipeline"
Cohesion: 0.07
Nodes (28): chrome, json(), OUT, pend, root, sleep(), SRC, ws (+20 more)

### Community 5 - "Nimtto Component API Docs"
Cohesion: 0.10
Nodes (36): Logos asset doc, nimtto-logo.svg (full lockup), nimtto-mark.svg (envelope mark), Button (Nimtto.Button), Chip (Nimtto.Chip), DesignCard (Nimtto.DesignCard), FaqItem (Nimtto.FaqItem), FeatureTile (Nimtto.FeatureTile) (+28 more)

### Community 6 - "Ceremony Details and Travel"
Cohesion: 0.12
Nodes (29): BackToTop(), DayPlan(), DaysAway(), daysUntil(), DressRow(), TravelLabels, TravelSection(), DateReveal() (+21 more)

### Community 7 - "Gallery Design Cards"
Cohesion: 0.09
Nodes (28): DesignCard(), ART, themeStyle(), DesignThumb(), Video, invitationHostKeys, invitations, PREVIEW_HAS_MP4 (+20 more)

### Community 8 - "Nimtto Button and Chip Previews"
Cohesion: 0.07
Nodes (35): Button preview, nm-stage preview wrapper, Button README, Button accent look (nm-btn--accent), Button (nm-btn), Button sizes (sm 38px, default 44px, lg 50px), Button ghost look (nm-btn--ghost), Button white look (nm-btn--white) (+27 more)

### Community 9 - "Bagaincha and Diyo Designs"
Cohesion: 0.10
Nodes (27): BagainchaDivider(), BagainchaEmblem(), BagainchaGate(), Cluster(), CLUSTERS, GREENS, DiyoDivider(), DiyoEmblem() (+19 more)

### Community 10 - "Seed Data and SQL Generation"
Cohesion: 0.09
Nodes (28): insert(), lit(), Val, ALL_FAITHS, availability, categories, CEREMONIES_BY_CAT, cities (+20 more)

### Community 11 - "Date Reveal Styles"
Cohesion: 0.11
Nodes (25): Frame(), LOTUS_LAYERS, LotusReveal(), Props, reducedMotion(), SealMark(), SealReveal(), SliderReveal() (+17 more)

### Community 12 - "Dev Dependencies"
Cohesion: 0.10
Nodes (26): devDependencies, eslint@^9, tailwindcss@4.3.3, @tailwindcss/vite@^4.3.5, @types/howler@^2.2.13, @types/node@^24.19.4, @types/react@^19, @types/react-dom@^19 (+18 more)

### Community 13 - "Ambient Effects"
Cohesion: 0.25
Nodes (21): ButterflyAmbient(), EmberAmbient(), FallAmbient(), GarlandPetalAmbient(), HimalAmbient(), IvoryPetalAmbient(), LanternAmbient(), Layer() (+13 more)

### Community 14 - "Asset Manifest"
Cohesion: 0.10
Nodes (20): assetGroups, bytes, id, store, type, bytes, id, store (+12 more)

### Community 15 - "Search Filters and Types"
Cohesion: 0.12
Nodes (19): distanceKm(), one(), parseFilters(), posInt(), Raw, SORTS, AttrDef, Faith (+11 more)

### Community 16 - "Dhoka Design"
Cohesion: 0.22
Nodes (13): DhokaDivider, DhokaEmblem, DhokaGate(), DhokaDressing(), DhokaFrame(), DhokaLeaf(), n(), DoorPreview() (+5 more)

### Community 17 - "Fire and Himal Designs"
Cohesion: 0.20
Nodes (16): Fire(), FireDefs(), flame(), LAYERS, STOPS, FLAG_COLORS, FlagString(), HimalDivider() (+8 more)

### Community 18 - "TypeScript Config"
Cohesion: 0.11
Nodes (17): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleDetection, moduleResolution (+9 more)

### Community 19 - "Product Brief"
Cohesion: 0.13
Nodes (14): Accessibility and inclusion requirements, Per-design opening, paper stock and date hiding, Secondary users: guests and vendors, Lagan wedding platform for Nepal, Online wedding invitations (one link for every guest), Personal guest links (?to=Name), Primary users: couples and families on phones, PRODUCT.md (Lagan product brief) (+6 more)

### Community 20 - "Garland and Phuldwar Designs"
Cohesion: 0.18
Nodes (12): FLOWERS, GarlandLine(), bunched(), COLORS, PhuldwarDivider(), PhuldwarEmblem(), PhuldwarGate(), rows (+4 more)

### Community 21 - "Runtime Dependencies"
Cohesion: 0.14
Nodes (14): dependencies, framer-motion@^14.14.0, howler@^2.2.4, lenis@^1.3.29, nepali-date-converter@^3.4.2, react@19.3.0, react-dom@19.3.0, react-router-dom@^7.18.7 (+6 more)

### Community 22 - "Repo Interface"
Cohesion: 0.21
Nodes (7): Repo, Category, City, LaganDate, SearchFilters, SearchResult, VendorDetail

### Community 23 - "Invitation Feature Notes"
Cohesion: 0.21
Nodes (13): Nepal-native ceremony-aware card (BS/AD, Nepali time of day), Procedure for adding a design (meta.ts, meta.test.ts, invite.css), bsdate.ts BS/AD conversion util, cardShapes.ts silhouette per design, Ceremony cards and details, Invitation not built yet: editing, accounts, music, galleries, invites.ts invitations and replies repo, Memories.tsx cover-flow photo gallery (+5 more)

### Community 24 - "Art Provenance and Licensing"
Cohesion: 0.15
Nodes (9): Fictional sample couple Aarati and Sujan, AI-generated photoreal gate images (Gamma, 2026-11-26), diyo/thali.webp, himal/dawn.webp, Invitation artwork provenance README, resham/drapes.webp, sindoor/box.webp, Photo memories sources and licences README (+1 more)

### Community 25 - "Mehendi Design"
Cohesion: 0.20
Nodes (10): ARMS, DOTS, FRAME, Half(), Layer(), LEAVES, MehendiDivider(), MehendiEmblem() (+2 more)

### Community 26 - "Saubhagya Design"
Cohesion: 0.29
Nodes (11): Bell(), Ganesh(), Garland(), Kalash(), MARIGOLD, SaubhagyaDivider(), SaubhagyaDressing(), SaubhagyaEmblem() (+3 more)

### Community 27 - "Guest Name and RSVP"
Cohesion: 0.29
Nodes (9): useGuestName(), INITIAL, Props, RsvpForm(), RsvpLabels, RsvpRound(), nepalToday(), RsvpState (+1 more)

### Community 28 - "ESLint Setup"
Cohesion: 0.18
Nodes (10): @eslint/js@^9.39.5, eslint-plugin-react-hooks@^7.1.1, eslint-plugin-react-refresh@^0.5.8, globals@^17.14.0, typescript-eslint@^8.74.0, @eslint/js, eslint-plugin-react-hooks, eslint-plugin-react-refresh (+2 more)

### Community 29 - "Plans and Offer Bar"
Cohesion: 0.20
Nodes (11): OfferBar (nm-offer, sticky announcement strip), OfferBar preview, OfferBar README, Four pricing plans: Standard, Pro, Pro Max, Custom, PlanCard (nm-plan, pricing plan), PlanCard preview, PlanCard README, Most chosen flag (nm-flag) (+3 more)

### Community 30 - "Countdown and Memories Gallery"
Cohesion: 0.22
Nodes (6): Countdown(), Labels, Memories(), onSwipeEnd(), step(), toNeDigits()

### Community 31 - "Local Vendor Repo"
Cohesion: 0.24
Nodes (9): PAGE_SIZE, localRepo, matches(), norm(), recommendedScore(), sortCards(), unavailable, Vendor (+1 more)

### Community 32 - "Nimtto Logos and Cover"
Cohesion: 0.24
Nodes (9): Logos README, logo-ink (#2A1A1D), logo-red (#9A1829), nimtto-logo.svg (full lockup), nimtto-mark.svg (envelope mark), Cover preview, Nimtto Cover (brand art + wordmark), Cover design tokens (accent, night, blush-100, r-xl, space scale) (+1 more)

### Community 33 - "NPM Scripts"
Cohesion: 0.20
Nodes (10): scripts, build, dev, lint, postinstall, prebuild, predev, preview (+2 more)

### Community 34 - "Luxe Renderer and Music"
Cohesion: 0.29
Nodes (10): Bansuri flute track by MayankSingh33 (CC BY-SA 4.0), Music source and licence README, Luxe cinematic film recording, LuxeGate depth-parallax doors gate, LuxeInvitation and LuxeSections (card, countdown, scratch, timeline), Luxe SVG layers rasterized to WebP, useMusic (Howler) never-autoplay music, Luxe not built: OG share image, real-phone verification (+2 more)

### Community 35 - "Jaimala Design"
Cohesion: 0.28
Nodes (8): Flowers(), Garland(), JaimalaDivider(), JaimalaEmblem(), JaimalaGate(), MARIGOLD, Ring, ROSE

### Community 36 - "Supabase Repo"
Cohesion: 0.22
Nodes (5): supabaseRepo, VendorRow, Availability, Package, Review

### Community 37 - "Stack and i18n"
Cohesion: 0.29
Nodes (6): Google Fonts: Geist, Instrument Serif, Mukta, Rozha One, Devanagari faces, index.html SPA entry, src/main.tsx module entry, Every string in English and Nepali, TypeScript-enforced, Stack: Vite + React + Router + Tailwind, optional Supabase, proxy.ts locale redirect

### Community 38 - "Designs and Previews Docs"
Cohesion: 0.25
Nodes (7): Business model: free for couples, vendors pay yearly listing, Recorded gallery previews (record-previews.mjs), Seventeen invitation designs (INVITE_DESIGNS), Per-design paper stock (lokta, cotton, linen, silk), Four photoreal gates: sindoor, diyo, himal, resham, Seventeen invitation designs table, Gallery video previews and record-previews.mjs

### Community 39 - "Data Layer and Project README"
Cohesion: 0.25
Nodes (7): 0001_init.sql schema, RLS and search_vendors(), Phase report: phases 1 and 2 done of 7, Lagan README, Repo data layer (local.ts and supabase.ts), Seed data by default, Supabase optional, Stubbed features table (phases 3 to 7), Things to know (sample lagan dates, fictional data, BS year dropdown, tiles)

### Community 40 - "Agni Design"
Cohesion: 0.29
Nodes (7): AgniDivider(), AgniEmblem(), AgniGate(), BananaPlant(), flame(), LAYERS, MARIGOLD

### Community 41 - "Durbar Design"
Cohesion: 0.39
Nodes (7): BARS, DurbarDivider(), DurbarEmblem(), DurbarGate(), Leaf(), Rose(), Spray()

### Community 42 - "Gulabi Design"
Cohesion: 0.32
Nodes (7): Blossom(), BLOSSOMS, GulabiDivider(), GulabiEmblem(), GulabiGate(), Lantern(), LANTERNS

### Community 43 - "Map View"
Cohesion: 0.38
Nodes (5): maplibre-gl@^6.19.0, maplibre-gl, MapPin, MapView(), popupContent()

### Community 44 - "Occasion and Step Cards"
Cohesion: 0.29
Nodes (6): OccasionCard (nm-occ, default and lead variants), OccasionCard preview, How it works four-step sequence, StepCard preview, StepCard README, StepCard (nm-step, numbered process step)

### Community 45 - "Kamal Design"
Cohesion: 0.38
Nodes (6): FloatingLamp(), KamalDivider(), KamalEmblem(), KamalGate(), LAYERS, Pad()

### Community 46 - "Repo Index"
Cohesion: 0.60
Nodes (5): getVendor(), listLaganDates(), listVendorSlugs(), similarVendors(), source()

### Community 47 - "Field Component"
Cohesion: 0.40
Nodes (5): Field preview, Order form sample (names, WhatsApp, note), Field README, Field (nm-field, nm-input), Field states (hover, focus halo, error)

## Knowledge Gaps
- **54 isolated node(s):** `RFC-5545`, `Headline pattern (eyebrow, h2 claim, lede, italic accent word)`, `Motion rules (easing, durations, reduced motion)`, `Iconography (inline 1.7 stroke line icons)`, `Chip (Nimtto.Chip)` (+49 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 291 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Calendar Export and Luxe Sections` to `App Shell and Routing`, `Card Silhouette Builders`, `Availability Calendar`, `Ceremony Details and Travel`, `Gallery Design Cards`, `Bagaincha and Diyo Designs`, `Date Reveal Styles`, `Dev Dependencies`, `Ambient Effects`, `Map View`, `Dhoka Design`, `Runtime Dependencies`, `Guest Name and RSVP`, `Countdown and Memories Gallery`?**
  _High betweenness centrality (0.147) - this node is a cross-community bridge._
- **What connects `RFC-5545`, `Headline pattern (eyebrow, h2 claim, lede, italic accent word)`, `Motion rules (easing, durations, reduced motion)` to the rest of the system?**
  _54 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `App Shell and Routing` be split into smaller, more focused modules?**
  _Cohesion score 0.07278165503489531 - nodes in this community are weakly interconnected._
- **Why does `react-router-dom` connect `App Shell and Routing` to `Calendar Export and Luxe Sections`, `Ceremony Details and Travel`, `Gallery Design Cards`, `Dev Dependencies`, `Runtime Dependencies`?**
  _High betweenness centrality (0.040) - this node is a cross-community bridge._
- **Should `Calendar Export and Luxe Sections` be split into smaller, more focused modules?**
  _Cohesion score 0.06965174129353234 - nodes in this community are weakly interconnected._
- **Why does `scripts` connect `NPM Scripts` to `Dev Dependencies`?**
  _High betweenness centrality (0.023) - this node is a cross-community bridge._
- **Should `Card Silhouette Builders` be split into smaller, more focused modules?**
  _Cohesion score 0.07439613526570048 - nodes in this community are weakly interconnected._