import { useNavigate } from "react-router-dom";
import type { Locale } from "@/lib/types";

const OPTIONS: { code: Locale; label: string; aria: string }[] = [
  { code: "en", label: "EN", aria: "English" },
  { code: "ne", label: "नेपाली", aria: "Switch to Nepali" },
  { code: "hi", label: "हिन्दी", aria: "हिंदी में देखें" },
];

function persistLangCookie(target: Locale) {
  document.cookie = `lang=${target}; path=/; max-age=31536000; samesite=lax`;
}

/**
 * Three-way language selector pill (`EN` | `नेपाली` | `हिन्दी`), swapping `/:lang/...` while
 * preserving the current path, query string, and hash, and remembering selection via cookie.
 */
export function LangToggle({
  lang,
  variant = "site",
}: {
  lang: Locale;
  label?: string;
  ariaLabel?: string;
  variant?: "site" | "invite";
}) {
  const navigate = useNavigate();

  function select(target: Locale) {
    if (target === lang) return;
    const { pathname, search, hash } = window.location;
    const rest = pathname.replace(/^\/(en|ne|hi)(?=\/|$)/, "");
    persistLangCookie(target);
    navigate(`/${target}${rest}${search}${hash}`);
  }

  const isInvite = variant === "invite";

  return (
    <div
      role="group"
      aria-label="Language selector"
      className={`inline-flex min-h-10 items-center rounded-full border p-0.5 backdrop-blur-md shadow-sm select-none ${
        isInvite
          ? "border-trim/65 bg-stage-deep/80 text-on-stage"
          : "border-line-2 bg-white text-ink shadow-[var(--shadow)]"
      }`}
    >
      {OPTIONS.map((opt) => {
        const active = lang === opt.code;
        return (
          <button
            key={opt.code}
            type="button"
            onClick={() => select(opt.code)}
            aria-pressed={active}
            aria-label={`${opt.label} — ${opt.aria}`} /* starts with the visible text (WCAG 2.5.3, label in name), so voice control can say "नेपाली" */
            lang={opt.code}
            className={`min-h-8 rounded-full px-1.5 text-xs font-semibold transition-all min-[360px]:px-2.5 ${
              active
                ? isInvite
                  ? "bg-on-stage text-stage shadow-sm"
                  : "bg-accent text-white shadow-sm"
                : isInvite
                  ? "text-on-stage/80 hover:text-white"
                  : "text-ink-2 hover:text-accent"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
