/**
 * The Lagan AI conversation. The server answers; this shows its blocks and lets the user choose which suggestions to
 * save. Nothing is written to the wedding without that choice.
 */
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { plannerText, type PlannerKey } from "@/i18n/planner";
import { num } from "@/lib/format";
import { aiApi, weddingApi, type Block, type ChatMessage, type VenueCardData } from "@/lib/plannerApi";
import { useAsyncData } from "@/lib/useAsyncData";
import type { Locale } from "@/lib/types";
import { label } from "@/planner/labels";
import { Bars, SampleTag, Stat } from "./ui";
import { money, dateText, filled, errorText, findingText } from "./util";

type Props = {
  lang: Locale;
  /** the wedding suggestions are saved to; without one the user is asked to save a plan first */
  wid?: number;
  /** a question to start with, from the homepage or landing page */
  first?: string;
  onSaved?: () => void;
};

function VenueResult({ v, guests, lang, wid, onSaved }: { v: VenueCardData; guests: number; lang: Locale; wid?: number; onSaved: (m: string) => void }) {
  const t = plannerText(lang);
  const words = (prefix: "r_" | "g_" | "l_", list: string[]) => list.map((x) => t[`${prefix}${x}` as PlannerKey] ?? x).join(", ");
  async function keep() {
    if (!wid) return onSaved(t.needPlan);
    try {
      await weddingApi.add(wid, "shortlist", { vendorSlug: v.slug, name: v.name });
      onSaved(t.shortlisted);
    } catch (e) {
      onSaved(errorText(e, lang));
    }
  }
  return (
    <li className="rounded-[var(--r-md)] border border-line-2 bg-white p-3 text-sm">
      <p className="flex flex-wrap items-center gap-2 font-semibold">
        <Link className="lg-link" to={`/${lang}/v/${v.slug}`}>{lang === "ne" && v.nameNe ? v.nameNe : v.name}</Link>
        {v.sample && <SampleTag lang={lang} />}
        {v.verified && <span className="lg-tag lg-tag--ok">{t.verified}</span>}
      </p>
      <p className="text-muted">
        {t.capacity}: {v.capacity ? num(v.capacity, lang) : t.unknown} · {t.plateRange}: {v.perPlateMin !== null ? money(v.perPlateMin, lang) : t.priceOnRequest}
        {v.total !== null && ` · ${filled(t.estTotal, { guests }, lang)}: ${money(v.total, lang)}`}
      </p>
      <p className="mt-1">{filled(t.matchScore, { n: v.score }, lang)}{v.reasons.length ? ` · ${words("r_", v.reasons)}` : ""}</p>
      {v.limitations.length > 0 && <p className="text-muted">{t.limits}: {words("l_", v.limitations)}</p>}
      {v.missing.length > 0 && <p className="text-muted">{t.unknown}: {words("g_", v.missing)}</p>}
      <p className="text-muted">{t.notConfirmed}</p>
      <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm mt-2 !min-h-11" onClick={keep}>{t.shortlist}</button>
    </li>
  );
}

function Proposals({ items, lang, wid, onSaved }: { items: Extract<Block, { type: "proposals" }>["items"]; lang: Locale; wid?: number; onSaved: (m: string) => void }) {
  const t = plannerText(lang);
  const [chosen, setChosen] = useState<number[]>([]);
  const [saved, setSaved] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!wid) return onSaved(t.needPlan);
    setBusy(true);
    const done: number[] = [];
    try {
      for (const i of chosen) {
        await weddingApi.add(wid, items[i].kind, items[i].data);
        done.push(i);
      }
      onSaved(t.saved);
    } catch (e) {
      onSaved(errorText(e, lang));
    }
    setSaved((s) => [...s, ...done]);
    setChosen((c) => c.filter((i) => !done.includes(i)));
    setBusy(false);
  }

  return (
    <div>
      <p className="font-semibold">{t.proposals}</p>
      <p className="lg-hint">{t.proposalsNote}</p>
      <ul className="mt-1">
        {items.map((p, i) => (
          <li key={i}>
            <label className="pl-check">
              <input type="checkbox" disabled={saved.includes(i)} checked={saved.includes(i) || chosen.includes(i)} onChange={(e) => setChosen((c) => (e.target.checked ? [...c, i] : c.filter((x) => x !== i)))} />
              <span>
                <span className="text-muted">{t[`k_${p.kind}` as PlannerKey]}:</span> {String(p.data.title ?? p.data.name ?? "")}
                {typeof p.data.estimated === "number" && p.data.estimated > 0 ? ` · ${money(p.data.estimated, lang)}` : ""}
                {saved.includes(i) ? ` ✓` : ""}
              </span>
            </label>
          </li>
        ))}
      </ul>
      <button type="button" className="lg-btn lg-btn--accent lg-btn--sm !min-h-11" disabled={busy || !chosen.length} onClick={save}>{filled(t.saveSelected, { n: chosen.length }, lang)}</button>
    </div>
  );
}

function BlockView({ block, lang, wid, onSaved }: { block: Block; lang: Locale; wid?: number; onSaved: (m: string) => void }) {
  const t = plannerText(lang);
  switch (block.type) {
    case "venues":
      if (!block.items.length) return <p>{t.noVenues}</p>;
      return (
        <div className="space-y-2">
          <ul className="space-y-2">
            {block.items.map((v) => <VenueResult key={v.slug} v={v} guests={block.guests} lang={lang} wid={wid} onSaved={onSaved} />)}
          </ul>
          {block.compare && <Link className="lg-link" to={`/${lang}/venues/compare?v=${block.items.slice(0, 4).map((v) => v.slug).join(",")}`}>{t.compareTitle}</Link>}
          {block.items.some((v) => v.sample) && <p className="lg-hint">{t.sampleNote}</p>}
        </div>
      );
    case "vendors":
      return (
        <ul className="space-y-1">
          {block.items.map((v) => (
            <li key={v.slug} className="flex flex-wrap items-center gap-2">
              <Link className="lg-link" to={`/${lang}/v/${v.slug}`}>{lang === "ne" && v.nameNe ? v.nameNe : v.name}</Link>
              <span className="text-muted">{v.priceFrom ? money(v.priceFrom, lang) : t.priceOnRequest}</span>
              {v.sample && <SampleTag lang={lang} />}
            </li>
          ))}
        </ul>
      );
    case "estimate":
      return (
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-2">
            <Stat label={t.low} value={money(block.estimate.low, lang)} />
            <Stat label={t.planning} value={money(block.estimate.plan, lang)} tone="accent" />
            <Stat label={t.high} value={money(block.estimate.high, lang)} />
          </div>
          <ul className="space-y-1 text-sm">
            {block.estimate.lines.map((l) => (
              <li key={l.service} className="flex flex-wrap justify-between gap-2"><span>{label("service", l.service, lang)}</span><span className="tabular-nums">{money(l.plan, lang)}</span></li>
            ))}
            <li className="flex flex-wrap justify-between gap-2"><span>{t.contingency}</span><span className="tabular-nums">{money(block.estimate.contingency, lang)}</span></li>
          </ul>
          {block.estimate.unpriced.length > 0 && <p className="lg-hint">{t.notEstimated}: {block.estimate.unpriced.map((s) => label("service", s, lang)).join(", ")}</p>}
          <p className="lg-hint">{t.allowanceNote}</p>
        </div>
      );
    case "budget":
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Stat label={t.budget} value={money(block.budget, lang)} />
            <Stat label={t.projected} value={money(block.projected, lang)} />
            <Stat label={t.paid} value={money(block.paid, lang)} />
            <Stat label={block.remaining < 0 ? t.overBy : t.remaining} value={money(Math.abs(block.remaining), lang)} tone={block.remaining < 0 ? "err" : undefined} />
          </div>
          <Bars lang={lang} rows={block.byCategory.map((c) => ({ label: label("category", c.category, lang), value: c.projected, against: c.planned || undefined }))} />
        </div>
      );
    case "findings":
      return <ul className="list-disc space-y-1 pl-5">{block.items.length ? block.items.map((f, i) => <li key={i}>{findingText(f, lang)}</li>) : <li>{t.looksFine}</li>}</ul>;
    case "payments":
    case "tasks":
    case "timeline": {
      const rows =
        block.type === "payments"
          ? block.items.map((x) => [x.title, money(x.outstanding, lang), dateText(x.deadline, lang)])
          : block.type === "tasks"
            ? block.items.map((x) => [x.title, dateText(x.due, lang)])
            : block.items.map((x) => [x.name, dateText(x.date, lang) || t.dateOpen, x.start, x.venue]);
      if (!rows.length) return <p>{t.nothingDue}</p>;
      return <ul className="space-y-1">{rows.map((r, i) => <li key={i}>{r.filter(Boolean).join(" · ")}</li>)}</ul>;
    }
    case "proposals":
      return <Proposals items={block.items} lang={lang} wid={wid} onSaved={onSaved} />;
    case "sources":
      return (
        <p className="text-sm">
          {t.sources}:{" "}
          {block.items.map((s) =>
            /^https?:\/\//i.test(s.url) ? <a key={s.url} className="lg-link mr-2" href={s.url} target="_blank" rel="noopener noreferrer nofollow">{s.name || s.url}</a> : <span key={s.name} className="mr-2">{s.name}</span>,
          )}
        </p>
      );
    default:
      return null;
  }
}

export function Assistant({ lang, wid, first, onSaved }: Props) {
  const t = plannerText(lang);
  const [conversationId, setConversationId] = useState<number | undefined>();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState(first ?? "");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [round, setRound] = useState(0);
  const status = useAsyncData(() => aiApi.status(), []);
  const history = useAsyncData(() => aiApi.list(), [round]);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length) end.current?.scrollIntoView?.({ block: "nearest" });
  }, [messages.length, busy]);

  const say = (m: string) => {
    setNote(m);
    onSaved?.();
  };

  async function send(question: string) {
    const q = question.trim();
    if (q.length < 2 || busy) return;
    setBusy(true);
    setNote("");
    setText("");
    setMessages((m) => [...m, { role: "user", text: q }]);
    try {
      const r = await aiApi.chat(q, lang, conversationId, wid);
      setConversationId(r.conversationId);
      setMessages((m) => [...m, r.message]);
      setRound((n) => n + 1);
    } catch (e) {
      // the question goes back into the box so it can be sent again
      setMessages((m) => m.slice(0, -1));
      setText(q);
      setNote(errorText(e, lang));
    }
    setBusy(false);
  }

  async function open(id: number) {
    if (!id) {
      setConversationId(undefined);
      setMessages([]);
      return;
    }
    try {
      const c = await aiApi.open(id);
      setConversationId(c.id);
      setMessages(c.messages);
    } catch (e) {
      setNote(errorText(e, lang));
    }
  }

  async function forget() {
    if (!conversationId || !window.confirm(t.confirmRemove)) return;
    try {
      await aiApi.remove(conversationId);
      await open(0);
      setRound((n) => n + 1);
    } catch (e) {
      setNote(errorText(e, lang));
    }
  }

  const conversations = history.status === "ready" ? history.data.conversations : [];
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void send(text);
  };

  return (
    <div className="space-y-4">
      {status.status === "ready" && <p className="rounded-[var(--r-md)] bg-blush px-4 py-3 text-sm">{status.data.configured ? t.aiProvider : t.aiBasic}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <label className="min-w-0 flex-1">
          <span className="sr-only">{t.history}</span>
          <select className="lg-input" value={conversationId ?? 0} onChange={(e) => void open(Number(e.target.value))}>
            <option value={0}>{t.newChat}</option>
            {conversations.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </label>
        {conversationId && <button type="button" className="lg-btn lg-btn--text" onClick={forget}>{t.remove}</button>}
      </div>

      <div className="pl-chat" aria-live="polite">
        {messages.map((m, i) =>
          m.role === "user" ? (
            <p key={i} className="pl-bubble pl-bubble-user">{m.text}</p>
          ) : (
            <div key={i} className="pl-bubble pl-bubble-ai w-full !max-w-[80ch] space-y-3 !whitespace-normal">
              {m.notice && <p className="lg-hint">{t[`aiNotice_${m.notice}` as PlannerKey]}</p>}
              {m.text && <p className="whitespace-pre-wrap">{m.text}</p>}
              {m.blocks?.map((b, j) => <BlockView key={`${conversationId}-${i}-${j}`} block={b} lang={lang} wid={wid} onSaved={say} />)}
            </div>
          ),
        )}
        {busy && <p className="pl-bubble pl-bubble-ai" role="status">{t.thinking}</p>}
        <div ref={end} />
      </div>

      {!messages.length && (
        <div className="flex flex-wrap gap-2">
          {(["suggest1", "suggest2", "suggest3", "suggest4"] as const).map((k) => (
            <button key={k} type="button" className="lg-chip !min-h-11 text-left" onClick={() => void send(t[k])}>{t[k]}</button>
          ))}
        </div>
      )}

      {note && <p className="lg-status" role="status">{note}</p>}

      <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
        <label className="min-w-0 flex-1 basis-64">
          <span className="lg-label">{t.ask}</span>
          <textarea
            className="lg-input"
            rows={2}
            maxLength={1500}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void send(text);
              }
            }}
          />
        </label>
        <button type="submit" className="lg-btn lg-btn--accent" disabled={busy || text.trim().length < 2}>{t.send}</button>
      </form>
    </div>
  );
}
