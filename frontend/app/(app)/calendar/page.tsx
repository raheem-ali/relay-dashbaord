"use client";
import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, FileEdit, PenSquare } from "lucide-react";
import { Button, Card, NetStack, PageHeader, Skeleton, statusStyle } from "@/components/ui";
import PostModal from "@/components/PostModal";
import { api } from "@/lib/api";
import { useApp } from "@/lib/store";
import { useLive } from "@/lib/live";
import { cn, fmtTime, sameDay, startOfDay } from "@/lib/utils";
import type { Post } from "@/lib/types";

const DAY = 86400000;
const mondayOf = (ms: number) => startOfDay(ms) - ((new Date(ms).getDay() + 6) % 7) * DAY;

/** The content calendar. Drag a post onto another day to reschedule it. */
function Calendar() {
  const { me, canManage, toast, fail } = useApp(); const { posts, loading, reload } = useLive(); const params = useSearchParams();
  const jump = Number(params.get("at")) || 0; // coming from Compose: show the week of the post just scheduled
  const [mode, setMode] = useState<"week" | "month">("week"); const [off, setOff] = useState(() => (jump ? Math.round((mondayOf(jump) - mondayOf(Date.now())) / (7 * DAY)) : 0)); const [open, setOpen] = useState<Post | null>(null); const [over, setOver] = useState<number | null>(null); const [drag, setDrag] = useState<number | null>(null);
  const days = useMemo(() => {
    const t = Date.now();
    if (mode === "week") { const mon = mondayOf(t) + off * 7 * DAY; return Array.from({ length: 7 }, (_, i) => mon + i * DAY); }
    const d = new Date(t); d.setDate(1); d.setMonth(d.getMonth() + off); const first = mondayOf(d.getTime()); const next = new Date(d); next.setMonth(next.getMonth() + 1); const weeks = Math.ceil((((next.getTime() - first) / DAY) + 0.5) / 7);
    return Array.from({ length: weeks * 7 }, (_, i) => first + i * DAY);
  }, [mode, off]);
  const monthRef = useMemo(() => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + off); return d; }, [off]);
  const range = mode === "week" ? `${new Date(days[0]).toLocaleDateString("en", { month: "short", day: "numeric" })} – ${new Date(days[6]).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" })}` : monthRef.toLocaleDateString("en", { month: "long", year: "numeric" });
  const drafts = posts.filter((p) => p.status === "draft");
  const movable = (p: Post) => p.status !== "published" && p.status !== "draft" && (canManage || p.byId === me?.user.id);

  async function drop(day: number) {
    const p = posts.find((x) => x.id === drag); setOver(null); setDrag(null);
    if (!p || !p.at || sameDay(p.at, day)) return;
    const d = new Date(p.at); const t = new Date(day); t.setHours(d.getHours(), d.getMinutes(), 0, 0);
    if (t.getTime() < Date.now()) return toast("Pick a day that is not in the past", "info");
    try { const r = await api<{ status: string }>(`/posts/${p.id}`, { method: "PUT", body: { text: p.text, networks: p.networks, media: p.media, at: t.getTime() } }); toast(r.status === "pending" ? "Moved. It needs approval again." : "Post rescheduled"); reload(); } catch (e) { fail(e); }
  }
  const chip = (p: Post, compact: boolean) => { const s = statusStyle(p.status); const can = movable(p); return (
    <button key={p.id} draggable={can} onDragStart={(e) => { setDrag(p.id); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(p.id)); }} onDragEnd={() => { setDrag(null); setOver(null); }} onClick={() => setOpen(p)} aria-label={`${p.text.slice(0, 40)} (${s.l})`} data-post={p.id}
      className={cn("block w-full rounded-xl text-left transition-transform hover:-translate-y-0.5 hover:shadow-lg", compact ? "px-2 py-1" : "p-2.5", s.c, can && "cursor-grab active:cursor-grabbing", drag === p.id && "opacity-40")}>
      <span className="flex items-center justify-between text-[11px] font-extrabold"><span>{p.at ? fmtTime(p.at) : ""}</span>{!compact && <s.I size={12} />}</span>
      <span className={cn("mt-0.5 block text-[12.5px] font-semibold leading-snug", compact ? "truncate" : "line-clamp-3")}>{p.text}</span>{!compact && <span className="mt-1.5 block"><NetStack list={p.networks} size={16} /></span>}
    </button>); };

  return (
    <div>
      <PageHeader title="Content calendar" subtitle="Everything queued, with its approval status. Drag a post to another day to reschedule it." actions={<>
        <div className="flex rounded-xl border border-line bg-white p-1 shadow-sm" role="tablist" aria-label="View">{(["week", "month"] as const).map((m) => <button key={m} role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setOff(0); }} className={cn("rounded-lg px-3.5 py-1.5 text-sm font-bold capitalize", mode === m ? "bg-primary text-white" : "text-ink-2")}>{m}</button>)}</div>
        <div className="flex items-center rounded-xl border border-line bg-white p-1 shadow-sm"><button aria-label="Previous" onClick={() => setOff(off - 1)} className="rounded-lg p-2 hover:bg-primary-50"><ChevronLeft size={18} /></button><button onClick={() => setOff(0)} className="min-w-40 px-3 text-sm font-bold">{range}</button><button aria-label="Next" onClick={() => setOff(off + 1)} className="rounded-lg p-2 hover:bg-primary-50"><ChevronRight size={18} /></button></div>
        <Link href="/compose"><Button icon={<PenSquare size={16} />}>New post</Button></Link></>} />
      <div className="grid gap-6 2xl:grid-cols-[1fr_280px]">
        <div className={cn("grid gap-2", mode === "week" ? "md:grid-cols-7" : "grid-cols-7")} data-view={mode}>
          {mode === "month" && ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <p key={d} className="hidden px-2 text-xs font-bold uppercase tracking-wider text-ink-3 md:block">{d}</p>)}
          {days.map((d, i) => {
            const today = sameDay(d, Date.now()); const outside = mode === "month" && new Date(d).getMonth() !== monthRef.getMonth();
            const list = posts.filter((p) => p.at && p.status !== "draft" && sameDay(p.at, d)).sort((a, b) => (a.at ?? 0) - (b.at ?? 0));
            return (
              <motion.div key={d} data-day={d} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 14) * 0.02 }}
                onDragOver={(e) => { if (drag) { e.preventDefault(); setOver(d); } }} onDragLeave={() => setOver((o) => (o === d ? null : o))} onDrop={(e) => { e.preventDefault(); drop(d); }}
                className={cn("rounded-2xl border p-2.5 transition-colors", mode === "week" ? "min-h-[130px] md:min-h-[360px]" : "min-h-[96px] md:min-h-[120px]", today ? "border-primary bg-primary-50/60 ring-4 ring-primary/10" : "border-line bg-white", outside && "opacity-50", over === d && "!border-primary !bg-primary-100")}>
                <div className="mb-2 flex items-baseline gap-2 md:block"><p className="text-xs font-bold uppercase tracking-wider text-ink-3 md:hidden">{new Date(d).toLocaleDateString("en", { weekday: "short" })}</p>{mode === "week" && <p className="hidden text-xs font-bold uppercase tracking-wider text-ink-3 md:block">{new Date(d).toLocaleDateString("en", { weekday: "short" })}</p>}<p className={cn("font-display font-bold", mode === "week" ? "text-xl" : "text-sm", today && "text-primary-600")}>{new Date(d).getDate()}</p></div>
                {loading ? <Skeleton className="h-10" /> : <div className="space-y-1.5">{list.map((p) => chip(p, mode === "month"))}{!list.length && mode === "week" && <p className="text-xs text-ink-3">Nothing planned</p>}</div>}
              </motion.div>
            );
          })}
        </div>
        <Card className="h-fit p-5">
          <h2 className="flex items-center gap-2 font-display text-base font-bold"><FileEdit size={17} className="text-primary-600" />Unscheduled drafts</h2>
          {drafts.length === 0 ? <p className="mt-3 text-sm text-ink-2">No drafts. Save one from Compose.</p> : <ul className="mt-3 space-y-2">{drafts.map((p) => <li key={p.id}><button onClick={() => setOpen(p)} className="w-full rounded-xl border border-line p-3 text-left text-sm font-semibold transition-colors hover:border-primary-200 hover:bg-primary-50"><span className="line-clamp-2">{p.text}</span><span className="mt-2 block"><NetStack list={p.networks} size={18} /></span></button></li>)}</ul>}
          <div className="mt-5 space-y-1.5 border-t border-line pt-4 text-xs font-bold">{(["pending", "scheduled", "published", "rejected", "failed"] as const).map((s) => <p key={s} className="flex items-center gap-2"><span className={cn("h-3 w-3 rounded", statusStyle(s).c)} />{statusStyle(s).l}</p>)}</div>
        </Card>
      </div>
      <PostModal post={open} onClose={() => setOpen(null)} />
    </div>
  );
}
export default function Page() { return <Suspense><Calendar /></Suspense>; }
