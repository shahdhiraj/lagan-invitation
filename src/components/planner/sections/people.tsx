/** Guests, RSVP links, seating and family access. */
import { useState, type ChangeEvent, type DragEvent } from "react";
import { plannerText, type PlannerKey } from "@/i18n/planner";
import { num } from "@/lib/format";
import { weddingApi, type ImportResult } from "@/lib/plannerApi";
import { GUEST_COLUMNS, records } from "@/planner/csv";
import { nepalTodayIso } from "@/planner/generate";
import { canManageMembers, canSeeContacts } from "@/planner/permissions";
import { DIETS, GUEST_STATUSES, SIDES } from "@/planner/schema";
import { MEMBER_ROLES, type Guest, type MemberRole, type SeatingTable } from "@/planner/types";
import { RecordManager, type FieldDef } from "../RecordManager";
import { QrCode } from "../QrCode";
import { Card, Empty, Sheet, Stat } from "../ui";
import { can, coded, type SectionProps } from "./shared";
import { filled, dateText, downloadCsv, errorText } from "../util";
import { guestCounts, guestRows } from "../rows";

function Import({ p, onClose }: { p: SectionProps; onClose: () => void }) {
  const { lang } = p.bench;
  const t = plannerText(lang);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState("");
  const rows = records(text, GUEST_COLUMNS).rows.filter((r) => r.name);

  async function file(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f && f.size <= 500_000) setText(await f.text());
    else if (f) setError(t.failed);
  }

  async function run() {
    setBusy(true);
    setError("");
    try {
      const total: ImportResult = { added: 0, duplicates: 0, errors: [] };
      // the server takes a bounded number of rows at a time
      for (let i = 0; i < rows.length; i += 200) {
        const r = await weddingApi.importGuests(p.bench.wid, rows.slice(i, i + 200));
        total.added += r.added;
        total.duplicates += r.duplicates;
        total.errors.push(...r.errors.map((x) => ({ ...x, row: x.row + i })));
      }
      setResult(total);
      await p.bench.reload();
    } catch (e) {
      setError(errorText(e, lang));
    }
    setBusy(false);
  }

  return (
    <Sheet title={t.importCsv} lang={lang} onClose={onClose}>
      <div className="space-y-3">
        <p className="lg-hint">{t.importHint}</p>
        <label className="lg-field">
          <span className="lg-label">{t.chooseFile}</span>
          <input className="lg-input" type="file" accept=".csv,text/csv" onChange={file} />
        </label>
        <textarea className="lg-input font-mono !text-sm" rows={6} aria-label={t.importCsv} value={text} onChange={(e) => { setText(e.target.value); setResult(null); }} />
        {result && (
          <div className="lg-status lg-status--ok" role="status">
            <p>{filled(t.importDone, { added: result.added, duplicates: result.duplicates, errors: result.errors.length }, lang)}</p>
            {result.errors.slice(0, 8).map((x) => <p key={x.row} className="text-sm">#{num(x.row, lang)}: {x.message}</p>)}
          </div>
        )}
        {error && <p className="lg-status" role="alert">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="lg-btn lg-btn--ghost" onClick={onClose}>{t.close}</button>
          <button type="button" className="lg-btn lg-btn--accent" disabled={busy || !rows.length || !!result} onClick={run}>{filled(t.importRun, { n: rows.length }, lang)}</button>
        </div>
      </div>
    </Sheet>
  );
}

export function Guests(p: SectionProps) {
  const { lang } = p.bench;
  const t = plannerText(lang);
  const [filter, setFilter] = useState({ q: "", side: "", status: "", event: "" });
  const [importing, setImporting] = useState(false);
  const set = (k: keyof typeof filter) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setFilter((f) => ({ ...f, [k]: e.target.value }));
  const c = guestCounts(p.items.guest);
  const eventNames = new Map(p.items.event.map((e) => [e.id, e.name]));

  const fields: FieldDef[] = [
    { name: "name", label: t.name, required: true },
    { name: "group", label: t.group },
    ...(canSeeContacts(p.role) ? ([{ name: "phone", label: t.phone }, { name: "email", label: t.email }] as FieldDef[]) : []),
    { name: "side", label: t.side, type: "select", options: coded(lang, "side_", SIDES) },
    { name: "party", label: t.party, type: "int" },
    { name: "status", label: t.status, type: "select", options: coded(lang, "gs_", GUEST_STATUSES) },
    { name: "attending", label: t.attendingCount, type: "int" },
    { name: "meal", label: t.meal, type: "select", options: [["", t.notSet], ...DIETS.map((d): [string, string] => [d, t[d]])] },
    { name: "tableId", label: t.tSeating, type: "select", options: [["", t.unassigned], ...p.items.table.map((x): [string, string] => [x.id, x.name])] },
    { name: "events", label: t.invitedTo, type: "multi", options: p.items.event.map((e): [string, string] => [e.id, e.name]) },
    { name: "accommodation", label: t.needsStay, type: "check" },
    { name: "transport", label: t.needsRide, type: "check" },
    { name: "vip", label: t.vip, type: "check" },
    { name: "accessible", label: t.accessible, type: "check" },
    ...(canSeeContacts(p.role) ? ([{ name: "notes", label: t.notes, type: "textarea" }] as FieldDef[]) : []),
  ];

  const q = filter.q.trim().toLowerCase();
  const shown = p.items.guest.filter(
    (g) =>
      (!q || `${g.name} ${g.group} ${g.phone}`.toLowerCase().includes(q)) &&
      (!filter.side || g.side === filter.side) &&
      (!filter.status || g.status === filter.status) &&
      // a guest with no events listed is invited to all of them
      (!filter.event || !g.events.length || g.events.includes(filter.event)),
  );

  return (
    <div className="space-y-4">
      <div className="pl-grid">
        <Stat label={t.invited} value={num(c.invited, lang)} />
        <Stat label={t.attending} value={num(c.attending, lang)} tone="accent" />
        <Stat label={t.pendingReplies} value={num(c.pending, lang)} />
        <Stat label={t.needsStay} value={num(c.stay, lang)} />
        <Stat label={t.needsRide} value={num(c.ride, lang)} />
      </div>
      <div className="no-print flex flex-wrap gap-2">
        {can(p, "guest") && <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" onClick={() => setImporting(true)}>{t.importCsv}</button>}
        <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" onClick={() => downloadCsv("guests.csv", guestRows(p.items.guest, p.items.table))}>{t.export}</button>
      </div>
      <div className="no-print grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <input className="lg-input" type="search" placeholder={t.search} aria-label={t.search} value={filter.q} onChange={set("q")} />
        <select className="lg-input" aria-label={t.side} value={filter.side} onChange={set("side")}>
          <option value="">{t.side}: {t.all}</option>
          {coded(lang, "side_", SIDES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select className="lg-input" aria-label={t.status} value={filter.status} onChange={set("status")}>
          <option value="">{t.status}: {t.all}</option>
          {coded(lang, "gs_", GUEST_STATUSES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select className="lg-input" aria-label={t.event} value={filter.event} onChange={set("event")}>
          <option value="">{t.event}: {t.all}</option>
          {p.items.event.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
        </select>
      </div>
      <RecordManager<Guest>
        bench={p.bench}
        kind="guest"
        items={shown}
        fields={fields}
        canWrite={can(p, "guest")}
        addLabel={t.addGuest}
        defaults={{ party: 1 }}
        row={(g) => ({
          title: <>{g.name} {g.vip && <span className="lg-tag">{t.vip}</span>}</>,
          meta: [g.group, t[`side_${g.side}` as PlannerKey], g.phone, g.meal ? t[g.meal as PlannerKey] : "", g.events.map((id) => eventNames.get(id)).filter(Boolean).join(", ")].filter(Boolean).join(" · "),
          aside: <><span className="text-sm">{t[`gs_${g.status}` as PlannerKey]}</span><br /><span className="text-xs font-normal text-muted">{num(g.status === "attending" ? g.attending || g.party : g.party, lang)} / {num(g.party, lang)}</span></>,
        })}
      />
      {importing && <Import p={p} onClose={() => setImporting(false)} />}
    </div>
  );
}

export function Rsvp(p: SectionProps) {
  const { lang } = p.bench;
  const t = plannerText(lang);
  const c = guestCounts(p.items.guest);
  const [qr, setQr] = useState<Guest | null>(null);
  const link = (g: Guest) => `${window.location.origin}/${p.wedding.answers.language || lang}/rsvp/${g.rsvpToken}`;
  const [today] = useState(() => nepalTodayIso());
  const sent = p.items.guest.filter((g) => g.invitedOn).length;
  async function markSent(g: Guest, invitedOn: string) {
    try {
      await weddingApi.change(p.bench.wid, "guest", g.id, { invitedOn });
      await p.bench.reload();
    } catch (e) {
      p.bench.toast(errorText(e, lang));
    }
  }
  const copy = (url: string) => navigator.clipboard.writeText(url).then(() => p.bench.toast(t.copied), () => window.prompt(t.copy, url));
  const whatsapp = (g: Guest) => {
    const digits = g.phone.replace(/\D/g, "");
    const to = digits.length === 10 ? `977${digits}` : digits;
    return `https://wa.me/${to}?text=${encodeURIComponent(t.rsvpMessage.replace("{link}", link(g)))}`;
  };
  return (
    <div className="space-y-4">
      <p className="lg-hint">{t.rsvpBody} {t.invHint}</p>
      <div className="pl-grid">
        {GUEST_STATUSES.map((s) => <Stat key={s} label={t[`gs_${s}` as PlannerKey]} value={num(p.items.guest.filter((g) => g.status === s).length, lang)} />)}
        <Stat label={t.attending} value={`${num(c.attending, lang)} / ${num(c.invited, lang)}`} tone="accent" />
        <Stat label={t.invSent} value={`${num(sent, lang)} / ${num(p.items.guest.length, lang)}`} />
      </div>
      {p.items.guest.length === 0 ? (
        <Empty><button type="button" className="lg-link" onClick={() => p.go("guests")}>{t.addGuest}</button></Empty>
      ) : (
        <ul className="pl-rows">
          {p.items.guest.map((g) => (
            <li key={g.id} className="pl-row">
              <div className="pl-row-main">
                <p className="font-medium">{g.name}</p>
                <p className="text-sm text-muted">{t[`gs_${g.status}` as PlannerKey]} · {g.invitedOn ? filled(t.invSentOn, { date: dateText(g.invitedOn, lang) }, lang) : t.invNotSent}</p>
              </div>
              {can(p, "guest") && (
                <button type="button" className="lg-btn lg-btn--text no-print !px-2" onClick={() => void markSent(g, g.invitedOn ? "" : today)}>{g.invitedOn ? t.invUnmark : t.invMark}</button>
              )}
              {g.rsvpToken && (
                <div className="flex flex-wrap gap-1">
                  <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" onClick={() => copy(link(g))}>{t.copy}</button>
                  <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" onClick={() => setQr(g)}>{t.qr}</button>
                  <a className="lg-btn lg-btn--text !px-3" href={whatsapp(g)} target="_blank" rel="noopener noreferrer">{t.whatsapp}</a>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {qr && (
        <Sheet title={qr.name} lang={lang} onClose={() => setQr(null)}>
          <div className="grid justify-items-center gap-3 text-center">
            <QrCode text={link(qr)} label={`${t.sharedLink}: ${qr.name}`} size={220} />
            <p className="break-all text-sm text-muted">{link(qr)}</p>
          </div>
        </Sheet>
      )}
    </div>
  );
}

export function Seating(p: SectionProps) {
  const { lang } = p.bench;
  const t = plannerText(lang);
  const coming = p.items.guest.filter((g) => g.status !== "declined");
  const seats = (g: Guest) => (g.status === "attending" && g.attending) || g.party;
  const writable = can(p, "guest");

  async function seat(guestId: string, tableId: string) {
    const g = p.items.guest.find((x) => x.id === guestId);
    if (!g || g.tableId === tableId) return;
    try {
      await weddingApi.change(p.bench.wid, "guest", guestId, { tableId });
      await p.bench.reload();
    } catch (e) {
      p.bench.toast(errorText(e, lang));
    }
  }

  const drop = (tableId: string) => (writable ? { onDragOver: (e: DragEvent) => e.preventDefault(), onDrop: (e: DragEvent) => void seat(e.dataTransfer.getData("text/plain"), tableId) } : {});

  const chip = (g: Guest) => (
    <li key={g.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--r-md)] border border-line-2 bg-white px-3 py-2 text-sm" draggable={writable} onDragStart={(e) => e.dataTransfer.setData("text/plain", g.id)}>
      <span className="min-w-0 break-words">
        {g.name} <span className="text-muted">× {num(seats(g), lang)}</span> {g.vip && <span className="lg-tag">{t.vip}</span>} {g.accessible && <span className="lg-tag lg-tag--ink">{t.accessible}</span>}
      </span>
      {writable && (
        <label className="no-print">
          <span className="sr-only">{t.moveTo}: {g.name}</span>
          <select className="lg-input !w-auto" value={g.tableId} onChange={(e) => void seat(g.id, e.target.value)}>
            <option value="">{t.unassigned}</option>
            {p.items.table.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </label>
      )}
    </li>
  );

  const unseated = coming.filter((g) => !p.items.table.some((x) => x.id === g.tableId));

  return (
    <div className="space-y-4">
      <p className="lg-hint no-print">{t.seatHint}</p>
      <RecordManager<SeatingTable>
        bench={p.bench}
        kind="table"
        items={p.items.table}
        canWrite={can(p, "table")}
        addLabel={t.addTable}
        defaults={{ size: 8 }}
        fields={[
          { name: "name", label: t.tableName, required: true },
          { name: "size", label: t.seats, type: "int" },
          { name: "side", label: t.side, type: "select", options: coded(lang, "side_", SIDES) },
          { name: "vip", label: t.vip, type: "check" },
          { name: "accessible", label: t.accessible, type: "check" },
        ]}
        row={(x) => {
          const used = coming.filter((g) => g.tableId === x.id).reduce((s, g) => s + seats(g), 0);
          return {
            title: <>{x.name} {used > x.size && <span className="lg-tag !bg-err !text-white">{t.overCapacity}</span>}</>,
            meta: [t[`side_${x.side}` as PlannerKey], x.vip ? t.vip : "", x.accessible ? t.accessible : ""].filter(Boolean).join(" · "),
            aside: `${num(used, lang)} / ${num(x.size, lang)}`,
          };
        }}
      />
      <div className="pl-two">
        {p.items.table.map((x) => (
          <section key={x.id} className="pl-card" {...drop(x.id)}>
            <h3 className="mb-2 font-semibold">{x.name}</h3>
            <ul className="space-y-1.5">{coming.filter((g) => g.tableId === x.id).map(chip)}</ul>
          </section>
        ))}
        <section className="pl-card" {...drop("")}>
          <h3 className="mb-2 font-semibold">{t.unassigned} ({num(unseated.length, lang)})</h3>
          {unseated.length ? <ul className="space-y-1.5">{unseated.map(chip)}</ul> : <Empty>{t.nothingDue}</Empty>}
        </section>
      </div>
    </div>
  );
}

export function Family(p: SectionProps) {
  const { lang } = p.bench;
  const t = plannerText(lang);
  const [role, setRole] = useState<MemberRole>("parent");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const roleName = (r: string) => t[`m_${r}` as PlannerKey] ?? r;

  async function invite() {
    setBusy(true);
    try {
      const r = await weddingApi.invite(p.bench.wid, role);
      setLink(`${window.location.origin}/${lang}/my-wedding/overview?join=${encodeURIComponent(r.token)}`);
    } catch (e) {
      p.bench.toast(errorText(e, lang));
    }
    setBusy(false);
  }

  async function remove(userId: number, you: boolean) {
    if (!window.confirm(t.confirmRemove)) return;
    try {
      await weddingApi.removeMember(p.bench.wid, userId);
      if (you) window.location.assign(`/${lang}/my-wedding/overview`);
      else await p.bench.reload();
    } catch (e) {
      p.bench.toast(errorText(e, lang));
    }
  }

  return (
    <div className="space-y-4">
      <ul className="pl-rows">
        {p.members.map((m) => (
          <li key={m.userId} className="pl-row">
            <div className="pl-row-main">
              <p className="font-medium">{m.name}{m.you ? ` (${t.you})` : ""}</p>
              <p className="text-sm text-muted">{roleName(m.role)}</p>
            </div>
            {m.role !== "owner" && (canManageMembers(p.role) || m.you) && (
              <button type="button" className="lg-btn lg-btn--text !px-3" onClick={() => void remove(m.userId, m.you)}>{m.you ? t.leave : t.remove}</button>
            )}
          </li>
        ))}
      </ul>
      {canManageMembers(p.role) && (
        <Card title={t.famTitle}>
          <p className="lg-hint mb-3">{t.famBody}</p>
          <div className="flex flex-wrap items-end gap-2">
            <label className="lg-field min-w-[14rem]">
              <span className="lg-label">{t.role}</span>
              <select className="lg-input" value={role} onChange={(e) => { setRole(e.target.value as MemberRole); setLink(""); }}>
                {MEMBER_ROLES.filter((r) => r !== "owner").map((r) => <option key={r} value={r}>{roleName(r)}</option>)}
              </select>
            </label>
            <button type="button" className="lg-btn lg-btn--accent" disabled={busy} onClick={invite}>{t.makeLink}</button>
          </div>
          {link && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input className="lg-input min-w-0 flex-1 basis-64" readOnly value={link} aria-label={t.makeLink} onFocus={(e) => e.target.select()} />
              <button type="button" className="lg-btn lg-btn--ghost" onClick={() => navigator.clipboard.writeText(link).then(() => p.bench.toast(t.copied), () => {})}>{t.copy}</button>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
