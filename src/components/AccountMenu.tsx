import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { accountText } from "@/i18n/account";
import { TONES, initialsOf, signOut, useAccount } from "@/lib/account";
import { createClient, isAuthConfigured } from "@/lib/supabase/client";
import type { Locale } from "@/lib/types";
import "@/styles/account.css";

export function Avatar({ name, tone, size = 36 }: { name: string; tone: number; size?: number }) {
  const ini = initialsOf(name);
  return (
    <span className="acc-avatar" style={{ width: size, height: size, background: TONES[tone] ?? TONES[0], fontSize: Math.round(size * 0.38) }} aria-hidden="true">
      {ini || (
        <svg viewBox="0 0 24 24" width={size * 0.5} height={size * 0.5} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
      )}
    </span>
  );
}

/** the signed-in person's menu: dashboard, profile, settings, sign out. Opens on click, closes on Escape, outside click and choosing; arrows move between items. */
export function AccountMenu({ lang, align = "right" }: { lang: Locale; align?: "left" | "right" }) {
  const acc = useAccount();
  const t = accountText(lang);
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btn.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    root.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!acc) return null;
  const move = (dir: 1 | -1) => {
    const items = [...(root.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    items[(i + dir + items.length) % items.length]?.focus();
  };
  const base = `/${lang}/dashboard/client`;
  const doSignOut = async () => {
    setOpen(false);
    if (isAuthConfigured) {
      try {
        await createClient().auth.signOut();
      } catch {
        /* the local session is ended regardless */
      }
    }
    signOut();
    navigate(`/${lang}`);
  };
  const item = "acc-item";
  return (
    <div className="acc-wrap" ref={root}>
      <button ref={btn} type="button" className="acc-trigger" aria-haspopup="menu" aria-expanded={open} aria-label={`${t.menu}: ${acc.name || t.guest}`} onClick={() => setOpen((o) => !o)}>
        <Avatar name={acc.name} tone={acc.tone} />
        <svg className="acc-caret" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {open && (
        <div
          className="acc-pop acc-menu"
          data-align={align}
          role="menu"
          aria-label={t.menu}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              move(1);
            }
            if (e.key === "ArrowUp") {
              e.preventDefault();
              move(-1);
            }
          }}
        >
          <div className="acc-head">
            <Avatar name={acc.name} tone={acc.tone} size={44} />
            <div className="min-w-0">
              <p className="acc-name">{acc.name || t.guest}</p>
              <p className="acc-sub">{acc.email || acc.phone || (acc.role === "admin" ? t.roleAdmin : t.roleClient)}</p>
            </div>
          </div>
          <Link role="menuitem" to={base} className={item} onClick={() => setOpen(false)}>
            <Icon d="M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z" />
            {t.dashboard}
          </Link>
          <Link role="menuitem" to={`${base}?tab=profile`} className={item} onClick={() => setOpen(false)}>
            <Icon d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />
            {t.profile}
          </Link>
          <Link role="menuitem" to={`${base}?tab=settings`} className={item} onClick={() => setOpen(false)}>
            <Icon d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
            {t.settings}
          </Link>
          {acc.role === "admin" && (
            <Link role="menuitem" to={`/${lang}/dashboard/admin`} className={item} onClick={() => setOpen(false)}>
              <Icon d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              {t.adminConsole}
            </Link>
          )}
          <div className="acc-sep" role="separator" />
          <button role="menuitem" type="button" className={`${item} acc-danger`} onClick={doSignOut}>
            <Icon d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
            {t.signOut}
          </button>
        </div>
      )}
    </div>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
