import { useId, useState } from "react";
import { adToBs, bsMonthName, bsToAd, daysInBsMonth, formatAd, formatBs, isIsoDate } from "@/lib/bsdate";
import { num } from "@/lib/format";
import type { Locale } from "@/lib/types";

type Labels = { bs: string; ad: string; year: string; month: string; day: string; clear: string; useBs: string; useAd: string };

// Years offered in the BS picker. Update yearly (the converter supports up to 2099 BS).
const BS_YEARS = [2082, 2083, 2084, 2085, 2086, 2087];

/** Controls are the same 50px as every other field; `compact` (the narrow filter sidebar) uses 44px and smaller text. */
const fullCls = "lg-input !pl-3 !pr-7";
const compactCls = "lg-input !min-h-11 !pl-2.5 !pr-5 !text-sm";

/**
 * Date picker that defaults to Bikram Sambat with an AD toggle.
 * Always submits an ISO AD date in a hidden input named `name`, and always shows the other calendar too.
 */
export function DatePicker({
  name,
  defaultValue,
  lang,
  labels,
  label,
  compact = false,
  onChange,
}: {
  name: string;
  defaultValue?: string;
  lang: Locale;
  labels: Labels;
  label: string;
  compact?: boolean;
  /** for callers that react to the date before any form is submitted */
  onChange?: (iso: string) => void;
}) {
  const selectCls = compact ? compactCls : fullCls;
  const id = useId();
  const [mode, setMode] = useState<"bs" | "ad">("bs");
  const [value, setValue] = useState<string>(isIsoDate(defaultValue) ? defaultValue : "");
  const initial = value ? adToBs(value) : null;
  const [y, setY] = useState<number | "">(initial?.year ?? "");
  const [m, setM] = useState<number | "">(initial?.month ?? "");
  const [d, setD] = useState<number | "">(initial?.day ?? "");

  function pick(iso: string) {
    setValue(iso);
    onChange?.(iso);
  }

  function updateBs(ny: number | "", nm: number | "", nd: number | "") {
    let day = nd;
    if (ny && nm && day) day = Math.min(day, daysInBsMonth(ny, nm));
    setY(ny);
    setM(nm);
    setD(day);
    pick(ny && nm && day ? bsToAd({ year: ny, month: nm, day }) : "");
  }

  function updateAd(iso: string) {
    if (!isIsoDate(iso)) {
      pick("");
      return;
    }
    pick(iso);
    const bs = adToBs(iso);
    setY(bs.year);
    setM(bs.month);
    setD(bs.day);
  }

  const days = y && m ? daysInBsMonth(y, m) : 32;

  return (
    <fieldset className="min-w-0">
      <div className="mb-1.5 flex min-h-9 items-center justify-between gap-2">
        <legend className="lg-label">{label}</legend>
        <div className="flex rounded-full bg-blush-100 p-0.5 text-sm" role="group" aria-label={label}>
          {(["bs", "ad"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setMode(k)}
              aria-pressed={mode === k}
              title={k === "bs" ? labels.useBs : labels.useAd}
              className={`min-h-8 min-w-11 rounded-full px-3 font-medium transition-colors ${mode === k ? "bg-accent text-white" : "text-ink hover:text-accent"}`}
            >
              {k === "bs" ? labels.bs : labels.ad}
            </button>
          ))}
        </div>
      </div>

      <input type="hidden" name={name} value={value} />

      {mode === "bs" ? (
        <div className={`grid grid-cols-[1.1fr_1.4fr_1fr] ${compact ? "gap-1.5" : "gap-2"}`}>
          <label className="sr-only" htmlFor={`${id}-y`}>{labels.year}</label>
          <select id={`${id}-y`} className={selectCls} value={y} onChange={(e) => updateBs(e.target.value ? +e.target.value : "", m, d)}>
            <option value="">{labels.year}</option>
            {BS_YEARS.map((yr) => <option key={yr} value={yr}>{num(yr, lang)}</option>)}
          </select>
          <label className="sr-only" htmlFor={`${id}-m`}>{labels.month}</label>
          <select id={`${id}-m`} className={selectCls} value={m} onChange={(e) => updateBs(y, e.target.value ? +e.target.value : "", d)}>
            <option value="">{labels.month}</option>
            {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{bsMonthName(i + 1, lang)}</option>)}
          </select>
          <label className="sr-only" htmlFor={`${id}-d`}>{labels.day}</label>
          <select id={`${id}-d`} className={selectCls} value={d} onChange={(e) => updateBs(y, m, e.target.value ? +e.target.value : "")}>
            <option value="">{labels.day}</option>
            {Array.from({ length: days }, (_, i) => <option key={i} value={i + 1}>{num(i + 1, lang)}</option>)}
          </select>
        </div>
      ) : (
        <>
          <label className="sr-only" htmlFor={`${id}-ad`}>{label}</label>
          <input id={`${id}-ad`} type="date" className={selectCls} value={value} onChange={(e) => updateAd(e.target.value)} />
        </>
      )}

      {/* Announced when a date is picked; takes no room (and so shifts nothing) until then. */}
      <p className={value ? "mt-2 text-sm text-muted" : "sr-only"} aria-live="polite">
        {value ? (
          <>
            {formatBs(value, lang)} {labels.bs} · {formatAd(value, lang)} {labels.ad}{" "}
            <button type="button" onClick={() => updateBs("", "", "")} className="ml-1 inline-flex min-h-8 items-center font-medium text-accent underline underline-offset-2">
              {labels.clear}
            </button>
          </>
        ) : null}
      </p>
    </fieldset>
  );
}
