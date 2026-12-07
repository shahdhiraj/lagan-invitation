import { useEffect, useMemo, useRef, useState } from "react";
import { accountText, fill } from "@/i18n/account";
import { markNotificationsSeen, useAccount } from "@/lib/account";
import { listChecklist, listDashboardRsvps } from "@/lib/repo/dashboard";
import type { Locale } from "@/lib/types";
import { PLANNER_ENABLED } from "@/lib/features";
import "@/styles/account.css";

type Note = { id: string; kind: "reply" | "task"; title: string; sub: string; at: string; unread: boolean };

/** the bell: new guest replies (since it was last opened) and open planner tasks, from the same data the dashboard shows */
export function NotificationsBell({ lang }: { lang: Locale }) {
  const acc = useAccount();
  const t = accountText(lang);
  const [open, setOpen] = useState(false);
  const [tick, setTick] = useState(0);
  const root = useRef<HTMLDivElement>(null);

  const notes = useMemo<Note[]>(() => {
    if (!acc) return [];
    void tick;
    const out: Note[] = [];
    if (acc.prefs.notifyReplies) {
      listDashboardRsvps()
        .slice()
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, 8)
        .forEach((r) =>
          out.push({
            id: `r-${r.id}`,
            kind: "reply",
            title: fill(t.replyFrom, { name: r.guest_name }),
            sub: r.attending ? fill(t.replyYes, { n: r.guests }) : t.replyNo,
            at: r.created_at,
            unread: r.created_at > acc.seenAt,
          }),
        );
    }
    if (PLANNER_ENABLED && acc.prefs.notifyTasks) {
      listChecklist()
        .filter((x) => !x.done)
        .slice(0, 3)
        .forEach((x) => out.push({ id: `t-${x.id}`, kind: "task", title: fill(t.taskOpen, { title: x.title }), sub: "", at: "", unread: false }));
    }
    return out;
  }, [acc, t, tick]);
  const unread = notes.filter((n) => n.unread).length;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!acc) return null;
  return (
    <div className="acc-wrap" ref={root}>
      <button
        type="button"
        className="acc-bell"
        data-new={unread ? "" : undefined}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={unread ? `${t.notifications}: ${fill(t.newCount, { n: unread })}` : t.notifications}
        onClick={() => {
          setTick((x) => x + 1);
          setOpen((o) => !o);
        }}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
        {unread > 0 && <span className="acc-dot">{unread > 9 ? "9+" : unread}</span>}
      </button>
      {open && (
        <div className="acc-pop acc-panel" role="dialog" aria-label={t.notifications}>
          <div className="acc-panel-head">
            <h2>{t.notifications}</h2>
            {unread > 0 && (
              <button
                type="button"
                className="acc-link"
                onClick={() => {
                  markNotificationsSeen();
                  setTick((x) => x + 1);
                }}
              >
                {t.markRead}
              </button>
            )}
          </div>
          {notes.length === 0 ? (
            <p className="acc-empty">{t.noNotifications}</p>
          ) : (
            <ul className="acc-list">
              {notes.map((n, i) => (
                <li key={n.id} className="acc-note" data-unread={n.unread ? "" : undefined} style={{ ["--i" as string]: i }}>
                  <span className="acc-note-ico" data-kind={n.kind} aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      {n.kind === "reply" ? <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /> : <path d="M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />}
                    </svg>
                  </span>
                  <div>
                    <p className="acc-note-t">{n.title}</p>
                    {n.sub && <p className="acc-note-s">{n.sub}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
