"use client";
import { useParams } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, PartyPopper, X } from "lucide-react";
import Logo from "@/components/Logo";
import PostPreview from "@/components/PostPreview";
import { Button, NetStack, Skeleton } from "@/components/ui";
import { api } from "@/lib/api";
import { useFetch } from "@/lib/hooks";
import { fmtWhen } from "@/lib/utils";
import type { Post } from "@/lib/types";

export default function Portal() {
  const { token } = useParams<{ token: string }>(); const { data, loading, error, setData } = useFetch<{ name: string; posts: Post[] }>(`/portal/${token}`);
  const [busy, setBusy] = useState<number | null>(null); const [rej, setRej] = useState<number | null>(null); const [note, setNote] = useState(""); const [done, setDone] = useState(0); const [err, setErr] = useState("");
  async function decide(p: Post, approve: boolean) {
    setBusy(p.id); setErr("");
    try { await api(`/portal/${token}/${p.id}`, { method: "POST", body: { approve, note } }); setData((d) => (d ? { ...d, posts: d.posts.filter((x) => x.id !== p.id) } : d)); setDone((n) => n + 1); setRej(null); setNote(""); } catch (e) { setErr(e instanceof Error ? e.message : "Something went wrong"); } finally { setBusy(null); }
  }
  return (
    <div className="min-h-dvh bg-gradient-to-b from-primary-50 to-canvas">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-6"><Logo /><span className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-ink-3 ring-1 ring-line">Client approval</span></header>
      <main className="mx-auto max-w-3xl px-5 pb-16">
        {error ? (
          <div className="mt-10 rounded-3xl bg-white p-10 text-center shadow-xl ring-1 ring-line"><h1 className="font-display text-2xl font-bold">Invalid link</h1><p className="mt-2 text-ink-2">This approval link is not valid. Ask your agency for a new one.</p></div>
        ) : loading || !data ? <div className="space-y-4"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-72" /></div> : (
          <>
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}><h1 className="font-display text-3xl font-bold">Hello, {data.name}</h1><p className="mt-2 text-ink-2">{data.posts.length ? `You have ${data.posts.length} post${data.posts.length > 1 ? "s" : ""} waiting for your approval. Nothing goes out until you say so.` : "Everything has been reviewed."}</p></motion.div>
            {err && <p role="alert" className="mt-4 rounded-xl bg-bad-50 p-3 text-sm font-semibold text-bad">{err}</p>}
            <div className="mt-8 space-y-6">
              <AnimatePresence>
                {data.posts.map((p) => (
                  <motion.article key={p.id} layout initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 80, rotate: 3 }} className="grid gap-5 rounded-3xl bg-white p-5 shadow-xl shadow-primary/15 ring-1 ring-line sm:grid-cols-[240px_1fr]">
                    <PostPreview network={p.networks[0] ?? "Instagram"} name={data.name} text={p.text} />
                    <div className="flex flex-col"><div className="flex flex-wrap items-center gap-3 text-sm font-semibold text-ink-3"><NetStack list={p.networks} size={24} />{fmtWhen(p.at)}</div><p className="mt-4 flex-1 whitespace-pre-wrap text-[15px] leading-relaxed">{p.text}</p>
                      {rej === p.id ? <div className="mt-4 space-y-2"><textarea className="input min-h-20" autoFocus placeholder="What should change? (optional)" value={note} onChange={(e) => setNote(e.target.value)} /><div className="flex gap-2"><Button variant="danger" loading={busy === p.id} onClick={() => decide(p, false)}>Send feedback</Button><Button variant="ghost" onClick={() => setRej(null)}>Cancel</Button></div></div>
                        : <div className="mt-4 flex flex-wrap gap-3"><Button variant="ok" size="lg" loading={busy === p.id} icon={<Check size={18} />} onClick={() => decide(p, true)}>Approve</Button><Button variant="outline" size="lg" icon={<X size={18} />} onClick={() => setRej(p.id)}>Request changes</Button></div>}
                    </div>
                  </motion.article>))}
              </AnimatePresence>
            </div>
            {data.posts.length === 0 && (
              <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="mt-10 rounded-3xl bg-white p-10 text-center shadow-xl ring-1 ring-line"><motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.2 }} className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-ok-50 text-ok"><PartyPopper size={36} /></motion.div><h2 className="mt-5 font-display text-2xl font-bold">{done ? "Thank you!" : "All caught up"}</h2><p className="mt-2 text-ink-2">{done ? `You reviewed ${done} post${done > 1 ? "s" : ""}. Your agency has been notified.` : "There is nothing to review right now."}</p></motion.div>)}
          </>)}
      </main>
    </div>
  );
}
