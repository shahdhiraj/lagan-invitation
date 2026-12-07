/**
 * The privacy policy and the terms, written from what the code actually does (server/index.mjs, server/db.mjs,
 * src/data/weddingData.ts, src/lib/analytics.ts). Shared by the pages and by the server's page metadata.
 *
 * Anything written as {{…}} is a fact the business has not confirmed yet (legal name, contact, jurisdiction,
 * retention periods). The page shows it highlighted so it cannot go unnoticed; replace each one, and have the
 * whole text reviewed by a lawyer, before launch. The text is English on every language route for now.
 */
import type { Locale } from "@/lib/types";

export type LegalSlug = "privacy-policy" | "terms-and-conditions";
export type LegalBlock = { h: string; p?: string[]; list?: string[] };
export type LegalDoc = { updated: string; intro: string[]; sections: LegalBlock[] };

export const LEGAL_META: Record<LegalSlug, Record<Locale, { title: string; description: string }>> = {
  "privacy-policy": {
    en: { title: "Privacy policy", description: "What Lagan collects when you browse, create an account, list a business, send an enquiry or save an invitation, why, who sees it and how to delete it." },
    ne: { title: "गोपनीयता नीति", description: "लगनले कुन जानकारी किन सङ्कलन गर्छ, कसले देख्छ र कसरी मेटाउने।" },
    hi: { title: "गोपनीयता नीति", description: "लगन कौन-सी जानकारी क्यों एकत्र करता है, कौन देखता है और उसे कैसे हटाएँ।" },
  },
  "terms-and-conditions": {
    en: { title: "Terms and conditions", description: "The rules for using Lagan: accounts, vendor listings, enquiries between couples and vendors, online invitations and content ownership." },
    ne: { title: "नियम र सर्तहरू", description: "लगन प्रयोग गर्ने नियमहरू: खाता, विक्रेता सूची, सोधपुछ, अनलाइन निमन्त्रणा।" },
    hi: { title: "नियम और शर्तें", description: "लगन के उपयोग के नियम: खाते, विक्रेता लिस्टिंग, पूछताछ, ऑनलाइन निमंत्रण।" },
  },
};

/** shown on the Nepali and Hindi routes above the English text */
export const ENGLISH_ONLY: Record<Locale, string> = {
  en: "",
  ne: "यो पृष्ठ हाललाई अङ्ग्रेजीमा मात्र उपलब्ध छ।",
  hi: "यह पृष्ठ अभी केवल अंग्रेज़ी में उपलब्ध है।",
};

export const DRAFT_NOTE = "Highlighted items are still being confirmed by the business and this text is pending legal review.";

const OPERATOR = "{{Legal name of the business operating Lagan}}";
const CONTACT = "{{privacy contact email}}";

export const LEGAL: Record<LegalSlug, LegalDoc> = {
  "privacy-policy": {
    updated: "2 December 2026",
    intro: [
      `Lagan is a wedding marketplace and online invitation service operated by ${OPERATOR} ("Lagan", "we"). This policy explains what information the website collects, why, who can see it and the choices you have.`,
    ],
    sections: [
      {
        h: "Information you give us",
        list: [
          "Account: your name, email address and password, and optionally a phone number, city and wedding date. Passwords are stored only as a salted scrypt hash; we cannot read them.",
          "Profile and settings: your avatar colour, language and notification choices.",
          "Vendor listings: business name, company type, category, city, address, descriptions, phone and WhatsApp numbers, website, prices, services, languages, packages and the dates you mark as booked or blocked. Once an administrator approves a listing, these details (including the phone number and the blocked dates) are public.",
          "Enquiries: when you write to a vendor, your name, phone number and/or email address, event date, number of guests and message are stored and shown to that vendor. If you are signed in as a couple, the enquiry is also linked to your account so you can follow it.",
          "Invitations: the template you choose and the wedding details you enter (names of the couple and families, addresses, ceremonies, dates and a contact person) are saved to your account.",
        ],
      },
      {
        h: "Information collected automatically",
        list: [
          "Sign-in session: a cookie named lagan_session keeps you signed in for up to 14 days. With each session we store the IP address and browser type it was created from, and the time you last signed in.",
          "Security: IP addresses are held briefly in memory to limit repeated sign-in attempts, sign-ups and enquiries.",
          "Language: a cookie named lang remembers the language you chose.",
          "Your browser's local storage keeps your invitation draft, your chosen template and your cookie choices on your device. Replies and wishes left on some invitation templates are kept only on the guest's device and are not sent to us.",
          "Analytics, only if you allow it: if analytics is switched on for this website and you accept analytics cookies, Google Analytics 4 records the pages you visit and actions such as sending an enquiry or creating an account, with an IP address that Google shortens. We never send names, email addresses, phone numbers or message text to analytics. You can change your choice at any time from \"Cookie settings\" in the footer.",
        ],
      },
      {
        h: "How we use it",
        list: [
          "To run your account and keep you signed in.",
          "To show vendor listings, pass enquiries to the right vendor and let couples follow them.",
          "To save and display your invitation.",
          "To review vendor applications and keep the marketplace free of abuse (administrators can see account details and suspend or delete accounts).",
          "To understand how the site is used, only where you have allowed analytics.",
        ],
      },
      {
        h: "Who can see your information",
        list: [
          "Vendors see the enquiries sent to them, including the contact details you entered.",
          "Anyone can see approved vendor listings.",
          "Anyone you send an invitation link to can read the wedding details in it. A shared link carries the details inside the link itself, so treat it like the invitation card.",
          "Lagan administrators can see account and listing details to operate the service.",
          "Service providers that the website loads content from: Google Fonts (typefaces), OpenStreetMap (map tiles on the search map) and, only with your consent, Google Analytics. Your browser connects to them directly, so they receive your IP address. {{Hosting provider, if the website or database is hosted by a third party}}.",
          "We do not sell your information. We disclose it to authorities only where the law requires it.",
        ],
      },
      {
        h: "How long we keep it",
        list: [
          "Accounts, listings and saved invitations: until you delete them.",
          "Sign-in sessions: 14 days, or until you sign out.",
          "Enquiries: {{retention period for enquiries}}. If you delete your account, enquiries you sent stay with the vendor you sent them to, without the link to your account.",
        ],
      },
      {
        h: "Your choices and rights",
        list: [
          "You can see and correct your details under Profile in your dashboard, and change your password under Settings (this signs out your other devices).",
          "You can delete your account under Settings. This removes your account, your vendor listing and calendar, and your saved invitation.",
          "You can withdraw analytics consent at any time from \"Cookie settings\" in the footer.",
          `For any other request about your information, contact ${CONTACT}. {{Statutory rights that apply under the governing law, once confirmed}}`,
        ],
      },
      {
        h: "Security",
        p: [
          "Passwords are hashed with scrypt, the session cookie is HttpOnly and SameSite=Lax (and Secure on the live site), sign-in attempts are rate limited and every account action is checked against the account's role on the server. No system is perfectly secure; tell us at the contact address below if you find a problem.",
        ],
      },
      { h: "Children", p: ["Lagan is meant for adults planning a wedding and for wedding businesses. {{Minimum age, once confirmed}}"] },
      { h: "Changes to this policy", p: ["We will update the date at the top when this policy changes, and point out significant changes on the website."] },
      { h: "Contact", p: [`${OPERATOR}, ${CONTACT}, {{postal address}}.`] },
    ],
  },
  "terms-and-conditions": {
    updated: "2 December 2026",
    intro: [`These terms apply to everyone who uses the Lagan website, operated by ${OPERATOR} ("Lagan", "we"). By using the website or creating an account you agree to them.`],
    sections: [
      {
        h: "What Lagan does",
        p: [
          "Lagan lets couples find wedding vendors, send them enquiries and create online wedding invitations, and lets vendors list their business. Lagan is not a party to any agreement between a couple and a vendor, does not process payments and does not guarantee a vendor's availability, prices or work. Check the details directly with the vendor before you book.",
          "Some listings, ratings and reviews on the website may be sample content; the website labels them as such.",
        ],
      },
      {
        h: "Accounts",
        list: [
          "Give accurate information and keep your password to yourself. You are responsible for what happens under your account.",
          "One person or business per account. Administrator accounts are by invitation only.",
          "We may suspend or delete an account that breaks these terms, harms other users or the service, or that is used for spam or fraud.",
        ],
      },
      {
        h: "Vendor listings",
        list: [
          "Vendors are responsible for keeping their listing, prices, packages and calendar accurate and lawful, and for having the right to everything they publish.",
          "Listings go live only after an administrator approves them. We may refuse, edit the visibility of or remove a listing at our discretion.",
          "Reply to enquiries in good faith and use couples' contact details only to answer their enquiry.",
        ],
      },
      {
        h: "Invitations and your content",
        list: [
          "You keep ownership of the names, text and other content you add. You give Lagan permission to store and display it to provide the service.",
          "Only add personal details of other people (family names, addresses, phone numbers) that they are happy to share with your guests. Anyone with your invitation link can read it.",
          "The invitation designs, templates, artwork and software are owned by Lagan or used under licence (credited third-party photographs and music are used under their own licences, shown where they appear). You may share your invitation, but not copy or resell the designs.",
        ],
      },
      {
        h: "Acceptable use",
        list: [
          "Do not try to access other people's accounts or data, interfere with the website, or get around its security or rate limits.",
          "Do not scrape the website, send spam or bulk enquiries, or publish unlawful, misleading or offensive content.",
        ],
      },
      { h: "Third-party links and services", p: ["The website links to and loads content from other services (for example maps and fonts). We are not responsible for their content or practices."] },
      {
        h: "Disclaimers and liability",
        p: ["The website is provided as it is. {{Limitation of liability wording, to be provided by legal counsel}}"],
      },
      { h: "Ending your use", p: ["You can delete your account at any time under Settings. These terms continue to apply to anything that happened before."] },
      { h: "Changes", p: ["We may update these terms; the date at the top shows the latest version. Continuing to use the website after a change means you accept it."] },
      { h: "Governing law", p: ["{{Governing law and courts, once confirmed}}"] },
      { h: "Contact", p: [`${OPERATOR}, {{contact email}}, {{postal address}}.`] },
    ],
  },
};
