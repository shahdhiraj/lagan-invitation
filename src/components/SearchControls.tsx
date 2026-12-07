import { useState, type ReactNode } from "react";

/** Collapsible on phones, always open on large screens. The form inside is a plain GET form that works without JS. */
export function FilterPanel({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="filters"
        className="lg-btn lg-btn--ghost lg-btn--block mb-3 !justify-between lg:hidden"
      >
        {label}
        <span aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      <div id="filters" className={`${open ? "block" : "hidden"} lg:block`}>
        {children}
      </div>
    </div>
  );
}

/** A <select> that submits its form on change; a fallback button shows without JS. */
export function AutoSubmitSelect({
  name,
  defaultValue,
  options,
  label,
}: {
  name: string;
  defaultValue: string;
  options: { value: string; label: string }[];
  label: string;
}) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-muted">{label}</span>
      <select
        name={name}
        defaultValue={defaultValue}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="lg-input !min-h-11 !w-auto !px-3"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </label>
  );
}

/** Asks the browser for location, then submits the filter form with near=lat,lng and sort=distance. */
export function NearMeButton({ label, locating, denied }: { label: string; locating: string; denied: string }) {
  const [state, setState] = useState<"idle" | "locating" | "denied">("idle");
  function locate(e: React.MouseEvent<HTMLButtonElement>) {
    const form = e.currentTarget.form;
    if (!form || !navigator.geolocation) {
      setState("denied");
      return;
    }
    setState("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const near = form.elements.namedItem("near") as HTMLInputElement | null;
        const sort = form.elements.namedItem("sort") as HTMLInputElement | null;
        const city = form.elements.namedItem("city") as HTMLSelectElement | null;
        if (near) near.value = `${pos.coords.latitude.toFixed(4)},${pos.coords.longitude.toFixed(4)}`;
        if (sort) sort.value = "distance";
        if (city) city.value = "";
        form.requestSubmit();
      },
      () => setState("denied"),
      { timeout: 10000, maximumAge: 600000 },
    );
  }
  return (
    <div>
      <button
        type="button"
        onClick={locate}
        className="lg-link !min-h-11 text-sm"
      >
        <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="10" cy="10" r="3" fill="currentColor" />
          <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
        {state === "locating" ? locating : label}
      </button>
      {state === "denied" && <p className="text-sm text-muted" role="status">{denied}</p>}
    </div>
  );
}
