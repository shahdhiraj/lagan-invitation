/** /my-wedding/<section>: the couple's workspace, inside the same dashboard shell as the other portals. */
import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Assistant } from "@/components/planner/Assistant";
import { type Workbench } from "@/components/planner/RecordManager";
import { Accommodation, Catering, Transport } from "@/components/planner/sections/logistics";
import { Bookings, Budget, Expenses, Quotations } from "@/components/planner/sections/money";
import { Family, Guests, Rsvp, Seating } from "@/components/planner/sections/people";
import { Checklist, Overview, Shortlisted, Timeline, WeddingSettings } from "@/components/planner/sections/plan";
import { Documents, Invitations } from "@/components/planner/sections/share";
import type { SectionProps } from "@/components/planner/sections/shared";
import { Loading } from "@/components/planner/ui";
import { DashboardLayout, type NavTabItem } from "@/components/dashboard/DashboardLayout";
import { getDict } from "@/i18n";
import { plannerText, type PlannerKey } from "@/i18n/planner";
import { useAccount } from "@/lib/account";
import { weddingApi, type Workspace } from "@/lib/plannerApi";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import type { Locale } from "@/lib/types";
import { canSeeFinance } from "@/planner/permissions";
import { errorText } from "@/components/planner/util";

function AssistantSection({ bench }: SectionProps) {
  return <Assistant lang={bench.lang} wid={bench.wid} onSaved={() => void bench.reload()} />;
}

const SECTIONS: { id: string; word: PlannerKey; finance?: boolean; icon: string; view: (p: SectionProps) => ReactNode }[] = [
  { id: "overview", word: "tOverview", icon: "M3 13h8V3H3zM13 21h8V11h-8zM13 3v6h8V3zM3 21h8v-6H3z", view: Overview },
  { id: "ai-assistant", word: "tAi", icon: "M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8zM18 16l.9 2.1L21 19l-2.1.9L18 22l-.9-2.1L15 19l2.1-.9z", view: AssistantSection },
  { id: "budget", word: "tBudget", finance: true, icon: "M12 3v18M16.5 7.5C15.5 6 14 5.500 12 5.500c-2.500 0-4 1.200-4 3s1.500 2.600 4 3.200 4 1.500 4 3.300-1.500 3-4 3c-2 0-3.700-.7-4.700-2.200", view: Budget },
  { id: "expenses", word: "tExpenses", finance: true, icon: "M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6", view: Expenses },
  { id: "guests", word: "tGuests", icon: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M16 3.500a4 4 0 0 1 0 7.500M22 21v-2a5 5 0 0 0-3.500-4.700", view: Guests },
  { id: "rsvp", word: "tRsvp", icon: "M3 6h18v12H3zM3 7l9 7 9-7", view: Rsvp },
  { id: "seating", word: "tSeating", icon: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v3M12 19v3M2 12h3M19 12h3", view: Seating },
  { id: "checklist", word: "tChecklist", icon: "M9 6h11M9 12h11M9 18h11M3 6l1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2", view: Checklist },
  { id: "timeline", word: "tTimeline", icon: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2", view: Timeline },
  { id: "bookings", word: "tBookings", finance: true, icon: "M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4", view: Bookings },
  { id: "quotations", word: "tQuotations", finance: true, icon: "M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h5", view: Quotations },
  { id: "vendors", word: "tVendors", icon: "M4 10V20h16V10M3 10l2-6h14l2 6zM9 20v-6h6v6", view: Shortlisted },
  { id: "catering", word: "tCatering", icon: "M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 3c-2 1-3 3.500-3 7h3v11", view: Catering },
  { id: "accommodation", word: "tStay", icon: "M3 20V5M3 15h18v5M21 15v-3a3 3 0 0 0-3-3h-7v6M7 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", view: Accommodation },
  { id: "transport", word: "tTransport", icon: "M4 16V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10zM4 11h16M7 20v-4M17 20v-4", view: Transport },
  { id: "invitations", word: "tInvitations", icon: "M12 21s-8-5-8-11a4.500 4.500 0 0 1 8-3 4.500 4.500 0 0 1 8 3c0 6-8 11-8 11z", view: Invitations },
  { id: "documents", word: "tDocuments", icon: "M12 3v12M7 11l5 5 5-5M4 21h16", view: Documents },
  { id: "family", word: "tFamily", icon: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM17 11a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM2 20v-1a5 5 0 0 1 12 0v1M15 20v-1a6 6 0 0 0-1.200-3.600A4.500 4.500 0 0 1 22 18v2", view: Family },
  { id: "settings", word: "tSettings", icon: "M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4", view: WeddingSettings },
];

/** counts loads, so a slower, older answer never replaces a newer one */
let latest = 0;
async function loadLatest(id: number | undefined) {
  const mine = ++latest;
  try {
    const next = await weddingApi.load(id);
    return mine === latest ? { next } : null;
  } catch (error) {
    return mine === latest ? { error } : null;
  }
}

export function MyWeddingPage({ lang }: { lang: Locale }) {
  const t = plannerText(lang);
  const d = getDict(lang);
  const acc = useAccount();
  const navigate = useNavigate();
  const { section = "overview" } = useParams();
  const [params, setParams] = useSearchParams();
  const token = params.get("join") ?? "";
  const [planId, setPlanId] = useState<number | undefined>(undefined);
  const [ws, setWs] = useState<Workspace | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  useDocumentMeta({ title: `${t.mineTitle} · ${d.brand.name}`, lang });

  const server = acc?.source === "api";

  function show(result: Awaited<ReturnType<typeof loadLatest>>) {
    if (!result) return;
    if ("next" in result && result.next) {
      setWs(result.next);
      setError("");
    } else setError(errorText(result.error, lang));
  }
  const reload = async (id: number | undefined = planId) => show(await loadLatest(id));

  useEffect(() => {
    if (!server) return;
    void loadLatest(planId).then((result) => {
      if (!result) return;
      if ("next" in result && result.next) {
        setWs(result.next);
        setError("");
      } else setError(errorText(result.error, lang));
    });
  }, [server, planId, lang]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(id);
  }, [toast]);

  const say = (message: string) => setToast(message);

  const dropToken = () => {
    const next = new URLSearchParams(params);
    next.delete("join");
    setParams(next, { replace: true });
  };

  async function join() {
    try {
      const r = await weddingApi.join(token);
      dropToken();
      setPlanId(r.id);
      await reload(r.id);
    } catch (e) {
      say(errorText(e, lang));
      dropToken();
    }
  }

  const wedding = ws?.wedding;
  const role = ws?.role;
  const finance = role ? canSeeFinance(role) : true;
  const shown = SECTIONS.filter((s) => finance || !s.finance);
  const current = shown.find((s) => s.id === section) ?? shown[0];
  const go = (id: string) => navigate(`/${lang}/my-wedding/${id}`);

  const openTasks = ws?.items?.task.filter((x) => x.status !== "done").length;
  const tabs: NavTabItem[] = wedding
    ? shown.map((s) => ({
        id: s.id,
        label: t[s.word],
        icon: (
          <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-2">
            <path d={s.icon} />
          </svg>
        ),
        ...(s.id === "checklist" && openTasks ? { badge: openTasks } : {}),
      }))
    : [];

  const bench: Workbench | null = wedding ? { wid: wedding.id, lang, reload: () => reload(), toast: say } : null;

  let body: ReactNode;
  if (!server) body = <p className="lg-status">{t.needsAccount}</p>;
  else if (token)
    body = (
      <div className="pl-card max-w-xl">
        <h2 className="font-display text-2xl">{t.joinTitle}</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="lg-btn lg-btn--accent" onClick={() => void join()}>{t.join}</button>
          <button type="button" className="lg-btn lg-btn--ghost" onClick={dropToken}>{t.cancel}</button>
        </div>
      </div>
    );
  else if (!ws)
    body = error ? (
      <div className="lg-status" role="alert">
        {error} <button type="button" className="lg-link" onClick={() => void reload()}>{t.retry}</button>
      </div>
    ) : (
      <Loading lang={lang} />
    );
  else if (!wedding || !role || !ws.items || !bench)
    body = (
      <div className="pl-card max-w-xl">
        <p className="font-display text-2xl">{t.noWedding}</p>
        <p className="lg-hint mt-2">{t.haveInvite}</p>
        <Link className="lg-btn lg-btn--accent mt-4" to={`/${lang}/wedding-planner/start`}>{t.createPlan}</Link>
      </div>
    );
  else
    body = (
      <>
        {wedding.sample && <p className="lg-status">{t.demoBanner}</p>}
        {error && <p className="lg-status" role="alert">{error}</p>}
        {!finance && current.id === "overview" && <p className="lg-hint">{t.noFinance}</p>}
        <h2 className="font-display text-[26px] leading-tight">{t[current.word]}</h2>
        {/* keyed by wedding and section, so no half-typed state is carried across */}
        <div key={`${wedding.id}-${current.id}`}>
          <current.view bench={bench} wedding={wedding} role={role} items={ws.items} members={ws.members} documents={ws.documents ?? []} go={go} />
        </div>
      </>
    );

  return (
    <DashboardLayout
      lang={lang}
      portal="client"
      title={t.mineTitle}
      subtitle={t.mineSubtitle}
      tabs={tabs}
      activeTab={current.id}
      onSelectTab={go}
      toast={toast}
      accountTabs={false}
      actions={
        <>
          {ws && ws.memberships.length > 1 && (
            <label className="no-print">
              <span className="sr-only">{t.switchPlan}</span>
              <select
                className="lg-input !w-auto"
                value={wedding?.id}
                onChange={(e) => {
                  const id = Number(e.target.value);
                  setPlanId(id);
                  setWs(null);
                }}
              >
                {ws.memberships.map((m) => <option key={m.id} value={m.id}>{m.title || t.mineTitle}</option>)}
              </select>
            </label>
          )}
          <Link className="lg-btn lg-btn--ghost lg-btn--sm no-print !min-h-11 !hidden sm:!inline-flex" to={`/${lang}/dashboard/client`}>{d.dashboard.title}</Link>
        </>
      }
    >
      {body}
    </DashboardLayout>
  );
}
