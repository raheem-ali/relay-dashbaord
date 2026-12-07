"use client";
import { useMemo } from "react";
import { Eye, Heart, MessageCircle, Send } from "lucide-react";
import { AreaChart, Card, Counter, Item, NetStack, PageHeader, Ring, Skeleton, Stagger } from "@/components/ui";
import { useApp } from "@/lib/store";
import { useLive } from "@/lib/live";
import { useFetch } from "@/lib/hooks";
import { compact, fmtWhen } from "@/lib/utils";
import { statusStyle } from "@/components/ui";
import type { Report, Status } from "@/lib/types";

export default function Reports() {
  const { ws } = useApp(); const { posts } = useLive(); const { data: r, loading, error } = useFetch<Report>(ws ? `/ws/${ws.id}/report` : null);
  const mix = useMemo(() => (["published", "scheduled", "pending", "draft", "rejected"] as Status[]).map((s) => ({ s, n: posts.filter((p) => p.status === s).length })), [posts]);
  const top = posts.filter((p) => p.metrics).sort((a, b) => (b.metrics?.reach ?? 0) - (a.metrics?.reach ?? 0)).slice(0, 5); const total = posts.length || 1;
  const rate = r && r.messages ? Math.round((r.replied / r.messages) * 100) : 0;
  const cards = r ? [{ l: "Total reach", v: r.reach, I: Eye, c: "from-[#9b82ff] to-[#5b3fd6]" }, { l: "Likes", v: r.likes, I: Heart, c: "from-[#ff9b7a] to-[#ff7a9e]" }, { l: "Posts published", v: r.published, I: Send, c: "from-[#7be0b4] to-[#2fa77a]" }, { l: "Messages", v: r.messages, I: MessageCircle, c: "from-[#ffd66b] to-[#ffb340]" }] : [];
  return (
    <div>
      <PageHeader title="Reports" subtitle={`How ${ws?.name} is doing. Numbers are per client and never mixed.`} />
      {error ? <Card className="p-8 text-center text-ink-2">{error}</Card> : loading || !r ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32" />)}</div> : (
        <>
          <Stagger className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            {cards.map((c) => <Item key={c.l}><Card hover className="p-5"><span className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg ${c.c}`}><c.I size={20} /></span><p className="mt-4 font-display text-3xl font-bold"><Counter value={c.v} format={compact} /></p><p className="text-sm font-semibold text-ink-2">{c.l}</p></Card></Item>)}
          </Stagger>
          <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
            <Card className="p-6"><h2 className="font-display text-lg font-bold">Reach by day</h2><p className="text-sm text-ink-2">Last seven days</p><div className="mt-3"><AreaChart data={r.days.map((d) => ({ label: new Date(d.date + "T12:00").toLocaleDateString("en", { weekday: "short" }), value: d.reach }))} format={(n) => `${n.toLocaleString()} reach`} /></div></Card>
            <Card className="p-6"><h2 className="font-display text-lg font-bold">Reply rate</h2><div className="mt-4 flex items-center gap-6"><Ring value={r.replied} max={r.messages || 1} size={120} label={`${rate}%`} sub="answered" /><p className="text-sm text-ink-2"><b className="text-ink">{r.replied}</b> of <b className="text-ink">{r.messages}</b> messages have a reply.</p></div>
              <h3 className="mt-6 text-sm font-bold">Post status mix</h3>
              <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-primary-50">{mix.filter((m) => m.n).map((m) => <div key={m.s} title={`${m.s}: ${m.n}`} className={`${statusStyle(m.s).c} transition-all`} style={{ width: `${(m.n / total) * 100}%` }} />)}</div>
              <ul className="mt-3 grid grid-cols-2 gap-1.5 text-xs font-bold">{mix.map((m) => <li key={m.s} className="flex items-center gap-2 text-ink-2"><span className={`h-3 w-3 rounded ${statusStyle(m.s).c}`} />{statusStyle(m.s).l} <span className="text-ink-3">{m.n}</span></li>)}</ul>
            </Card>
          </div>
          <Card className="mt-6 overflow-hidden"><div className="p-6 pb-3"><h2 className="font-display text-lg font-bold">Top posts</h2></div>
            {top.length === 0 ? <p className="p-6 pt-0 text-sm text-ink-2">Published posts will rank here.</p> : <ul className="divide-y divide-line">{top.map((p, i) => <li key={p.id} className="flex flex-wrap items-center gap-4 px-6 py-3.5"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-100 text-sm font-extrabold text-primary-700">{i + 1}</span><span className="min-w-0 flex-1 basis-56"><span className="line-clamp-1 font-semibold">{p.text}</span><span className="text-xs text-ink-3">{fmtWhen(p.at)}</span></span><NetStack list={p.networks} size={20} /><span className="w-20 text-right text-sm font-bold">{compact(p.metrics!.reach)} <span className="text-xs font-medium text-ink-3">reach</span></span></li>)}</ul>}
          </Card>
        </>)}
    </div>
  );
}
