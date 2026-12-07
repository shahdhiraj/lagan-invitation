/** Overview, checklist with family comments, ceremony timeline and run sheet, shortlisted vendors, wedding settings. */
import { useState } from "react";
import { Link } from "react-router-dom";
import { plannerText, type PlannerKey } from "@/i18n/planner";
import { num } from "@/lib/format";
import { weddingApi } from "@/lib/plannerApi";
import { stationeryPath } from "@/lib/stationeryPaths";
import { getSelectedTemplate } from "@/data/weddingData";
import { calendarEntries } from "@/planner/calendar";
import { budgetSummary, quotationTotals } from "@/planner/finance";
import { daysBetween, nepalTodayIso, planningDate } from "@/planner/generate";
import { label } from "@/planner/labels";
import { canEditWedding, canSeeFinance } from "@/planner/permissions";
import { placeBySlug, PLACES } from "@/planner/places";
import { PRIORITY_LEVELS, TASK_STAGES, TASK_STATUSES } from "@/planner/schema";
import { EVENT_KEYS, type Task, type WeddingEventItem } from "@/planner/types";
import { CommentButton } from "../Comments";
import { FilesButton } from "../Files";
import { RecordForm, RecordManager, type FieldDef } from "../RecordManager";
import { PlanCalendar } from "../PlanCalendar";
import { Bars, Card, Empty, Stat } from "../ui";
import { can, coded, labelled, type SectionProps } from "./shared";
import { money, dateText, filled, downloadCsv, errorText, cityName } from "../util";
import { guestCounts, taskRows, eventRows, byDue, byWhen } from "../rows";

const isOverdue = (t: Task, today: string) => t.status !== "done" && !!t.due && t.due < today;

export function Overview(p: SectionProps) {
  const { lang } = p.bench;
  const t = plannerText(lang);
  const a = p.wedding.answers;
  const today = nepalTodayIso();
  const date = planningDate(a);
  const days = date ? daysBetween(today, date) : null;
  const c = guestCounts(p.items.guest);
  const s = budgetSummary(a.budget, p.items.expense, p.items.payment, p.wedding.allocation);
  const finance = canSeeFinance(p.role);
  const done = p.items.task.filter((x) => x.status === "done").length;
  const next = p.items.task.filter((x) => x.status !== "done").sort(byDue).slice(0, 5);
  const confirmed = p.items.booking.filter((x) => ["confirmed", "in_progress", "completed"].includes(x.status)).length;
  const more = (section: string, text: string) => <button type="button" className="lg-link no-print text-sm" onClick={() => p.go(section)}>{text}</button>;
  const quotes = [...p.items.quotation].sort((x, y) => Number(y.id) - Number(x.id)).slice(0, 4);
  const template = getSelectedTemplate() ?? "";
  const mainEvent = p.items.event.find((e) => e.key === "wedding") ?? [...p.items.event].sort(byWhen)[0];

  return (
    <div className="space-y-4">
      <div className="rounded-[var(--r-lg)] border border-line-2 bg-white p-5">
        <p className="font-display text-[28px] leading-tight">{[a.brideName, a.groomName].filter(Boolean).join(" & ") || t.mineTitle}</p>
        <p className="mt-1 text-muted">{[date ? dateText(date, lang) : t.dateOpen, cityName(a.city, lang), a.neighborhood].filter(Boolean).join(" · ")}</p>
        {days !== null && days >= 0 && <p className="mt-2 text-lg font-semibold text-accent">{filled(t.daysLeft, { n: days }, lang)}</p>}
        <p className="mt-2">{more("family", `${t.ovFamily} (${num(p.members.length, lang)})`)}</p>
      </div>

      <div className="pl-grid">
        {finance && (
          <>
            <Stat label={t.budget} value={money(s.budget, lang)} />
            <Stat label={t.projected} value={money(s.projected, lang)} tone="accent" />
            <Stat label={t.confirmed} value={money(s.confirmed, lang)} />
            <Stat label={t.paid} value={money(s.paid, lang)} />
            <Stat label={s.remaining < 0 ? t.overBy : t.remaining} value={money(Math.abs(s.remaining), lang)} tone={s.remaining < 0 ? "err" : undefined} />
          </>
        )}
        <Stat label={t.invited} value={num(c.invited, lang)} />
        <Stat label={t.attending} value={num(c.attending, lang)} />
        <Stat label={t.pendingReplies} value={num(c.pending, lang)} />
        <Stat label={t.tasksDone} value={`${num(done, lang)} / ${num(p.items.task.length, lang)}`} />
        {finance && <Stat label={t.vendorsConfirmed} value={num(confirmed, lang)} />}
      </div>

      <div className="pl-two">
        <Card title={t.nextTasks} aside={more("checklist", t.tChecklist)}>
          {next.length ? (
            <ul className="space-y-1.5 text-sm">
              {next.map((x) => (
                <li key={x.id} className="flex flex-wrap justify-between gap-2">
                  <span>{x.title}</span>
                  <span className={isOverdue(x, today) ? "font-semibold text-err" : "text-muted"}>{isOverdue(x, today) ? `${t.overdue} · ` : ""}{dateText(x.due, lang)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>{t.nothingDue}</Empty>
          )}
        </Card>
        {finance && (
          <Card title={t.upcomingPay} aside={more("expenses", t.tExpenses)}>
            {s.upcoming.length ? (
              <ul className="space-y-1.5 text-sm">
                {s.upcoming.slice(0, 5).map((u) => (
                  <li key={u.expense.id} className="flex flex-wrap justify-between gap-2">
                    <span>{u.expense.title} <span className="text-muted">{dateText(u.expense.deadline, lang)}</span></span>
                    <span className="font-semibold tabular-nums">{money(u.outstanding, lang)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>{t.nothingDue}</Empty>
            )}
          </Card>
        )}
        <Card title={t.tTimeline} aside={more("timeline", t.runSheet)}>
          {p.items.event.length ? (
            <ol className="space-y-1.5 text-sm">
              {[...p.items.event].sort(byWhen).map((e) => (
                <li key={e.id} className="flex flex-wrap justify-between gap-2">
                  <span className="font-medium">{e.name}</span>
                  <span className="text-muted">{[dateText(e.date, lang) || t.dateOpen, e.start, e.venue].filter(Boolean).join(" · ")}</span>
                </li>
              ))}
            </ol>
          ) : (
            <Empty>{t.empty}</Empty>
          )}
        </Card>
        {finance && (
          <Card title={t.allocation} aside={more("budget", t.tBudget)}>
            {s.byCategory.length ? (
              <Bars lang={lang} rows={[...s.byCategory].sort((x, y) => y.projected - x.projected).slice(0, 5).map((x) => ({ label: label("category", x.category, lang), value: x.projected, against: x.planned || undefined }))} />
            ) : (
              <Empty>{t.empty}</Empty>
            )}
          </Card>
        )}
        {finance && (
          <Card title={t.tQuotations} aside={more("quotations", t.view)}>
            {quotes.length ? (
              <ul className="space-y-1.5 text-sm">
                {quotes.map((q) => (
                  <li key={q.id} className="flex flex-wrap justify-between gap-2">
                    <span className="font-medium">{q.vendor} <span className="font-normal text-muted">{t[`qs_${q.status}` as PlannerKey]}</span></span>
                    <span className="tabular-nums">{money(quotationTotals(q).total, lang)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>{t.empty}</Empty>
            )}
          </Card>
        )}
        {finance && (
          <Card title={t.tBookings} aside={more("bookings", t.view)}>
            {p.items.booking.length ? (
              <ul className="space-y-1.5 text-sm">
                {p.items.booking.slice(0, 5).map((b) => (
                  <li key={b.id} className="flex flex-wrap justify-between gap-2">
                    <span className="font-medium">{b.vendor} <span className="font-normal text-muted">{b.service}</span></span>
                    <span>{t[`bs_${b.status}` as PlannerKey]}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>{t.empty}</Empty>
            )}
          </Card>
        )}
        <Card title={t.ovSaved} aside={more("vendors", t.view)}>
          {p.items.shortlist.length ? (
            <ul className="space-y-1.5 text-sm">
              {p.items.shortlist.slice(0, 5).map((x) => (
                <li key={x.id} className="flex flex-wrap justify-between gap-2">
                  <Link className="lg-link" to={`/${lang}/v/${x.vendorSlug}`}>{x.name}</Link>
                  {x.decision && <span>{t[`sd_${x.decision}` as PlannerKey]}</span>}
                </li>
              ))}
            </ul>
          ) : (
            <Empty><Link className="lg-link" to={`/${lang}/venues`}>{t.exploreVenues}</Link></Empty>
          )}
        </Card>
        <Card title={t.ovInvite} aside={more("invitations", t.tInvitations)}>
          <div className="rounded-[var(--r-md)] bg-blush px-4 py-5 text-center">
            <p className="font-display text-2xl leading-tight">{[a.brideName, a.groomName].filter(Boolean).join(" & ") || t.mineTitle}</p>
            <p className="mt-1 text-sm text-muted">{[mainEvent?.date ? dateText(mainEvent.date, lang) : t.dateOpen, mainEvent?.venue].filter(Boolean).join(" · ")}</p>
          </div>
          {template && <Link className="lg-link no-print mt-3 inline-flex min-h-11 items-center" to={stationeryPath(lang, template)}>{t.view}</Link>}
        </Card>
      </div>
      <button type="button" className="lg-btn lg-btn--ghost no-print" onClick={() => p.go("ai-assistant")}>{t.askAi}</button>
    </div>
  );
}

export function Checklist(p: SectionProps) {
  const { lang } = p.bench;
  const t = plannerText(lang);
  const today = nepalTodayIso();
  const [show, setShow] = useState<"open" | "all">("open");
  const fields: FieldDef[] = [
    { name: "title", label: t.title, required: true, wide: true },
    { name: "stage", label: t.when, type: "select", options: [["", t.noStage], ...labelled(lang, "stage", TASK_STAGES)] },
    { name: "assignee", label: t.assignee, hint: t.assignedHint },
    { name: "priority", label: t.priority, type: "select", options: coded(lang, "p_", PRIORITY_LEVELS) },
    { name: "status", label: t.status, type: "select", options: coded(lang, "st_", TASK_STATUSES) },
    { name: "eventId", label: t.event, type: "select", options: [["", t.noEvent], ...p.items.event.map((e): [string, string] => [e.id, e.name])] },
    { name: "vendor", label: t.vendor },
    { name: "due", label: t.due, type: "date" },
    { name: "description", label: t.description, type: "textarea" },
    { name: "notes", label: t.notes, type: "textarea" },
  ];

  async function tick(task: Task, done: boolean) {
    try {
      await weddingApi.change(p.bench.wid, "task", task.id, { status: done ? "done" : "todo" });
      await p.bench.reload();
    } catch (e) {
      p.bench.toast(errorText(e, lang));
    }
  }

  const groups = [...TASK_STAGES, ""].map((stage) => ({
    stage,
    tasks: p.items.task.filter((x) => (x.stage || "") === stage && (show === "all" || x.status !== "done")).sort(byDue),
  }));
  const overdue = p.items.task.filter((x) => isOverdue(x, today)).length;
  const done = p.items.task.filter((x) => x.status === "done").length;

  return (
    <div className="space-y-4">
      <p className="text-sm font-medium">
        {t.tasksDone}: {num(done, lang)} / {num(p.items.task.length, lang)}
        {overdue > 0 && <span className="ml-3 text-err">{t.overdue}: {num(overdue, lang)}</span>}
      </p>
      <div className="no-print flex flex-wrap gap-2">
        <button type="button" className="lg-chip !min-h-11" aria-pressed={show === "open"} onClick={() => setShow("open")}>{t.st_todo}</button>
        <button type="button" className="lg-chip !min-h-11" aria-pressed={show === "all"} onClick={() => setShow("all")}>{t.all}</button>
        <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" onClick={() => downloadCsv("checklist.csv", taskRows(p.items.task))}>{t.export}</button>
      </div>
      {groups.map(({ stage, tasks }) =>
        // the last group also carries the "add" button, so a task can always be added
        !tasks.length && stage ? null : (
          <Card key={stage || "other"} title={stage ? label("stage", stage, lang) : t.noStage}>
            <RecordManager<Task>
              bench={p.bench}
              kind="task"
              items={tasks}
              fields={fields}
              canWrite={can(p, "task")}
              addLabel={t.addTask}
              defaults={{ stage, status: "todo", priority: "normal" }}
              row={(x) => ({
                title: (
                  <label className="pl-check !min-h-8">
                    <input type="checkbox" checked={x.status === "done"} disabled={!can(p, "task")} onChange={(e) => void tick(x, e.target.checked)} />
                    <span className={x.status === "done" ? "text-muted line-through" : ""}>{x.title}</span>
                  </label>
                ),
                meta: (
                  <>
                    {isOverdue(x, today) && <strong className="mr-2 text-err">{t.overdue}</strong>}
                    {[dateText(x.due, lang), x.assignee, x.priority === "high" ? t.p_high : "", x.status === "doing" ? t.st_doing : ""].filter(Boolean).join(" · ")}
                  </>
                ),
              })}
              actions={(x) => (
                <>
                  <FilesButton p={p} kind="task" itemId={x.id} title={x.title} />
                  <CommentButton p={p} itemId={x.id} title={x.title} />
                </>
              )}
            />
          </Card>
        ),
      )}
      <button type="button" className="lg-btn lg-btn--ghost no-print" onClick={() => p.go("ai-assistant")}>{t.askAi}</button>
    </div>
  );
}

export function Timeline(p: SectionProps) {
  const { lang } = p.bench;
  const t = plannerText(lang);
  const [view, setView] = useState<"list" | "calendar">("list");
  const [today] = useState(() => nepalTodayIso());
  const sorted = [...p.items.event].sort(byWhen);
  const fields: FieldDef[] = [
    { name: "key", label: t.category, type: "select", options: [...labelled(lang, "event", EVENT_KEYS), ["custom", t.ownEvent]] },
    { name: "name", label: t.eventNameLabel, required: true },
    { name: "date", label: t.date, type: "date" },
    { name: "start", label: t.time, type: "time" },
    { name: "end", label: t.endTime, type: "time" },
    { name: "venue", label: t.venueName },
    { name: "guests", label: t.guests, type: "int" },
    { name: "coordinator", label: t.coordinator },
    { name: "vendors", label: t.vendorArrivals, type: "textarea" },
    { name: "equipment", label: t.equipment, type: "textarea" },
    { name: "catering", label: t.cateringNote, type: "textarea" },
    { name: "notes", label: t.notes, type: "textarea" },
  ];
  return (
    <div className="space-y-4">
      <p className="lg-hint">{t.noTimes}</p>
      <div className="no-print flex flex-wrap gap-2">
        <button type="button" className="lg-chip !min-h-11" aria-pressed={view === "list"} onClick={() => setView("list")}>{t.listView}</button>
        <button type="button" className="lg-chip !min-h-11" aria-pressed={view === "calendar"} onClick={() => setView("calendar")}>{t.calView}</button>
        <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" onClick={() => window.print()}>{t.print}</button>
        <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" onClick={() => downloadCsv("run-sheet.csv", eventRows(p.items.event))}>{t.export}</button>
      </div>
      {view === "calendar" ? (
        <PlanCalendar lang={lang} today={today} entries={calendarEntries(p.items, canSeeFinance(p.role))} />
      ) : (
        <RecordManager<WeddingEventItem>
          bench={p.bench}
          kind="event"
          items={sorted}
          fields={fields}
          canWrite={can(p, "event")}
          addLabel={t.addEvent}
          defaults={{ key: "custom" }}
          actions={(e) => <CommentButton p={p} itemId={e.id} title={e.name} />}
          row={(e) => ({
            title: e.name,
            meta: (
              <>
                <p>{[dateText(e.date, lang) || t.dateOpen, [e.start, e.end].filter(Boolean).join("–"), e.venue, e.guests ? `${num(e.guests, lang)} ${t.guests}` : ""].filter(Boolean).join(" · ")}</p>
                {([[t.coordinator, e.coordinator], [t.vendorArrivals, e.vendors], [t.equipment, e.equipment], [t.cateringNote, e.catering], [t.notes, e.notes]] as const)
                  .filter(([, v]) => v)
                  .map(([k, v]) => <p key={k}><span className="font-medium">{k}:</span> {v}</p>)}
              </>
            ),
          })}
        />
      )}
    </div>
  );
}

export function Shortlisted(p: SectionProps) {
  const { lang } = p.bench;
  const t = plannerText(lang);
  const list = p.items.shortlist;

  async function decide(id: string, decision: string) {
    try {
      await weddingApi.change(p.bench.wid, "shortlist", id, { decision });
      await p.bench.reload();
    } catch (e) {
      p.bench.toast(errorText(e, lang));
    }
  }

  async function drop(id: string) {
    if (!window.confirm(t.confirmRemove)) return;
    try {
      await weddingApi.drop(p.bench.wid, "shortlist", id);
      await p.bench.reload();
    } catch (e) {
      p.bench.toast(errorText(e, lang));
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Link className="lg-btn lg-btn--accent lg-btn--sm !min-h-11" to={`/${lang}/venues`}>{t.exploreVenues}</Link>
        <Link className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" to={`/${lang}/search`}>{t.browseVendors}</Link>
        {list.length > 1 && <Link className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" to={`/${lang}/venues/compare?v=${list.slice(0, 4).map((x) => x.vendorSlug).join(",")}`}>{t.compareTitle}</Link>}
      </div>
      {list.length ? (
        <ul className="pl-rows">
          {list.map((x) => (
            <li key={x.id} className="pl-row">
              <div className="pl-row-main">
                <Link className="lg-link font-medium" to={`/${lang}/v/${x.vendorSlug}`}>{x.name}</Link>
                {x.decision && (
                  <p className="text-sm">
                    <span className={`lg-tag ${x.decision === "approved" ? "lg-tag--ok" : "lg-tag--ink"}`}>{t[`sd_${x.decision}` as PlannerKey]}</span>
                    {x.decidedBy && <span className="ml-2 text-muted">{filled(t.apBy, { name: x.decidedBy }, lang)}</span>}
                  </p>
                )}
                {x.notes && <p className="text-sm text-muted">{x.notes}</p>}
              </div>
              <div className="no-print flex flex-wrap items-center gap-1">
                {canEditWedding(p.role) ? (
                  x.decision === "approved" || x.decision === "rejected" ? (
                    <button type="button" className="lg-btn lg-btn--text !px-2" onClick={() => void decide(x.id, "")}>{t.apUndo}</button>
                  ) : (
                    <>
                      <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" onClick={() => void decide(x.id, "approved")}>{t.apApprove}</button>
                      <button type="button" className="lg-btn lg-btn--text !px-2" onClick={() => void decide(x.id, "rejected")}>{t.apReject}</button>
                    </>
                  )
                ) : (
                  can(p, "shortlist") && !x.decision && <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" onClick={() => void decide(x.id, "proposed")}>{t.apPropose}</button>
                )}
                <CommentButton p={p} itemId={x.id} title={x.name} />
              </div>
              <Link className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" to={`/${lang}/v/${x.vendorSlug}#enquiry`}>{t.quote}</Link>
              {can(p, "shortlist") && <button type="button" className="lg-btn lg-btn--text !px-2" onClick={() => void drop(x.id)}>{t.remove}</button>}
            </li>
          ))}
        </ul>
      ) : (
        <Empty>{t.empty}</Empty>
      )}
    </div>
  );
}

export function WeddingSettings(p: SectionProps) {
  const { lang } = p.bench;
  const t = plannerText(lang);
  const a = p.wedding.answers;
  const [form, setForm] = useState(0);
  const fields: FieldDef[] = [
    { name: "brideName", label: t.brideName },
    { name: "groomName", label: t.groomName },
    { name: "language", label: t.language, type: "select", options: [["en", "English"], ["ne", "नेपाली"], ["hi", "हिन्दी"]] },
    { name: "dateMode", label: t.date, type: "select", options: [["exact", t.dateExact], ["month", t.dateMonth], ["flexible", t.dateFlexible]] },
    { name: "date", label: t.dateExact, type: "date" },
    { name: "month", label: t.dateMonth, hint: "YYYY-MM" },
    { name: "city", label: t.city, type: "select", options: [["", t.notSet], ...PLACES.map((x): [string, string] => [x.slug, cityName(x.slug, lang)])] },
    { name: "neighborhood", label: t.neighborhood },
    { name: "guests", label: t.totalGuests, type: "int" },
    { name: "brideSide", label: t.brideSide, type: "int" },
    { name: "groomSide", label: t.groomSide, type: "int" },
    { name: "children", label: t.children, type: "int" },
    { name: "needAccommodation", label: t.needStay, type: "int" },
    { name: "needTransport", label: t.needRide, type: "int" },
    { name: "destination", label: t.isDestination, type: "check" },
  ];

  async function remove() {
    if (!window.confirm(`${t.deletePlan}?\n\n${t.deleteBody}`)) return;
    try {
      await weddingApi.remove(p.bench.wid);
      window.location.assign(`/${lang}/my-wedding/overview`);
    } catch (e) {
      p.bench.toast(errorText(e, lang));
    }
  }

  return (
    <div className="space-y-4">
      <Card title={t.tSettings}>
        {canEditWedding(p.role) ? (
          <RecordForm
            key={form}
            fields={fields}
            initial={{ ...a, guests: a.guests || "", brideSide: a.brideSide || "", groomSide: a.groomSide || "", children: a.children || "", needAccommodation: a.needAccommodation || "", needTransport: a.needTransport || "" }}
            lang={lang}
            onCancel={() => setForm((n) => n + 1)}
            onSubmit={async (data) => {
              const place = placeBySlug(String(data.city));
              await weddingApi.update(p.bench.wid, { answers: { ...data, district: place?.district ?? "", province: place?.province ?? "" } });
              await p.bench.reload();
              setForm((n) => n + 1);
              p.bench.toast(t.saved);
            }}
          />
        ) : (
          <p className="lg-hint">{t.readOnly}</p>
        )}
      </Card>
      {p.role === "owner" && (
        <Card title={t.deletePlan}>
          <p className="lg-hint mb-3">{t.deleteBody}</p>
          <button type="button" className="lg-btn lg-btn--ghost !text-err" onClick={remove}>{t.deletePlan}</button>
        </Card>
      )}
    </div>
  );
}

