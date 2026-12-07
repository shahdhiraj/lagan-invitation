/** Catering calculator and menu, accommodation, transport. */
import { useState } from "react";
import { plannerText, type PlannerKey } from "@/i18n/planner";
import { num } from "@/lib/format";
import { weddingApi } from "@/lib/plannerApi";
import { cateringCost, stayCost, sum, type CateringInput } from "@/planner/finance";
import { canSeeContacts, canSeeFinance } from "@/planner/permissions";
import { COURSES, DIETS, STAY_STATUSES, STAY_TYPES, TRIP_STATUSES, TRIP_TYPES } from "@/planner/schema";
import type { MenuDish, Stay, Trip } from "@/planner/types";
import { RecordManager, type FieldDef } from "../RecordManager";
import { Card, Stat } from "../ui";
import { can, coded, type SectionProps } from "./shared";
import { money, dateText, filled, downloadCsv, toPaisa, errorText } from "../util";
import { menuRows, stayRows, tripRows } from "../rows";

type Key = Exclude<keyof CateringInput, "rentalIncluded">;
const MONEY_KEYS: Key[] = ["adultRate", "childRate", "staffRate", "beverages", "liveCounters", "venueRental", "equipment", "discount"];

export function CateringCalculator({ lang, guests, onSave }: { lang: SectionProps["bench"]["lang"]; guests: number; onSave?: (total: number) => void }) {
  const t = plannerText(lang);
  const [v, setV] = useState<Partial<Record<Key, string>>>({ adults: guests ? String(guests) : "", adultRate: "1500" });
  const [included, setIncluded] = useState(true);
  const n = (k: Key) => {
    const raw = v[k] ?? "";
    if (MONEY_KEYS.includes(k)) return Math.max(0, toPaisa(raw) || 0);
    const x = Math.max(0, Number(raw) || 0);
    return k === "serviceChargePct" || k === "taxPct" ? Math.min(100, x) : Math.min(100_000, Math.trunc(x));
  };
  const input = {
    adults: n("adults"), children: n("children"), minimumGuarantee: n("minimumGuarantee"), adultRate: n("adultRate"), childRate: n("childRate"), staffMeals: n("staffMeals"), staffRate: n("staffRate"),
    extraMeals: n("extraMeals"), beverages: n("beverages"), liveCounters: n("liveCounters"), venueRental: n("venueRental"), rentalIncluded: included, equipment: n("equipment"), discount: n("discount"),
    serviceChargePct: n("serviceChargePct"), taxPct: n("taxPct"),
  };
  const r = cateringCost(input);
  const fields: [Key, PlannerKey][] = [
    ["adults", "adults"], ["children", "children"], ["adultRate", "adultRate"], ["childRate", "childRate"], ["minimumGuarantee", "guarantee"], ["extraMeals", "extraMeals"], ["staffMeals", "staffMeals"], ["staffRate", "staffRate"],
    ["beverages", "beverages"], ["liveCounters", "liveCounters"], ["venueRental", "rentalAmount"], ["equipment", "equipmentCost"], ["discount", "discount"], ["serviceChargePct", "serviceCharge"], ["taxPct", "taxPct"],
  ];
  return (
    <div className="space-y-3">
      <div className="pl-form">
        {fields.map(([k, word]) => (
          <label key={k} className="lg-field">
            <span className="lg-label">{t[word]}</span>
            <input className="lg-input" type="number" min={0} inputMode="decimal" value={v[k] ?? ""} onChange={(e) => setV((x) => ({ ...x, [k]: e.target.value }))} />
          </label>
        ))}
        <label className="pl-check sm:col-span-2">
          <input type="checkbox" checked={included} onChange={(e) => setIncluded(e.target.checked)} />
          {t.rentalIncluded}
        </label>
      </div>
      <div className="pl-grid" aria-live="polite">
        <Stat label={t.chargeable} value={num(r.chargeableGuests, lang)} />
        <Stat label={t.food} value={money(r.food, lang)} />
        {r.venue > 0 && <Stat label={t.rental} value={money(r.venue, lang)} />}
        {r.addOns > 0 && <Stat label={t.addOns} value={money(r.addOns, lang)} />}
        {r.discount > 0 && <Stat label={t.discount} value={money(r.discount, lang)} />}
        <Stat label={t.scAmount} value={money(r.serviceCharge, lang)} />
        <Stat label={t.taxAmount} value={money(r.tax, lang)} />
        <Stat label={t.total} value={money(r.total, lang)} tone="accent" />
      </div>
      {onSave && <button type="button" className="lg-btn lg-btn--ghost" disabled={!r.total} onClick={() => onSave(r.total)}>{t.saveAsExpense}</button>}
    </div>
  );
}

export function Catering(p: SectionProps) {
  const { lang } = p.bench;
  const t = plannerText(lang);
  const finance = canSeeFinance(p.role);
  const eventName = (id: string) => p.items.event.find((e) => e.id === id)?.name ?? "";

  async function saveExpense(total: number) {
    try {
      await weddingApi.add(p.bench.wid, "expense", { title: t.cateringExpense, category: "catering", estimated: total });
      await p.bench.reload();
      p.bench.toast(t.saved);
    } catch (e) {
      p.bench.toast(errorText(e, lang));
    }
  }

  const fields: FieldDef[] = [
    { name: "name", label: t.dish, required: true },
    { name: "course", label: t.course, type: "select", options: coded(lang, "c_", COURSES) },
    { name: "diet", label: t.diet, type: "select", options: DIETS.map((d): [string, string] => [d, t[d]]) },
    { name: "eventId", label: t.event, type: "select", options: [["", t.noEvent], ...p.items.event.map((e): [string, string] => [e.id, e.name])] },
    { name: "allergens", label: t.allergens },
    ...(finance ? ([{ name: "perPlate", label: t.platePrice, type: "money" }] as FieldDef[]) : []),
    { name: "approved", label: t.approved, type: "check" },
    { name: "notes", label: t.notes, type: "textarea" },
  ];
  const order = (m: MenuDish) => (COURSES as readonly string[]).indexOf(m.course);
  const menu = [...p.items.menu].sort((a, b) => a.eventId.localeCompare(b.eventId) || order(a) - order(b));
  const perPlate = sum(menu.map((m) => m.perPlate));

  return (
    <div className="space-y-4">
      {finance && (
        <Card title={t.calculator}>
          <CateringCalculator lang={lang} guests={p.wedding.answers.guests} onSave={can(p, "expense") ? saveExpense : undefined} />
        </Card>
      )}
      <Card title={t.menuTitle} aside={<button type="button" className="lg-btn lg-btn--ghost lg-btn--sm no-print !min-h-11" onClick={() => downloadCsv("menu.csv", menuRows(menu, eventName))}>{t.export}</button>}>
        {finance && perPlate > 0 && <p className="mb-3 text-sm font-medium">{t.platePrice}: {money(perPlate, lang)}</p>}
        <RecordManager<MenuDish>
          bench={p.bench}
          kind="menu"
          items={menu}
          fields={fields}
          canWrite={can(p, "menu")}
          addLabel={t.addDish}
          row={(m) => ({
            title: <>{m.name} {m.approved && <span className="lg-tag lg-tag--ok">{t.approved}</span>}</>,
            meta: [eventName(m.eventId), t[`c_${m.course}` as PlannerKey], t[m.diet as PlannerKey], m.allergens && `${t.allergens}: ${m.allergens}`, m.notes].filter(Boolean).join(" · "),
            aside: finance && m.perPlate ? money(m.perPlate, lang) : undefined,
          })}
        />
      </Card>
    </div>
  );
}

export function Accommodation(p: SectionProps) {
  const { lang } = p.bench;
  const t = plannerText(lang);
  const finance = canSeeFinance(p.role);
  const beds = sum(p.items.stay.filter((s) => s.status !== "cancelled").map((s) => s.rooms * s.capacity));
  const guestsNeeding = sum(p.items.guest.filter((g) => g.accommodation && g.status !== "declined").map((g) => (g.status === "attending" && g.attending) || g.party));
  const needed = Math.max(guestsNeeding, p.wedding.answers.needAccommodation);
  const fields: FieldDef[] = [
    { name: "name", label: t.stayName, required: true },
    { name: "type", label: t.stayType, type: "select", options: coded(lang, "st_", STAY_TYPES) },
    { name: "status", label: t.status, type: "select", options: coded(lang, "ss_", STAY_STATUSES) },
    { name: "rooms", label: t.rooms, type: "int" },
    { name: "roomType", label: t.roomType },
    { name: "capacity", label: t.perRoom, type: "int" },
    ...(finance ? ([{ name: "nightly", label: t.nightly, type: "money" }] as FieldDef[]) : []),
    { name: "meals", label: t.meals, type: "check" },
    { name: "checkIn", label: t.checkIn, type: "date" },
    { name: "checkOut", label: t.checkOut, type: "date" },
    { name: "allocation", label: t.whoStays, type: "textarea" },
    { name: "notes", label: t.notes, type: "textarea" },
  ];
  return (
    <div className="space-y-4">
      <p className={`text-sm font-medium ${beds < needed ? "text-err" : ""}`}>{filled(t.bedsVsNeed, { beds, need: needed }, lang)}</p>
      {finance && <p className="text-sm">{t.staysTotal}: <strong>{money(sum(p.items.stay.map(stayCost)), lang)}</strong></p>}
      <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm no-print !min-h-11" onClick={() => downloadCsv("accommodation.csv", stayRows(p.items.stay))}>{t.export}</button>
      <RecordManager<Stay>
        bench={p.bench}
        kind="stay"
        items={p.items.stay}
        fields={fields}
        canWrite={can(p, "stay")}
        addLabel={t.addStay}
        defaults={{ rooms: 1, capacity: 2 }}
        row={(s) => ({
          title: <>{s.name} <span className="lg-tag lg-tag--ink">{t[`ss_${s.status}` as PlannerKey]}</span></>,
          meta: [t[`st_${s.type}` as PlannerKey], `${num(s.rooms, lang)} × ${num(s.capacity, lang)}`, s.roomType, [dateText(s.checkIn, lang), dateText(s.checkOut, lang)].filter(Boolean).join(" → "), s.meals ? t.meals : "", s.allocation].filter(Boolean).join(" · "),
          aside: finance && stayCost(s) ? money(stayCost(s), lang) : undefined,
        })}
      />
    </div>
  );
}

export function Transport(p: SectionProps) {
  const { lang } = p.bench;
  const t = plannerText(lang);
  const finance = canSeeFinance(p.role);
  const contacts = canSeeContacts(p.role);
  const trips = [...p.items.trip].sort((a, b) => (a.departAt || "9999").localeCompare(b.departAt || "9999"));
  const fields: FieldDef[] = [
    { name: "type", label: t.tripType, type: "select", options: coded(lang, "tr_", TRIP_TYPES) },
    { name: "status", label: t.status, type: "select", options: coded(lang, "ss_", TRIP_STATUSES) },
    { name: "vendor", label: t.vendor },
    { name: "capacity", label: t.vehicleSeats, type: "int" },
    { name: "passengers", label: t.passengers, type: "int" },
    { name: "driver", label: t.driver },
    ...(contacts ? ([{ name: "driverPhone", label: t.driverPhone }] as FieldDef[]) : []),
    ...(finance ? ([{ name: "price", label: t.price, type: "money" }] as FieldDef[]) : []),
    { name: "pickup", label: t.pickup },
    { name: "destination", label: t.destination },
    { name: "departAt", label: t.departAt, type: "datetime" },
    { name: "notes", label: t.notes, type: "textarea" },
  ];
  return (
    <div className="space-y-4">
      {finance && <p className="text-sm">{t.transportTotal}: <strong>{money(sum(trips.filter((x) => x.status !== "cancelled").map((x) => x.price)), lang)}</strong></p>}
      <div className="no-print flex flex-wrap gap-2">
        <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" onClick={() => window.print()}>{t.print}</button>
        <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" onClick={() => downloadCsv("transport.csv", tripRows(trips))}>{t.export}</button>
      </div>
      <RecordManager<Trip>
        bench={p.bench}
        kind="trip"
        items={trips}
        fields={fields}
        canWrite={can(p, "trip")}
        addLabel={t.addTrip}
        defaults={{ capacity: 4 }}
        row={(x) => ({
          title: <>{t[`tr_${x.type}` as PlannerKey]} <span className="lg-tag lg-tag--ink">{t[`ss_${x.status}` as PlannerKey]}</span> {x.passengers > x.capacity && <span className="lg-tag !bg-err !text-white">{t.tripShort}</span>}</>,
          meta: [x.vendor, `${num(x.passengers, lang)} / ${num(x.capacity, lang)}`, [x.pickup, x.destination].filter(Boolean).join(" → "), x.departAt && `${dateText(x.departAt.slice(0, 10), lang)} ${x.departAt.slice(11)}`, x.driver, x.driverPhone].filter(Boolean).join(" · "),
          aside: finance && x.price ? money(x.price, lang) : undefined,
        })}
      />
    </div>
  );
}
