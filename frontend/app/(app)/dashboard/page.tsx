"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Check, CheckCheck, CalendarClock, Copy, ExternalLink, Inbox, PenSquare, Send, Sparkles, X } from "lucide-react";
import { AreaChart, Avatar, Button, Card, Counter, Empty, Item, Modal, NetStack, Skeleton, Spark, Stagger } from "@/components/ui";
import { api } from "@/lib/api";
import { useApp } from "@/lib/store";
import { useLive } from "@/lib/live";
import { useFetch } from "@/lib/hooks";
import { fmtWhen, sameDay, startOfDay, timeAgo, compact } from "@/lib/utils";
import type { Audit, Post, PlanDay } from "@/lib/types";

function greeting() { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; }

function Stat({ label, value, icon: I, tone, data, href }: { label: string; value: number; icon: typeof Inbox; tone: string; data: number[]; href: string }) {
  return (
    <Link href={href} className="block">
      <Card hover className="group relative overflow-hidden p-5">
        <div className={`absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-20 blur-2xl transition-opacity group-hover:opacity-40 ${tone}`} />
        <div className="relative flex items-start justify-between">
          <span className={`flex h-11 w-11 items-center justify-center rounded-xl text-white shadow-lg ${tone}`}><I size={21} /></span>
          <Spark data={data} />
        </div>
        <p className="relative mt-4 font-display text-4xl font-bold"><Counter value={value} /></p>
        <p className="relative mt-0.5 text-sm font-semibold text-ink-2">{label}</p>
      </Card>
    </Link>
  );
}

function PlanModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { ws, fail, me, refresh } = useApp(); const router = useRouter(); const [days, setDays] = useState<PlanDay[] | null>(null); const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open || !ws) return; setDays(null); setBusy(true);
    api<{ result: PlanDay[] }>("/ai/plan", { method: "POST", body: { ws: ws.id } }).then((r) => { setDays(r.result); refresh(); }).catch((e) => { fail(e); onClose(); }).finally(() => setBusy(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  return (
    <Modal open={open} onClose={onClose} title="Your week, planned" wide>
      <p className="mb-4 text-sm text-ink-2">Seven themes for {ws?.name}, based on its brand brain. This used one AI credit{me?.plan ? ` (${me.plan.ai - me.aiUsed} left)` : ""}.</p>
      {busy && <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14" />)}</div>}
      <Stagger className="space-y-2">
        {days?.map((d) => (
          <Item key={d.day}>
            <div className="flex items-center gap-4 rounded-2xl border border-line p-3.5 transition-colors hover:border-primary-200 hover:bg-primary-50/50">
              <div className="w-20 shrink-0 rounded-xl bg-primary-100 py-2 text-center text-xs font-extrabold text-primary-700">{d.day.slice(0, 3).toUpperCase()}</div>
              <div className="min-w-0 flex-1"><p className="font-bold">{d.theme}</p><p className="text-sm text-ink-2">{d.idea}</p></div>
              <Button size="sm" variant="soft" onClick={() => { sessionStorage.setItem("relay.idea", `${d.theme}: ${d.idea}`); router.push("/compose"); }}>Use</Button>
            </div>
          </Item>
        ))}
      </Stagger>
    </Modal>
  );
}

function Today() {
  const { me, ws, canManage, toast, fail } = useApp(); const live = useLive(); const params = useSearchParams(); const router = useRouter();
  const [plan, setPlan] = useState(false); const [busy, setBusy] = useState<number | null>(null);
  const audit = useFetch<Audit[]>(canManage ? "/audit" : null);
  useEffect(() => { if (params.get("plan")) { setPlan(true); router.replace("/dashboard"); } }, [params, router]);

  const { posts, messages, loading } = live;
  const pending = posts.filter((p) => p.status === "pending");
  const scheduled = posts.filter((p) => p.status === "scheduled").sort((a, b) => (a.at ?? 0) - (b.at ?? 0));
  const unanswered = messages.filter((m) => !m.reply);
  const week = useMemo(() => Array.from({ length: 7 }, (_, i) => { const day = startOfDay(Date.now() - (6 - i) * 86400000); const set = posts.filter((p) => p.status === "published" && p.at && sameDay(p.at, day)); return { label: new Date(day).toLocaleDateString("en", { weekday: "short" }), value: set.reduce((s, p) => s + (p.metrics?.reach ?? 0), 0), n: set.length }; }), [posts]);
  const reach = week.reduce((s, d) => s + d.value, 0); const publishedWeek = week.reduce((s, d) => s + d.n, 0);

  async function decide(p: Post, approve: boolean) {
    setBusy(p.id);
    try { await api(`/posts/${p.id}/decide`, { method: "POST", body: { approve, note: approve ? undefined : "Needs changes" } }); toast(approve ? "Approved and scheduled" : "Post rejected"); live.reload(); } catch (e) { fail(e); } finally { setBusy(null); }
  }
  async function approveAll() { setBusy(-1); try { for (const p of pending) await api(`/posts/${p.id}/decide`, { method: "POST", body: { approve: true } }); toast(`${pending.length} posts approved`); live.reload(); } catch (e) { fail(e); } finally { setBusy(null); } }
  const link = typeof window !== "undefined" && ws ? `${window.location.origin}/portal/${ws.portal}` : "";

  return (
    <div>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="relative mb-6 overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-[#2a1a66] via-[#3b2392] to-primary-600 p-6 text-white shadow-2xl shadow-primary/30 sm:p-8">
        <div className="orb absolute -right-10 -top-16 h-64 w-64 rounded-full bg-white/15 blur-3xl" /><div className="absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-peach/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div>
            <p className="text-sm font-semibold text-white/70">{new Date().toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" })}</p>
            <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">{greeting()}, {me?.user.name.split(" ")[0]}</h1>
            <p className="mt-2 max-w-md text-white/75">{loading ? "Checking your workspace…" : pending.length || unanswered.length ? <>You have <b className="text-white">{pending.length} post{pending.length === 1 ? "" : "s"}</b> to approve and <b className="text-white">{unanswered.length} message{unanswered.length === 1 ? "" : "s"}</b> waiting in {ws?.name}.</> : `Everything is up to date in ${ws?.name}.`}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/compose"><Button className="!bg-white !text-primary-700 shadow-xl hover:!bg-primary-50" icon={<PenSquare size={17} />}>New post</Button></Link>
            <Button variant="ghost" className="!bg-white/15 !text-white hover:!bg-white/25" icon={<Sparkles size={17} />} onClick={() => setPlan(true)}>Plan my week</Button>
          </div>
        </div>
      </motion.div>

      <Stagger className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[
          { label: "Messages waiting", value: unanswered.length, icon: Inbox, tone: "bg-gradient-to-br from-[#ff9b7a] to-[#ff7a9e]", data: [3, 5, 2, 6, 4, 7, unanswered.length || 1], href: "/inbox" },
          { label: "Awaiting approval", value: pending.length, icon: CheckCheck, tone: "bg-gradient-to-br from-[#ffd66b] to-[#ffb340]", data: [1, 3, 2, 4, 3, 2, pending.length || 1], href: "/posts" },
          { label: "Scheduled", value: scheduled.length, icon: CalendarClock, tone: "bg-gradient-to-br from-[#9b82ff] to-[#5b3fd6]", data: [2, 4, 3, 5, 6, 5, scheduled.length || 1], href: "/calendar" },
          { label: "Published this week", value: publishedWeek, icon: Send, tone: "bg-gradient-to-br from-[#7be0b4] to-[#2fa77a]", data: week.map((d) => d.n), href: "/posts" },
        ].map((s) => <Item key={s.label}>{loading ? <Skeleton className="h-36" /> : <Stat {...s} />}</Item>)}
      </Stagger>

      <div className="grid gap-6 xl:grid-cols-[1.45fr_1fr]">
        <Card className="p-6">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="font-display text-lg font-bold">Waiting for approval</h2><p className="text-sm text-ink-2">{pending.length ? "Review before it goes out." : "Nothing is waiting for you."}</p></div>
            {pending.length > 1 && canManage && <Button size="sm" variant="soft" loading={busy === -1} icon={<CheckCheck size={15} />} onClick={approveAll}>Approve all</Button>}
          </div>
          {loading ? <div className="mt-4 space-y-3"><Skeleton className="h-20" /><Skeleton className="h-20" /></div> : pending.length === 0 ? <Empty icon={<CheckCheck size={28} />} title="All caught up" text="New posts from your team will show up here." /> : (
            <Stagger className="mt-4 space-y-3">
              {pending.map((p) => (
                <Item key={p.id}>
                  <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-line p-4 transition-colors hover:border-primary-200">
                    <div className="min-w-0 flex-1"><p className="line-clamp-2 text-[15px] font-semibold">{p.text}</p><div className="mt-2 flex flex-wrap items-center gap-3 text-xs font-semibold text-ink-3"><NetStack list={p.networks} size={20} /><span>{fmtWhen(p.at)}</span>{p.by && <span className="flex items-center gap-1.5"><Avatar name={p.by} size={18} />{p.by}</span>}</div></div>
                    {canManage ? <div className="flex gap-2"><Button size="sm" variant="ok" loading={busy === p.id} icon={<Check size={15} />} onClick={() => decide(p, true)}>Approve</Button><Button size="sm" variant="outline" icon={<X size={15} />} onClick={() => decide(p, false)}>Reject</Button></div> : <span className="text-xs font-bold text-warn">Waiting for a manager</span>}
                  </div>
                </Item>
              ))}
            </Stagger>
          )}
        </Card>

        <Card className="p-6">
          <div className="flex items-start justify-between"><div><h2 className="font-display text-lg font-bold">Reach, last 7 days</h2><p className="text-sm text-ink-2">Published posts only</p></div><div className="text-right"><p className="font-display text-2xl font-bold grad-text">{compact(reach)}</p><p className="text-xs font-semibold text-ink-3">total reach</p></div></div>
          <div className="mt-3">{loading ? <Skeleton className="h-52" /> : <AreaChart data={week.map((d) => ({ label: d.label, value: d.value }))} format={(n) => `${n.toLocaleString()} reach`} />}</div>
        </Card>

        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between"><h2 className="font-display text-lg font-bold">Up next</h2><Link href="/calendar" className="flex items-center gap-1 text-sm font-bold text-primary-600 hover:underline">Calendar <ArrowRight size={14} /></Link></div>
          {loading ? <div className="space-y-3"><Skeleton className="h-14" /><Skeleton className="h-14" /></div> : scheduled.length === 0 ? <Empty icon={<CalendarClock size={26} />} title="Nothing scheduled" action={<Link href="/compose"><Button size="sm">Write a post</Button></Link>} /> : (
            <ul className="relative space-y-4 before:absolute before:bottom-2 before:left-[19px] before:top-2 before:w-px before:bg-line">
              {scheduled.slice(0, 4).map((p) => (
                <li key={p.id} className="relative flex gap-4"><span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-100 text-primary-700"><CalendarClock size={17} /></span><div className="min-w-0"><p className="truncate text-sm font-bold">{p.text}</p><p className="mt-0.5 flex items-center gap-2 text-xs font-semibold text-ink-3"><NetStack list={p.networks} size={18} />{fmtWhen(p.at)}</p></div></li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-6">
          <Card className="p-6">
            <div className="mb-4 flex items-center justify-between"><h2 className="font-display text-lg font-bold">Inbox</h2><Link href="/inbox" className="flex items-center gap-1 text-sm font-bold text-primary-600 hover:underline">Open <ArrowRight size={14} /></Link></div>
            {loading ? <Skeleton className="h-20" /> : unanswered.length === 0 ? <p className="text-sm text-ink-2">No unanswered messages. Nice.</p> : <ul className="space-y-3">{unanswered.slice(0, 3).map((m) => <li key={m.id} className="flex gap-3"><Avatar name={m.who} size={34} /><div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm bg-primary-50 px-3.5 py-2"><p className="flex justify-between text-xs font-bold text-ink-2"><span>{m.who} · {m.network}</span><span className="font-medium text-ink-3">{timeAgo(m.at)}</span></p><p className="mt-0.5 truncate text-sm">{m.text}</p></div></li>)}</ul>}
          </Card>
          {canManage && ws && (
            <Card className="bg-gradient-to-br from-primary-50 to-white p-6">
              <h2 className="font-display text-lg font-bold">Client approval link</h2><p className="mt-1 text-sm text-ink-2">Send this to {ws.name}. They approve posts with no login.</p>
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-primary-200 bg-white p-1.5 pl-3"><span className="min-w-0 flex-1 truncate text-xs font-semibold text-ink-2">{link}</span><Button size="sm" variant="soft" icon={<Copy size={14} />} onClick={() => { navigator.clipboard?.writeText(link); toast("Link copied"); }}>Copy</Button><Link href={`/portal/${ws.portal}`} target="_blank" aria-label="Open the client portal"><Button size="sm" variant="ghost"><ExternalLink size={15} /></Button></Link></div>
            </Card>
          )}
        </div>
      </div>

      {canManage && audit.data && audit.data.length > 0 && (
        <Card className="mt-6 p-6">
          <div className="mb-4 flex items-center justify-between"><h2 className="font-display text-lg font-bold">Recent activity</h2><Link href="/activity" className="flex items-center gap-1 text-sm font-bold text-primary-600 hover:underline">See all <ArrowRight size={14} /></Link></div>
          <ul className="grid gap-3 sm:grid-cols-2">{audit.data.slice(0, 4).map((a) => <li key={a.id} className="flex items-center gap-3 text-sm"><Avatar name={a.user} size={32} /><span className="min-w-0 flex-1"><b>{a.user}</b> <span className="text-ink-2">{a.action.charAt(0).toLowerCase() + a.action.slice(1)}</span></span><span className="shrink-0 text-xs font-semibold text-ink-3">{timeAgo(a.at)}</span></li>)}</ul>
        </Card>
      )}
      <PlanModal open={plan} onClose={() => setPlan(false)} />
    </div>
  );
}
export default function Page() { return <Suspense><Today /></Suspense>; }
