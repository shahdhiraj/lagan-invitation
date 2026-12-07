import { useState, useSyncExternalStore } from "react";

/** Builds the guest link, optionally personalised with ?to=Name, and copies it. */
export function InviteLinkBuilder({
  path, label, placeholder, copyLabel, copiedLabel,
}: {
  /** e.g. /en/i/aarati-sujan */
  path: string;
  label: string;
  placeholder: string;
  copyLabel: string;
  copiedLabel: string;
}) {
  const [name, setName] = useState("");
  const [copied, setCopied] = useState(false);
  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => "",
  );
  const trimmed = name.trim();
  const url = `${origin}${path}${trimmed ? `?to=${encodeURIComponent(trimmed)}` : ""}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the link is still selectable */
    }
  }

  return (
    <div className="space-y-3">
      <label className="block">
        <span className="lg-label mb-1.5 block">{label}</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          placeholder={placeholder}
          className="lg-input"
        />
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <output className="min-h-11 flex-1 select-all break-all rounded-[var(--r-md)] bg-blush-100 px-4 py-3 text-[15px]">
          {url}
        </output>
        <button
          type="button"
          onClick={copy}
          className="lg-btn lg-btn--accent"
        >
          <span aria-live="polite">{copied ? copiedLabel : copyLabel}</span>
        </button>
      </div>
    </div>
  );
}
