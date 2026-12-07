# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: couples and their families planning a Nepali wedding, mostly on a phone. They search for vendors, compare prices and dates, and make the invitation card they send to guests.

Secondary, served but not the design's first concern: guests who open the invitation link (typically from WhatsApp or Viber) and reply, and vendors who list their business and answer enquiries.

## Product Purpose

Lagan (लगन) is a wedding platform for Nepal with two parts: a vendor marketplace (venues, photographers, caterers, decorators, makeup and mehendi artists, panche baja, pandits, planners) searchable by city, BS/AD date, budget and ceremony tradition, and online wedding invitations. A couple gets one link for every guest. Success is a couple who sends a card they are proud of, and guests who open it, understand every ceremony, and reply.

## Positioning

Invitations are the headline; the marketplace supports them. The mechanism a neighbouring product could not truthfully copy: the card is Nepal-native and ceremony-aware (Bikram Sambat and AD dates, Nepali time of day, a time, place and map for every ceremony, Nepali and English with one-tap switch) and it is linked to the vendors booked on Lagan (a ceremony held at a listed venue links straight to that listing).

## Operating Context

- Guests receive one shareable link; no app to install. Replies are collected in the card (name, optional phone, yes/no, headcount, ceremonies, note) and the couple sees counts per ceremony on a host-keyed replies page.
- Each design has its own opening (doors, envelope, sun rising, lamps, and so on), a paper stock, and a way of hiding the wedding date until the guest uncovers it. The date is always real text underneath.
- Hosts share personal links (`?to=Name`) so the card greets a guest or family by name.

## Capabilities and Constraints

- Stack: Vite + React + React Router single-page app with Tailwind. Data: bundled seed data by default, Supabase optional (RLS-protected reads, `submit_rsvp()` for replies).
- Every string exists in English and Nepali (`src/i18n/en.json`, `ne.json`); TypeScript fails if a key is missing from Nepali.
- Nineteen invitation designs; ids are listed in `INVITE_DESIGNS` (`src/lib/types.ts`) and mirrored in a database check constraint.
- Gallery previews are real recordings of each design opening, made by `scripts/record-previews.mjs` (Chrome headless). Re-run it after changing a design's opening.
- Free for couples. Vendors pay a yearly listing fee; featured placement is paid and labelled. Vendor payments through Khalti, eSewa or Fonepay are described in the product copy; whether they are built is not confirmed here.
- Undecided: where real photographs come from (see Evidence on Hand), and whether couples can attach photos to a card.

## Brand Commitments

- Name: Lagan, with the Nepali form लगन. Tagline: "Wedding vendors across Nepal."
- Nepali and English are equal citizens; Nepali is never an afterthought or a machine-translated layer.
- Nepali cultural material (Newar doors, toran, kalash, marigold, diyo, sindoor, saptapadi) is treated with respect and drawn accurately.
- The user wants real photographs in both the marketplace and the invitation designs.

## Evidence on Hand

- A fictional sample couple, Aarati and Sujan, with sample ceremonies, used for the sample card and previews. Seed vendors are fictional.
- Original SVG/CSS artwork for all nineteen designs, plus recorded opening videos in `public/previews/`.
- No real photographs exist in the repo: the seed stores none, and vendor art is original placeholder illustration (`src/components/VendorArt.tsx`). The database has photo columns that nothing fills yet. Future work must not fabricate photographs, testimonials, customers or vendors, and must not use stock or scraped imagery without a confirmed licence and source.

## Product Principles

1. The invitation is judged on a phone, in a messaging app, by a guest who may be older and Nepali-first: legibility and a fast open beat spectacle.
2. Nepal-first, not a translated template: BS/AD dates, Nepali time of day, ceremony structure and Nepali typography are core, not extras.
3. The opening is the product: every design earns its own movement and never repeats another's.
4. Show the real thing: previews are real recordings, and imagery claims must be backed by real assets.
5. Free for couples, honest about paid placement.

## Accessibility & Inclusion

- Date reveals must work without a pointer: the date is real text, with a "Reveal the date" button, and keyboard-operable controls for the gate and scroll styles.
- Reduced-motion visitors see the closed artwork and a still alternative; motion plays only on request.
- Older guests and Nepali-first readers: large tap targets (min 44px), readable Devanagari, high-contrast body text on every palette (enforced by `designs/meta.test.ts`).
