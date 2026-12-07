/**
 * The printed pages Lagan makes: one letterhead, footer and type for every document, and the quotation itself.
 * Everything a person typed goes through `esc`; the page carries a policy that runs no script and fetches nothing.
 * The same HTML is the on-screen preview and the source of the PDF.
 */
import qrcode from "qrcode-generator";
import NepaliDate from "nepali-date-converter";
import { quotationTotals, lineAmount } from "../src/planner/finance.ts";
import { groupedRupees, rupees, rupeesInWords } from "../src/planner/words.ts";

export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const lines = (v) => String(v ?? "").split(/\r?\n/).map((x) => x.replace(/^\s*[-•*]\s*/, "").trim()).filter(Boolean);
const para = (v) => esc(v).replace(/\r?\n/g, "<br>");
/** a CSS string: used only in the page margin boxes */
const cssString = (v) => `"${String(v ?? "").replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/</g, "\\3C ").replace(/\r?\n/g, "\\A ")}"`;

/* ---------- words ---------- */

const W = {
  en: {
    quotation: "QUOTATION", revised: "REVISED QUOTATION", estimate: "WEDDING COST ESTIMATE", comparison: "QUOTATION COMPARISON",
    notQuote: "ESTIMATE — NOT A VENDOR QUOTATION", draft: "DRAFT", expired: "EXPIRED", withdrawn: "WITHDRAWN", superseded: "SUPERSEDED",
    reference: "Reference", issued: "Issue date", version: "Version", validUntil: "Valid until", notStated: "To be confirmed", notNumbered: "Given when issued",
    issuedBy: "Issued by", preparedFor: "Prepared for", preparedBy: "Prepared by", phone: "Phone", email: "Email", address: "Address", website: "Website", office: "Office", pan: "PAN", vat: "VAT no.", stated: "as stated by the vendor",
    subject: "Subject", intro: "Thank you for your enquiry. We are pleased to quote for the services listed below, on the terms that follow.",
    event: "Event", date: "Date", time: "Time", location: "Location", guests: "Guests",
    sn: "S.N.", description: "Description", qty: "Qty", unit: "Unit", rate: "Rate", amount: "Amount", included: "Included", less: "less discount",
    optionalHead: "Optional items (not part of the total)",
    subtotal: "Subtotal", lineDiscounts: "Item discounts", discount: "Discount", serviceCharge: "Service charge", tax: "Tax", total: "Grand total", totalPending: "Total before tax", payable: "Final payable amount", payablePending: "Pending: tax treatment not confirmed", noTax: "No tax charged", deposit: "Advance / deposit", balance: "Balance after advance", words: "In words",
    inclusions: "Included in this price", exclusions: "Not included", payment: "Payment schedule", step: "Payment", when: "When", terms: "Terms and conditions", cancellation: "Cancellation and refunds", notes: "Notes", platformNote: "A note from Lagan (the platform, not the vendor)",
    disclaimer: "This is a quotation. It is not a tax invoice, a booking confirmation or a signed contract. Dates are held only when the vendor confirms the booking.",
    forVendor: "For the vendor", forCustomer: "Customer acceptance", signature: "Signature", nameRole: "Name and role", name: "Name",
    record: "Issued electronically through Lagan", by: "by", at: "on", acceptedOnline: "Accepted online by the customer on",
    verify: "Scan to check this document with Lagan", page: "Page", of: "of", tbc: "To be confirmed", product: "Wedding Marketplace & AI Planner", generated: "Generated through Lagan",
    units: { fixed: "fixed", plate: "per plate", guest: "per guest", event: "per event", package: "per package", day: "per day", hour: "per hour", item: "item", vehicle: "per vehicle", room_night: "room night" },
  },
  ne: {
    quotation: "दरभाउ पत्र", revised: "संशोधित दरभाउ पत्र", estimate: "विवाह खर्च अनुमान", comparison: "दरभाउ तुलना",
    notQuote: "अनुमान — विक्रेताको दरभाउ पत्र होइन", draft: "मस्यौदा", expired: "म्याद सकिएको", withdrawn: "फिर्ता लिइएको", superseded: "पुरानो संस्करण",
    reference: "सन्दर्भ नं.", issued: "जारी मिति", version: "संस्करण", validUntil: "मान्य मिति", notStated: "पुष्टि हुन बाँकी", notNumbered: "जारी गर्दा दिइन्छ",
    issuedBy: "जारीकर्ता", preparedFor: "ग्राहक", preparedBy: "तयार पार्ने", phone: "फोन", email: "इमेल", address: "ठेगाना", website: "वेबसाइट", office: "कार्यालय", pan: "प्यान", vat: "भ्याट नं.", stated: "विक्रेताले बताएअनुसार",
    subject: "विषय", intro: "सोधपुछका लागि धन्यवाद। तल उल्लेखित सेवाहरूको दर र सर्त यसप्रकार छन्।",
    event: "समारोह", date: "मिति", time: "समय", location: "स्थान", guests: "पाहुना",
    sn: "क्र.सं.", description: "विवरण", qty: "परिमाण", unit: "एकाइ", rate: "दर", amount: "रकम", included: "समावेश", less: "छुट घटाई",
    optionalHead: "ऐच्छिक सेवा (जम्मा रकममा समावेश छैन)",
    subtotal: "उप-जम्मा", lineDiscounts: "सेवागत छुट", discount: "छुट", serviceCharge: "सेवा शुल्क", tax: "कर", total: "कुल जम्मा", totalPending: "कर अघिको जम्मा", payable: "तिर्नुपर्ने अन्तिम रकम", payablePending: "कर सम्बन्धी पुष्टि हुन बाँकी", noTax: "कर लाग्दैन", deposit: "अग्रिम रकम", balance: "अग्रिमपछि बाँकी", words: "अक्षरेपी",
    inclusions: "यस दरमा समावेश", exclusions: "समावेश नभएका", payment: "भुक्तानी तालिका", step: "भुक्तानी", when: "कहिले", terms: "नियम र सर्तहरू", cancellation: "रद्द र फिर्ता नीति", notes: "कैफियत", platformNote: "लगनको टिप्पणी (प्लेटफर्मको, विक्रेताको होइन)",
    disclaimer: "यो दरभाउ पत्र हो। यो कर बिजक, बुकिङ पुष्टि वा हस्ताक्षरित सम्झौता होइन। विक्रेताले बुकिङ पुष्टि गरेपछि मात्र मिति सुरक्षित हुन्छ।",
    forVendor: "विक्रेताको तर्फबाट", forCustomer: "ग्राहकको स्वीकृति", signature: "हस्ताक्षर", nameRole: "नाम र पद", name: "नाम",
    record: "लगनमार्फत विद्युतीय रूपमा जारी", by: "जारीकर्ता", at: "मिति", acceptedOnline: "ग्राहकले अनलाइन स्वीकार गरेको मिति",
    verify: "यो कागजात लगनमा जाँच्न स्क्यान गर्नुहोस्", page: "पृष्ठ", of: "/", tbc: "पुष्टि हुन बाँकी", product: "Wedding Marketplace & AI Planner", generated: "लगनमार्फत तयार",
    units: { fixed: "एकमुष्ट", plate: "प्रति प्लेट", guest: "प्रति पाहुना", event: "प्रति समारोह", package: "प्रति प्याकेज", day: "प्रति दिन", hour: "प्रति घण्टा", item: "वटा", vehicle: "प्रति सवारी", room_night: "कोठा-रात" },
  },
  hi: {
    quotation: "कोटेशन", revised: "संशोधित कोटेशन", estimate: "विवाह खर्च अनुमान", comparison: "कोटेशन तुलना",
    notQuote: "अनुमान — यह विक्रेता का कोटेशन नहीं है", draft: "मसौदा", expired: "समय समाप्त", withdrawn: "वापस लिया गया", superseded: "पुराना संस्करण",
    reference: "संदर्भ सं.", issued: "जारी तिथि", version: "संस्करण", validUntil: "मान्य तिथि", notStated: "पुष्टि होनी बाकी", notNumbered: "जारी करने पर मिलेगा",
    issuedBy: "जारीकर्ता", preparedFor: "ग्राहक", preparedBy: "तैयार करने वाले", phone: "फ़ोन", email: "ईमेल", address: "पता", website: "वेबसाइट", office: "कार्यालय", pan: "पैन", vat: "वैट सं.", stated: "विक्रेता के अनुसार",
    subject: "विषय", intro: "पूछताछ के लिए धन्यवाद। नीचे दी गई सेवाओं की दरें और शर्तें इस प्रकार हैं।",
    event: "समारोह", date: "तिथि", time: "समय", location: "स्थान", guests: "मेहमान",
    sn: "क्र.", description: "विवरण", qty: "मात्रा", unit: "इकाई", rate: "दर", amount: "राशि", included: "शामिल", less: "छूट घटाकर",
    optionalHead: "वैकल्पिक सेवाएँ (कुल राशि में शामिल नहीं)",
    subtotal: "उप-योग", lineDiscounts: "सेवा-वार छूट", discount: "छूट", serviceCharge: "सेवा शुल्क", tax: "कर", total: "कुल योग", totalPending: "कर से पहले का योग", payable: "अंतिम देय राशि", payablePending: "कर की पुष्टि बाकी है", noTax: "कोई कर नहीं", deposit: "अग्रिम राशि", balance: "अग्रिम के बाद शेष", words: "शब्दों में",
    inclusions: "इस दर में शामिल", exclusions: "शामिल नहीं", payment: "भुगतान कार्यक्रम", step: "भुगतान", when: "कब", terms: "नियम और शर्तें", cancellation: "रद्दीकरण और धनवापसी", notes: "टिप्पणी", platformNote: "लगन की टिप्पणी (प्लेटफ़ॉर्म की, विक्रेता की नहीं)",
    disclaimer: "यह कोटेशन है। यह कर चालान, बुकिंग पुष्टि या हस्ताक्षरित अनुबंध नहीं है। विक्रेता के बुकिंग पुष्टि करने पर ही तिथि सुरक्षित होती है।",
    forVendor: "विक्रेता की ओर से", forCustomer: "ग्राहक की स्वीकृति", signature: "हस्ताक्षर", nameRole: "नाम और पद", name: "नाम",
    record: "लगन के माध्यम से इलेक्ट्रॉनिक रूप से जारी", by: "जारीकर्ता", at: "तिथि", acceptedOnline: "ग्राहक द्वारा ऑनलाइन स्वीकृति की तिथि",
    verify: "इस दस्तावेज़ को लगन पर जाँचने के लिए स्कैन करें", page: "पृष्ठ", of: "/", tbc: "पुष्टि होनी बाकी", product: "Wedding Marketplace & AI Planner", generated: "लगन के माध्यम से तैयार",
    units: { fixed: "एकमुश्त", plate: "प्रति प्लेट", guest: "प्रति मेहमान", event: "प्रति समारोह", package: "प्रति पैकेज", day: "प्रति दिन", hour: "प्रति घंटा", item: "नग", vehicle: "प्रति वाहन", room_night: "कमरा-रात" },
  },
};
export const docWords = (lang) => W[lang] ?? W.en;

const BS_EN = ["Baisakh", "Jestha", "Asar", "Shrawan", "Bhadra", "Ashwin", "Kartik", "Mangsir", "Poush", "Magh", "Falgun", "Chaitra"];
const BS_NE = ["बैशाख", "जेठ", "असार", "साउन", "भदौ", "असोज", "कात्तिक", "मंसिर", "पुस", "माघ", "फागुन", "चैत"];

/** "5 December 2026 (19 Mangsir 2083 BS)"; "" for no date */
export function docDate(iso, lang, { bs = true } = {}) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso ?? ""));
  if (!m) return "";
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const ad = new Intl.DateTimeFormat({ en: "en-GB", ne: "ne-NP", hi: "hi-IN" }[lang] ?? "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC", calendar: "gregory", numberingSystem: "latn" }).format(Date.UTC(y, mo - 1, d));
  if (!bs) return ad;
  try {
    const n = new NepaliDate(new Date(y, mo - 1, d));
    const month = (lang === "en" ? BS_EN : BS_NE)[n.getMonth()];
    return `${ad} (${n.getDate()} ${month} ${n.getYear()} ${lang === "en" ? "BS" : "वि.सं."})`;
  } catch {
    return ad; // outside the range the calendar covers
  }
}
/** an instant, shown in Nepal time */
export const docStamp = (iso) => (iso ? `${new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kathmandu" }).format(new Date(iso))} NPT` : "");

/* ---------- the shell ---------- */

const LOGO = `<svg viewBox="0 0 34 34" width="34" height="34" aria-hidden="true"><path d="M6 31V17a11 11 0 0 1 22 0v14" fill="none" stroke="#AF103D" stroke-width="3" stroke-linecap="round"/><g fill="#e8a317">${[[21.5, 16], [20.18, 19.18], [17, 20.5], [13.82, 19.18], [12.5, 16], [13.82, 12.82], [17, 11.5], [20.18, 12.82]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3"/>`).join("")}</g><circle cx="17" cy="16" r="2.6" fill="#AF103D"/></svg>`;

const CSS = `
*{box-sizing:border-box}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;color:#281A20;font:9.5pt/1.45 LaganSans,LaganDeva,sans-serif;overflow-wrap:anywhere}
:lang(ne),:lang(hi){line-height:1.6}
h1,h2,h3,p{margin:0}
.head{display:flex;justify-content:space-between;gap:12pt;align-items:flex-start;border-bottom:2pt solid #AF103D;padding-bottom:8pt}
.brand{display:flex;gap:8pt;align-items:center}
.brand b{display:block;font-size:19pt;line-height:1.3;color:#AF103D}
.brand span{display:block;font-size:8pt;color:#75686E}
.title{text-align:right}
.title h1{font-size:15pt;letter-spacing:.04em;color:#AF103D}
.title h1 small{display:block;font-size:9pt;color:#75686E;letter-spacing:0}
.title dl{margin:4pt 0 0;display:grid;grid-template-columns:auto auto;gap:1pt 8pt;justify-content:end;font-size:8.5pt}
.title dt{color:#75686E}.title dd{margin:0;font-weight:700}
.banner{margin:8pt 0 0;padding:5pt 8pt;border:1pt solid #AF103D;background:#FDF3F5;color:#AF103D;font-weight:700;text-align:center}
.parties{display:grid;grid-template-columns:1fr 1fr;gap:12pt;margin-top:10pt}
.box{border:1pt solid #ECDDE2;border-radius:4pt;padding:7pt 9pt;break-inside:avoid}
h2{font-size:8pt;text-transform:uppercase;letter-spacing:.06em;color:#AF103D;margin:0 0 3pt;break-after:avoid}
.box strong{font-size:10.5pt}
.muted{color:#75686E}
.small{font-size:8pt}
.block{margin-top:10pt}
.facts{display:grid;grid-template-columns:repeat(3,1fr);gap:4pt 10pt;background:#FDF3F5;border-radius:4pt;padding:7pt 9pt;break-inside:avoid}
.facts div span{display:block;font-size:7.5pt;color:#75686E}
.facts div b{font-size:9pt}
table{width:100%;border-collapse:collapse;margin-top:4pt}
thead{display:table-header-group}
th{background:#FDF3F5;color:#281A20;text-align:left;font-size:8pt;padding:5pt 5pt;border-bottom:1pt solid #AF103D}
td{padding:4.5pt 5pt;border-bottom:1pt solid #ECDDE2;vertical-align:top}
tr{break-inside:avoid}
.num{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.num .small,.num small{white-space:normal}
table.items{table-layout:fixed}
table.items th{padding-left:4pt;padding-right:4pt}table.items td{padding-left:4pt;padding-right:4pt}
.keep{break-inside:avoid}
.sums{margin:6pt 0 0 auto;width:68%}
.sums td{border:0;padding:2pt 5pt}
.sums td:first-child{width:46%}
.sums tr.grand td{border-top:1.5pt solid #281A20;font-weight:700;font-size:11pt;padding-top:4pt}
.words{margin-top:5pt;font-size:8.5pt}
.two{display:grid;grid-template-columns:1fr 1fr;gap:12pt}
ul{margin:2pt 0 0;padding-left:12pt}
.sign{display:grid;grid-template-columns:1fr 1fr;gap:24pt;margin-top:30pt;break-inside:avoid}
.sign div{border-top:1pt solid #281A20;padding-top:3pt;font-size:8pt}
.foot-record{display:flex;gap:12pt;align-items:center;justify-content:space-between;margin-top:12pt;border-top:1pt solid #ECDDE2;padding-top:7pt;break-inside:avoid}
.qr{width:68pt;flex:none}.qr svg{display:block;width:100%;height:auto}
.mark{position:fixed;top:42%;left:0;right:0;text-align:center;font-size:76pt;font-weight:700;color:#AF103D;opacity:.1;transform:rotate(-28deg);pointer-events:none;z-index:9}
@media screen{body{padding:18px;font-size:13px;background:#fff}table{font-size:12px}table.items{min-width:560px}.sums{width:100%;max-width:420px}.screen-scroll{overflow-x:auto}}
@media screen and (max-width:560px){.head{flex-direction:column}.title{text-align:left}.title dl{justify-content:start}.parties,.two,.facts{grid-template-columns:1fr}.sign{grid-template-columns:1fr}}
`;

/**
 * @param {{ lang: string, fileTitle: string, heading: string, meta: [string, string][], platform: object, body: string,
 *   watermark?: string, reference?: string, landscape?: boolean, fonts?: string }} o
 */
export function shell({ lang, fileTitle, heading, meta, platform, body, watermark = "", reference = "", landscape = false, fonts = "" }) {
  const w = docWords(lang);
  const brand = platform.brandName || "Lagan";
  const product = platform.tagline || w.product;
  const contacts = [platform.phone, platform.phone2, platform.email, platform.website].filter(Boolean).join("  ·  ");
  const footer = [`${brand} — ${product}`, contacts, platform.address, platform.footerNote || w.generated].filter(Boolean).join("\n");
  const page = `@page{size:A4 ${landscape ? "landscape" : "portrait"};margin:16mm 18mm 24mm;
@bottom-left{content:${cssString(footer)};white-space:pre-wrap;width:70%;font:7pt/1.4 LaganSans,LaganDeva,sans-serif;color:#75686E;vertical-align:top;padding-top:3mm;border-top:.6pt solid #ECDDE2}
@bottom-right{content:${cssString(reference ? `${reference}\n` : "")} ${cssString(`${w.page} `)} counter(page) ${cssString(` ${w.of} `)} counter(pages);white-space:pre-wrap;text-align:right;width:30%;font:7pt/1.4 LaganSans,LaganDeva,sans-serif;color:#75686E;vertical-align:top;padding-top:3mm;border-top:.6pt solid #ECDDE2}}`;
  const english = lang !== "en" ? `<small>${esc(W.en[Object.keys(W[lang] ?? {}).find((k) => W[lang][k] === heading)] ?? "")}</small>` : "";
  return `<!DOCTYPE html>
<html lang="${esc(lang)}"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:; img-src data:">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fileTitle)}</title>
<style>${fonts}${page}${CSS}</style></head><body>
${watermark ? `<div class="mark">${esc(watermark)}</div>` : ""}
<header class="head">
<div class="brand">${LOGO}<div><b>${esc(brand)}</b><span>${esc(product)}</span>${platform.motto ? `<span>${esc(platform.motto)}</span>` : ""}</div></div>
<div class="title"><h1>${esc(heading)}${english}</h1><dl>${meta.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl></div>
</header>
${body}
</body></html>`;
}

export function qrSvg(url) {
  const q = qrcode(0, "M");
  q.addData(url);
  q.make();
  return q.createSvgTag({ cellSize: 2, margin: 0, scalable: true });
}

/* ---------- the quotation ---------- */

const row = (k, v, cls = "") => `<tr${cls ? ` class="${cls}"` : ""}><td>${esc(k)}</td><td class="num">${esc(v)}</td></tr>`;

function itemsTable(w, items, start = 1) {
  const unit = (u) => w.units[u] ?? u;
  return `<div class="screen-scroll"><table class="items"><colgroup>${[7, 36, 8, 13, 17, 19].map((p) => `<col style="width:${p}%">`).join("")}</colgroup><thead><tr><th>${esc(w.sn)}</th><th>${esc(w.description)}</th><th class="num">${esc(w.qty)}</th><th>${esc(w.unit)}</th><th class="num">${esc(w.rate)} (Rs.)</th><th class="num">${esc(w.amount)} (Rs.)</th></tr></thead><tbody>${items
    .map(
      (x, i) => `<tr><td>${start + i}</td><td><b>${esc(x.name)}</b>${x.detail ? `<div class="small muted">${para(x.detail)}</div>` : ""}</td><td class="num">${esc(x.qty)}</td><td>${esc(unit(x.unit || "item"))}</td><td class="num">${x.included ? "—" : esc(groupedRupees(x.unitPrice))}</td><td class="num">${x.included ? esc(w.included) : esc(groupedRupees(lineAmount(x)))}${!x.included && x.discount ? `<div class="small muted">${esc(w.less)} ${esc(rupees(Math.min(x.discount, x.qty * x.unitPrice)))}</div>` : ""}</td></tr>`,
    )
    .join("")}</tbody></table></div>`;
}

const bullets = (w, title, value) => {
  const list = lines(value);
  return `<div class="keep"><h2>${esc(title)}</h2>${list.length ? `<ul>${list.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p class="muted">${esc(w.tbc)}</p>`}</div>`;
};
const section = (title, value) => (value ? `<div class="block"><h2>${esc(title)}</h2><p>${para(value)}</p></div>` : "");

/**
 * @param {{ lang: string, q: object, platform: object, issuer: object, customer: object, reference: string, version: number,
 *   issuedAt: string, issuedBy: string, state: ""|"draft"|"expired"|"withdrawn", acceptedAt?: string, verifyUrl?: string, fonts?: string }} o
 */
export function quotationHtml({ lang, q, platform, issuer, customer, reference, version, issuedAt, issuedBy, state, acceptedAt = "", verifyUrl = "", fonts = "" }) {
  const w = docWords(lang);
  const draft = state === "draft";
  const t = quotationTotals(q);
  const heading = version > 1 ? w.revised : w.quotation;
  const meta = [
    [w.reference, reference || w.notNumbered],
    [w.issued, draft ? "—" : docDate(issuedAt, lang, { bs: false })],
    [w.version, draft ? `V0 · ${w.draft}` : `V${version}`],
    [w.validUntil, q.validUntil ? docDate(q.validUntil, lang, { bs: false }) : w.notStated],
  ];
  const who = (label, name, rows, note = "") =>
    `<div class="box"><h2>${esc(label)}</h2><strong>${esc(name)}</strong>${rows.filter(([, v]) => v).map(([k, v]) => `<div class="small">${k ? `<span class="muted">${esc(k)}:</span> ` : ""}${esc(v)}</div>`).join("")}${note ? `<div class="small muted">${esc(note)}</div>` : ""}</div>`;
  const facts = [
    [w.event, q.eventName || q.service],
    [w.date, docDate(q.date, lang) || w.notStated],
    [w.time, q.eventTime],
    [w.location, q.location],
    [w.guests, q.guests ? String(q.guests) : ""],
  ].filter(([, v]) => v);

  const main = q.items.filter((x) => !x.optional);
  const extras = q.items.filter((x) => x.optional);
  const sums = [row(w.subtotal, rupees(t.subtotal))];
  if (t.lineDiscounts) sums.push(row(w.lineDiscounts, `- ${rupees(t.lineDiscounts)}`));
  if (t.discount) sums.push(row(w.discount, `- ${rupees(t.discount)}`));
  if (t.serviceCharge) sums.push(row(`${w.serviceCharge} (${q.serviceChargePct}%)`, rupees(t.serviceCharge)));
  if (t.tax) sums.push(row(`${q.taxLabel || w.tax} (${q.taxPct}%)`, rupees(t.tax)));
  if (q.taxMode === "none") sums.push(row(q.taxLabel || w.tax, w.noTax));
  sums.push(row(t.taxPending ? w.totalPending : w.total, rupees(t.total), "grand"));
  if (t.taxPending) sums.push(row(w.payable, w.payablePending));
  if (q.deposit > 0) {
    sums.push(row(w.deposit, rupees(q.deposit)));
    sums.push(row(w.balance, t.taxPending ? w.payablePending : rupees(t.balance)));
  }

  const steps = q.paymentSteps ?? [];
  const payment = steps.length
    ? `<table><thead><tr><th>${esc(w.step)}</th><th>${esc(w.when)}</th><th class="num">${esc(w.amount)}</th></tr></thead><tbody>${steps
        .map((s) => `<tr><td>${esc(s.label)}${s.pct ? ` (${s.pct}%)` : ""}</td><td>${esc(s.due || w.tbc)}</td><td class="num">${esc(s.amount ? rupees(s.amount) : s.pct && !t.taxPending ? rupees(Math.round((t.total * s.pct) / 100)) : w.tbc)}</td></tr>`)
        .join("")}</tbody></table>`
    : `<p class="muted">${esc(w.tbc)}</p>`;

  const body = `
<div class="parties">
${who(w.issuedBy, issuer.name, [["", issuer.legalName], ["", issuer.category], [w.address, issuer.address], [w.phone, issuer.phone], [w.email, issuer.email], [w.pan, issuer.pan], [w.vat, issuer.vat]], issuer.pan || issuer.vat ? w.stated : "")}
${who(w.preparedFor, customer.name || w.tbc, [[w.phone, customer.phone], [w.email, customer.email]])}
</div>
<div class="block">
${q.subject ? `<p><b>${esc(w.subject)}: ${esc(q.subject)}</b></p>` : ""}
<p>${para(q.intro || issuer.intro || w.intro)}</p>
</div>
${facts.length ? `<div class="block facts">${facts.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join("")}</div>` : ""}
<div class="block">${itemsTable(w, main)}</div>
<div class="keep">
<table class="sums"><tbody>${sums.join("")}</tbody></table>
<p class="words"><b>${esc(w.words)}:</b> ${esc(rupeesInWords(t.total))}${t.taxPending ? ` <span class="muted">(${esc(w.totalPending)})</span>` : ""}</p>
</div>
${extras.length ? `<div class="block"><h2>${esc(w.optionalHead)}</h2>${itemsTable(w, extras, main.length + 1)}</div>` : ""}
<div class="block two">${bullets(w, w.inclusions, q.inclusions)}${bullets(w, w.exclusions, q.exclusions)}</div>
<div class="block keep"><h2>${esc(w.payment)}</h2>${payment}</div>
${section(w.terms, q.terms)}
${section(w.cancellation, q.cancellation)}
${section(w.notes, q.notes)}
${section(w.platformNote, platform.disclaimer)}
<div class="keep">
<p class="block small muted">${esc(w.disclaimer)}</p>
<div class="sign">
<div>${esc(w.forVendor)}: ${esc(issuer.name)}<br>${esc(w.nameRole)}: ${esc([q.representative, q.representativeRole].filter(Boolean).join(", "))}<br>${esc(w.signature)}:</div>
<div>${esc(w.forCustomer)}<br>${esc(w.name)}:<br>${esc(w.signature)}:</div>
</div>
${
  draft
    ? ""
    : `<div class="foot-record"><div class="small"><b>${esc(w.record)}</b><br>${esc(reference)} · V${version}<br>${esc(w.by)}: ${esc(issuedBy)} · ${esc(w.at)} ${esc(docStamp(issuedAt))}${acceptedAt ? `<br>${esc(w.acceptedOnline)} ${esc(docStamp(acceptedAt))}` : ""}${verifyUrl ? `<br><span class="muted">${esc(w.verify)}: ${esc(verifyUrl)}</span>` : ""}</div>${verifyUrl ? `<div class="qr">${qrSvg(verifyUrl)}</div>` : ""}</div>`
}
</div>`;

  return shell({ lang, fileTitle: quotationFileName(reference, version), heading, meta, platform, body, reference, fonts, watermark: state ? w[state] : "" });
}

/** "Lagan_Quotation_2026_000125_V1": no names or other personal details */
export function quotationFileName(reference, version) {
  const m = /^LAG-QTN-(\d{4})-(\d+)$/.exec(reference ?? "");
  return m ? `Lagan_Quotation_${m[1]}_${m[2]}_V${version}` : "Lagan_Quotation_Draft";
}
