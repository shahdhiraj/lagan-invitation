/** Filling the existing digital invitation from the plan, and the export centre. */
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { encodeShared, getSelectedTemplate, getWedding, hasStoredWedding, saveWedding, useStoredWedding, type WeddingData } from "@/data/weddingData";
import { plannerText, type PlannerKey } from "@/i18n/planner";
import { formatAd } from "@/lib/bsdate";
import { stationeryPath } from "@/lib/stationeryPaths";
import { budgetSummary, quotationTotals } from "@/planner/finance";
import { weddingToInvitation, type InvitationExtras } from "@/planner/invitation";
import { label } from "@/planner/labels";
import { canSeeFinance } from "@/planner/permissions";
import { planningDate } from "@/planner/generate";
import { FileList } from "../Files";
import { Card } from "../ui";
import type { SectionProps } from "./shared";
import { money, downloadCsv, cityName, dateText } from "../util";
import { guestRows, taskRows, eventRows, menuRows, stayRows, tripRows } from "../rows";

/** the invitation as it was before anyone typed: the built-in example's family must not appear on a real one */
function blankSample(w: WeddingData): WeddingData {
  const person = { name: "", shortName: "", father: "", mother: "", address: [] };
  return { ...w, introBody: "", groom: { ...person }, bride: { ...person }, events: [], baraat: { departure: "", date: "", from: "", destination: "" }, contact: { name: "", mobile: "" }, sealInitials: "" };
}

export function Invitations(p: SectionProps) {
  const { lang } = p.bench;
  const t = plannerText(lang);
  const a = p.wedding.answers;
  const stored = useStoredWedding();
  const [updated, setUpdated] = useState(false);
  const mine = hasStoredWedding() ? stored : null;
  const template = getSelectedTemplate() ?? "";
  const preview = template ? stationeryPath(lang, template) : stationeryPath(lang);
  const shareUrl = template && mine ? `${window.location.origin}${stationeryPath(lang, template)}#d=${encodeShared(mine)}` : "";
  const named = !!a.brideName && !!a.groomName;
  const dated = p.items.event.some((e) => e.date);

  function fill(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!window.confirm(t.confirmInvite)) return;
    const data = new FormData(e.currentTarget);
    const get = (k: string) => String(data.get(k) ?? "").trim();
    const extras: InvitationExtras = { groomFather: get("groomFather"), groomMother: get("groomMother"), brideFather: get("brideFather"), brideMother: get("brideMother"), contactName: get("contactName"), contactPhone: get("contactPhone") };
    const current = hasStoredWedding() ? getWedding() : blankSample(getWedding());
    const next = weddingToInvitation(a, p.items.event, current, extras, (iso) => formatAd(iso, a.language));
    const message = get("message");
    saveWedding(message ? { ...next, introBody: message } : next);
    setUpdated(true);
    p.bench.toast(t.inviteUpdated);
  }

  async function share() {
    try {
      if (navigator.share) await navigator.share({ url: shareUrl });
      else {
        await navigator.clipboard.writeText(shareUrl);
        p.bench.toast(t.copied);
      }
    } catch {
      /* the share sheet was closed */
    }
  }

  const field = (name: keyof InvitationExtras, value: string) => (
    <label className="lg-field">
      <span className="lg-label">{t[name as PlannerKey]}</span>
      <input className="lg-input" name={name} maxLength={80} defaultValue={value} />
    </label>
  );

  return (
    <div className="space-y-4">
      <Card title={t.invTitle}>
        <p className="lg-hint mb-3">{t.invBody}</p>
        {!named && <p className="lg-status mb-3">{t.needNames} <button type="button" className="lg-link" onClick={() => p.go("settings")}>{t.tSettings}</button></p>}
        {!dated && <p className="lg-status mb-3">{t.needDates} <button type="button" className="lg-link" onClick={() => p.go("timeline")}>{t.tTimeline}</button></p>}
        <form onSubmit={fill} className="pl-form">
          {field("groomFather", mine?.groom.father ?? "")}
          {field("groomMother", mine?.groom.mother ?? "")}
          {field("brideFather", mine?.bride.father ?? "")}
          {field("brideMother", mine?.bride.mother ?? "")}
          {field("contactName", mine?.contact.name ?? "")}
          {field("contactPhone", mine?.contact.mobile ?? "")}
          <label className="lg-field sm:col-span-2">
            <span className="lg-label">{t.inviteMessageLabel}</span>
            <textarea className="lg-input" name="message" rows={3} maxLength={600} />
            <span className="lg-hint">{t.inviteMessageHint}</span>
          </label>
          <div className="sm:col-span-2">
            <button type="submit" className="lg-btn lg-btn--accent" disabled={!named || !dated}>{t.sendToInvite}</button>
            {updated && <p className="lg-status lg-status--ok mt-3" role="status">{t.inviteUpdated}</p>}
          </div>
        </form>
      </Card>
      <Card title={t.tInvitations}>
        <div className="flex flex-wrap gap-2">
          <Link className="lg-btn lg-btn--ghost" to={stationeryPath(lang)}>{t.chooseCard}</Link>
          <Link className="lg-btn lg-btn--ghost" to={stationeryPath(lang, "editor")}>{t.editCard}</Link>
          {template && <Link className="lg-btn lg-btn--ghost" to={preview}>{t.view}</Link>}
          {shareUrl && <button type="button" className="lg-btn lg-btn--ghost" onClick={() => navigator.clipboard.writeText(shareUrl).then(() => p.bench.toast(t.copied), () => window.prompt(t.copy, shareUrl))}>{t.copy}</button>}
          {shareUrl && <button type="button" className="lg-btn lg-btn--accent" onClick={() => void share()}>{t.inviteShare}</button>}
          <button type="button" className="lg-btn lg-btn--ghost" onClick={() => p.go("rsvp")}>{t.tRsvp}</button>
        </div>
        <p className="lg-hint mt-3">{t.inviteQrNote}</p>
      </Card>
    </div>
  );
}

export function Documents(p: SectionProps) {
  const { lang } = p.bench;
  const t = plannerText(lang);
  const finance = canSeeFinance(p.role);
  const a = p.wedding.answers;
  const { items } = p;
  const s = budgetSummary(a.budget, items.expense, items.payment, p.wedding.allocation);
  const eventName = (id: string) => items.event.find((e) => e.id === id)?.name ?? "";
  const npr = (paisa: number | null) => (paisa === null ? "" : paisa / 100);
  const expenseTitle = (id: string) => items.expense.find((e) => e.id === id)?.title ?? "";

  const planRows = () => [
    ["Lagan wedding plan"],
    ["couple", [a.brideName, a.groomName].filter(Boolean).join(" & ")],
    ["date", planningDate(a)],
    ["city", cityName(a.city, lang)],
    ["guests", a.guests],
    ...(finance ? [["budget (NPR)", npr(a.budget)], ["projected (NPR)", npr(s.projected)], ["paid (NPR)", npr(s.paid)]] : []),
    [],
    ...eventRows(items.event),
    [],
    ...taskRows(items.task),
  ];

  const files: [string, string, () => unknown[][]][] = [
    [t.fullPlan, "wedding-plan.csv", planRows],
    ...(finance
      ? ([
          [t.tBudget, "budget.csv", () => [["category", "planned (NPR)", "projected (NPR)", "paid (NPR)"], ...s.byCategory.map((c) => [label("category", c.category, lang), npr(c.planned), npr(c.projected), npr(c.paid)])]],
          [t.tExpenses, "expenses.csv", () => [["title", "category", "ceremony", "vendor", "estimated (NPR)", "quoted (NPR)", "agreed (NPR)", "pay by", "who pays", "cancelled", "notes"], ...items.expense.map((e) => [e.title, label("category", e.category, lang), eventName(e.eventId), e.vendor, npr(e.estimated), npr(e.quoted), npr(e.confirmed), e.deadline, e.contributor, e.cancelled ? "yes" : "", e.notes])]],
          [t.payments, "payments.csv", () => [["expense", "amount (NPR)", "refunded (NPR)", "status", "method", "date", "reference", "notes"], ...items.payment.map((x) => [expenseTitle(x.expenseId), npr(x.amount), npr(x.refunded), x.status, x.method, x.date, x.reference, x.notes])]],
          [t.tQuotations, "quotations.csv", () => [["vendor", "service", "status", "guests", "total (NPR)", "deposit (NPR)", "valid until", "terms", "cancellation"], ...items.quotation.map((q) => [q.vendor, q.service, q.status, q.guests, npr(quotationTotals(q).total), npr(q.deposit), q.validUntil, q.terms, q.cancellation])]],
          [t.tBookings, "bookings.csv", () => [["vendor", "service", "date", "guests", "amount (NPR)", "deposit (NPR)", "status", "notes"], ...items.booking.map((b) => [b.vendor, b.service, b.date, b.guests, npr(b.amount), npr(b.deposit), b.status, b.notes])]],
        ] as [string, string, () => unknown[][]][])
      : []),
    [t.tGuests, "guests.csv", () => guestRows(items.guest, items.table)],
    [t.tRsvp, "rsvp.csv", () => [["name", "invited", "status", "attending", "meal", "needs room", "needs transport"], ...items.guest.map((g) => [g.name, g.party, g.status, g.attending, g.meal, g.accommodation ? "yes" : "", g.transport ? "yes" : ""])]],
    [t.tSeating, "seating.csv", () => [["table", "seats", "guest", "people"], ...items.table.flatMap((x) => items.guest.filter((g) => g.tableId === x.id && g.status !== "declined").map((g) => [x.name, x.size, g.name, (g.status === "attending" && g.attending) || g.party]))]],
    [t.runSheet, "run-sheet.csv", () => eventRows(items.event)],
    [t.tChecklist, "checklist.csv", () => taskRows(items.task)],
    [t.menuTitle, "menu.csv", () => menuRows(items.menu, eventName)],
    [t.tStay, "accommodation.csv", () => stayRows(items.stay)],
    [t.tTransport, "transport.csv", () => tripRows(items.trip)],
    [t.shortlistTitle, "vendor-shortlist.csv", () => [["name", "page", "notes"], ...items.shortlist.map((x) => [x.name, `${window.location.origin}/${lang}/v/${x.vendorSlug}`, x.notes])]],
  ];

  return (
    <div className="space-y-4">
      <div className="no-print">
      <Card title={t.docsTitle}>
        <p className="lg-hint mb-3">{t.docsBody}</p>
        <ul className="flex flex-wrap gap-2">
          {files.map(([name, file, rows]) => (
            <li key={file}>
              <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" onClick={() => downloadCsv(file, rows())}>{name} (CSV)</button>
            </li>
          ))}
        </ul>
        <button type="button" className="lg-btn lg-btn--accent mt-4" onClick={() => window.print()}>{t.print}: {t.fullPlan}</button>
      </Card>
      </div>

      <div className="no-print">
        <Card title={t.filesTitle}>
          <FileList p={p} docs={p.documents} />
        </Card>
      </div>

      {/* what the printed page holds */}
      <section className="pl-card space-y-4 text-sm">
        <div>
          <p className="font-display text-2xl">Lagan · {[a.brideName, a.groomName].filter(Boolean).join(" & ") || t.mineTitle}</p>
          <p className="text-muted">{[dateText(planningDate(a), lang), cityName(a.city, lang)].filter(Boolean).join(" · ")}</p>
        </div>
        {finance && <p>{t.budget}: {money(a.budget, lang)} · {t.projected}: {money(s.projected, lang)} · {t.paid}: {money(s.paid, lang)}</p>}
        <div>
          <h3 className="font-semibold">{t.runSheet}</h3>
          <ul>{items.event.map((e) => <li key={e.id}>{[dateText(e.date, lang) || t.dateOpen, e.start, e.name, e.venue, e.coordinator].filter(Boolean).join(" · ")}</li>)}</ul>
        </div>
        <div>
          <h3 className="font-semibold">{t.tChecklist}</h3>
          <ul>{items.task.map((x) => <li key={x.id}>{x.status === "done" ? "☑" : "☐"} {[x.title, dateText(x.due, lang), x.assignee].filter(Boolean).join(" · ")}</li>)}</ul>
        </div>
      </section>
    </div>
  );
}
