/** Administration for the planner: unverified research, price records and AI usage. */
import { useState } from "react";
import { plannerText, type PlannerKey } from "@/i18n/planner";
import { num } from "@/lib/format";
import { plannerAdminApi, type AdminPrice, type ImportResult, type Research } from "@/lib/plannerApi";
import { useLoad } from "@/components/vendor/VendorPanels";
import type { Locale } from "@/lib/types";
import { BUSINESS_COLUMNS, records } from "@/planner/csv";
import { label } from "@/planner/labels";
import { DataQualityCard, InquiryFigures, PackageModeration, Reports } from "./AdminMarket";
import { RecordForm, type FieldDef } from "./RecordManager";
import { Card, Empty, Loading, Sheet } from "./ui";
import { useAction } from "./useAction";
import { categoryName, cityName, dateText, downloadCsv, errorText, filled, money, stampDate } from "./util";

const RESEARCH = ["draft", "research_pending", "source_located", "confirmation_pending", "vendor_confirmed", "expired", "archived"];
const PRICE_STATUS = ["draft", "research_pending", "source_located", "confirmation_pending", "vendor_confirmed", "published_source", "expired", "archived"];
const UNITS = ["per_plate", "per_guest", "per_package", "per_event", "per_hour", "per_night", "rental", "from"];

type Props = { lang: Locale; onToast: (m: string) => void };
const status = (lang: Locale, s: string) => plannerText(lang)[`rs_${s}` as PlannerKey] ?? s;

function ResearchRow({ lang, r, act }: { lang: Locale; r: Research; act: (run: () => Promise<unknown>) => void }) {
  const t = plannerText(lang);
  const [editing, setEditing] = useState(false);
  const contact: FieldDef[] = [
    { name: "phone", label: t.phone },
    { name: "email", label: t.email },
    { name: "sourceUrl", label: t.sourceUrl, wide: true },
    { name: "note", label: t.notes, type: "textarea" },
  ];
  return (
    <li className="pl-row">
      <div className="pl-row-main text-sm">
        <p className="font-semibold">{r.name}</p>
        <p className="text-muted">{[categoryName(r.category, lang), cityName(r.city, lang), r.district, r.address, r.phone, r.email].filter(Boolean).join(" · ")}</p>
        {(r.priceMin > 0 || r.capacity > 0) && <p>{[r.priceMin ? `Rs. ${num(r.priceMin, lang)}${r.priceMax > r.priceMin ? `–${num(r.priceMax, lang)}` : ""} ${label("unit", r.unit, lang)}` : "", r.capacity ? `${t.capacity}: ${num(r.capacity, lang)}` : ""].filter(Boolean).join(" · ")}</p>}
        {/^https?:\/\//.test(r.sourceUrl) && <p><a className="lg-link" href={r.sourceUrl} target="_blank" rel="noopener noreferrer nofollow">{t.source}</a></p>}
        {r.missing.length > 0 && <p className="text-err">{t.missingFields}: {r.missing.map((m) => (m === "phone" ? t.phone : m === "source" ? t.source : t.mk_p_address)).join(", ")}</p>}
        {r.note && <p>{r.note}</p>}
      </div>
      <select className="lg-input !w-auto" aria-label={`${t.status}: ${r.name}`} value={r.status} onChange={(e) => act(() => plannerAdminApi.changeResearch(r.id, { status: e.target.value }))}>
        {RESEARCH.map((s) => <option key={s} value={s}>{status(lang, s)}</option>)}
      </select>
      <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" onClick={() => setEditing(true)}>{t.edit}</button>
      <button type="button" className="lg-btn lg-btn--text !px-3" onClick={() => window.confirm(t.confirmRemove) && act(() => plannerAdminApi.dropResearch(r.id))}>{t.remove}</button>
      {editing && (
        <Sheet title={r.name} lang={lang} onClose={() => setEditing(false)}>
          <RecordForm
            lang={lang}
            fields={contact}
            initial={r as unknown as Record<string, unknown>}
            onCancel={() => setEditing(false)}
            onSubmit={async (data) => {
              await plannerAdminApi.changeResearch(r.id, data);
              setEditing(false);
              act(async () => {});
            }}
          />
        </Sheet>
      )}
    </li>
  );
}

function ResearchQueue({ lang, onToast }: Props) {
  const t = plannerText(lang);
  const [state, , reload] = useLoad(plannerAdminApi.research);
  const act = useAction(lang, onToast, reload);
  const [text, setText] = useState("");
  const [result, setResult] = useState<ImportResult | null>(null);
  const rows = records(text, BUSINESS_COLUMNS).rows.filter((r) => r.name);

  async function run() {
    try {
      setResult(await plannerAdminApi.importResearch(rows.slice(0, 200)));
      setText("");
      reload();
    } catch (e) {
      onToast(errorText(e, lang));
    }
  }

  return (
    <Card title={t.researchQueue}>
      <p className="lg-hint mb-3">{t.researchNote}</p>
      <details className="mb-3">
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold">{t.importCsv}</summary>
        <div className="space-y-3">
          <p className="lg-hint break-words">{t.importHintBusiness}</p>
          <input
            className="lg-input"
            type="file"
            accept=".csv,text/csv"
            aria-label={t.chooseFile}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f && f.size <= 500_000) setText(await f.text());
            }}
          />
          <textarea className="lg-input font-mono !text-sm" rows={5} aria-label={t.importCsv} value={text} onChange={(e) => { setText(e.target.value); setResult(null); }} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className="lg-btn lg-btn--accent" disabled={!rows.length} onClick={() => void run()}>{filled(t.importRun, { n: Math.min(rows.length, 200) }, lang)}</button>
            <button type="button" className="lg-btn lg-btn--ghost" onClick={() => downloadCsv("research-template.csv", [Object.keys(BUSINESS_COLUMNS)])}>{t.export}</button>
          </div>
          {result && (
            <div className="lg-status lg-status--ok" role="status">
              <p>{filled(t.importDone, { added: result.added, duplicates: result.duplicates, errors: result.errors.length }, lang)}</p>
              {result.errors.slice(0, 8).map((x) => <p key={x.row} className="text-sm">#{num(x.row, lang)}: {x.message}</p>)}
            </div>
          )}
        </div>
      </details>
      {state.status === "loading" && <Loading lang={lang} />}
      {state.status === "error" && <p className="lg-status" role="alert">{t.failed}</p>}
      {state.status === "ready" && (state.data.businesses.length ? (
        <ul className="pl-rows">{state.data.businesses.map((r) => <ResearchRow key={r.id} lang={lang} r={r} act={act} />)}</ul>
      ) : <Empty>{t.none}</Empty>)}
    </Card>
  );
}

function Prices({ lang, onToast }: Props) {
  const t = plannerText(lang);
  const [state, , reload] = useLoad(plannerAdminApi.prices);
  const act = useAction(lang, onToast, reload);
  const [editing, setEditing] = useState<AdminPrice | "new" | null>(null);
  const fields: FieldDef[] = [
    { name: "title", label: t.title, required: true, wide: true },
    { name: "service", label: t.service, required: true, hint: "venue_catering, decoration, photo_video…" },
    { name: "city", label: t.city, required: true, hint: "kathmandu, pokhara…" },
    { name: "min", label: t.minPrice, type: "money", required: true },
    { name: "max", label: t.maxPrice, type: "money" },
    { name: "unit", label: t.unit, type: "select", options: UNITS.map((u) => [u, label("unit", u, lang)]) },
    { name: "guests", label: t.guests, type: "int" },
    { name: "level", label: t.level, type: "select", options: [["", "—"], ...["economy", "standard", "premium"].map((l): [string, string] => [l, label("level", l, lang)])] },
    { name: "taxStatus", label: t.taxStatus, type: "select", options: ["unknown", "included", "excluded"].map((x) => [x, t[`tax_${x}` as PlannerKey]]) },
    { name: "status", label: t.status, type: "select", options: PRICE_STATUS.map((s) => [s, status(lang, s)]) },
    { name: "sourceName", label: t.sourceName },
    { name: "sourceUrl", label: t.sourceUrl },
    { name: "vendorSlug", label: t.vendorSlug },
    { name: "validUntil", label: t.validUntil, type: "date" },
    { name: "inclusions", label: t.inclusions, type: "textarea" },
    { name: "exclusions", label: t.exclusions, type: "textarea" },
  ];

  return (
    <Card title={t.priceRecordsAdmin} aside={<button type="button" className="lg-btn lg-btn--accent lg-btn--sm !min-h-11" onClick={() => setEditing("new")}>{t.addPrice}</button>}>
      {state.status === "loading" && <Loading lang={lang} />}
      {state.status === "error" && <p className="lg-status" role="alert">{t.failed}</p>}
      {state.status === "ready" && (state.data.records.length ? (
        <ul className="pl-rows">
          {state.data.records.map((r) => (
            <li key={r.id} className="pl-row">
              <div className="pl-row-main text-sm">
                <p className="font-semibold">{r.title}</p>
                <p className="text-muted">{[label("service", r.service, lang), cityName(r.city, lang), status(lang, r.status), r.published ? t.published : t.unpublished].join(" · ")}</p>
                {r.expired && <p className="text-err">{t.rs_expired}: {dateText(r.validUntil, lang)}</p>}
                {r.history.length > 1 && (
                  <details>
                    <summary className="flex min-h-11 cursor-pointer items-center">{t.priceHistory}</summary>
                    <ul>{r.history.map((h, i) => <li key={i}>{stampDate(h.at, lang)}: {money(h.min, lang)}{h.max > h.min ? ` – ${money(h.max, lang)}` : ""} ({status(lang, h.status)})</li>)}</ul>
                  </details>
                )}
              </div>
              <p className="font-semibold tabular-nums">{money(r.min, lang)}{r.max > r.min ? ` – ${money(r.max, lang)}` : ""}</p>
              <label className="pl-check">
                <input type="checkbox" checked={r.published} onChange={(e) => void act(() => plannerAdminApi.changePrice(r.id, { published: e.target.checked }))} />
                {t.publish}
              </label>
              <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" onClick={() => setEditing(r)}>{t.edit}</button>
              <button type="button" className="lg-btn lg-btn--text !px-3" onClick={() => window.confirm(t.confirmRemove) && void act(() => plannerAdminApi.dropPrice(r.id))}>{t.remove}</button>
            </li>
          ))}
        </ul>
      ) : <Empty>{t.none}</Empty>)}
      {editing && (
        <Sheet title={editing === "new" ? t.addPrice : editing.title} lang={lang} onClose={() => setEditing(null)}>
          <RecordForm
            lang={lang}
            fields={fields}
            initial={editing === "new" ? { status: "draft", unit: "per_plate", taxStatus: "unknown" } : (editing as unknown as Record<string, unknown>)}
            onCancel={() => setEditing(null)}
            onSubmit={async (data) => {
              if (editing === "new") await plannerAdminApi.addPrice(data);
              else await plannerAdminApi.changePrice(editing.id, data);
              setEditing(null);
              onToast(t.saved);
              reload();
            }}
          />
        </Sheet>
      )}
    </Card>
  );
}

function Usage({ lang }: { lang: Locale }) {
  const t = plannerText(lang);
  const [state] = useLoad(plannerAdminApi.usage);
  return (
    <Card title={t.aiUsage}>
      {state.status === "loading" && <Loading lang={lang} />}
      {state.status === "error" && <p className="lg-status" role="alert">{t.failed}</p>}
      {state.status === "ready" && (
        <>
          <p className="text-sm">{state.data.configured ? state.data.model : t.aiNotConfigured}</p>
          <p className="lg-hint mb-2">{filled(t.aiLimits, state.data.limits, lang)}</p>
          {state.data.byDay.length ? (
            <ul className="space-y-1 text-sm">
              {state.data.byDay.map((d) => (
                <li key={`${d.day}|${d.mode}|${d.model}`}>{filled(t.aiRow, { day: d.day, mode: d.mode, questions: d.questions, input: d.input, output: d.output, failed: d.failed }, lang)}</li>
              ))}
            </ul>
          ) : <Empty>{t.noUsage}</Empty>}
        </>
      )}
    </Card>
  );
}

export function AdminPlanner({ lang, onToast }: Props) {
  return (
    <div className="space-y-5">
      <Reports lang={lang} onToast={onToast} />
      <PackageModeration lang={lang} onToast={onToast} />
      <InquiryFigures lang={lang} />
      <DataQualityCard lang={lang} />
      <ResearchQueue lang={lang} onToast={onToast} />
      <Prices lang={lang} onToast={onToast} />
      <Usage lang={lang} />
    </div>
  );
}
