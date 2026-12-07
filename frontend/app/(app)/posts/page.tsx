"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ListChecks, PenSquare } from "lucide-react";
import { Button, Empty, Net, PageHeader, Skeleton, StatusBadge } from "@/components/ui";
import PostPreview from "@/components/PostPreview";
import PostModal from "@/components/PostModal";
import { NETWORK_NAMES, STATUSES } from "@/lib/constants";
import { useApp } from "@/lib/store";
import { useLive } from "@/lib/live";
import { cn, fmtWhen } from "@/lib/utils";
import type { Post } from "@/lib/types";

/** Posts as they will look on each network, not as table rows. */
export default function Posts() {
  const { ws } = useApp(); const { posts, loading } = useLive(); const [net, setNet] = useState("all"); const [st, setSt] = useState("all"); const [open, setOpen] = useState<Post | null>(null);
  const counts = useMemo(() => Object.fromEntries(STATUSES.map((s) => [s, posts.filter((p) => p.status === s).length])), [posts]);
  const list = posts.filter((p) => (net === "all" || p.networks.includes(net)) && (st === "all" || p.status === st)).sort((a, b) => (b.at ?? Infinity) - (a.at ?? Infinity));
  const chip = (on: boolean) => cn("flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-bold capitalize transition-colors", on ? "bg-ink text-white" : "bg-white text-ink-2 ring-1 ring-line hover:ring-primary-200");
  return (
    <div>
      <PageHeader title="Posts" subtitle="Every post for this client, drawn the way it will look on each network." actions={<Link href="/compose"><Button icon={<PenSquare size={16} />}>New post</Button></Link>} />
      <div className="no-scrollbar mb-3 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Network">
        <button role="tab" aria-selected={net === "all"} className={chip(net === "all")} onClick={() => setNet("all")}>All networks</button>
        {NETWORK_NAMES.map((n) => <button key={n} role="tab" aria-selected={net === n} className={chip(net === n)} onClick={() => setNet(n)}><Net n={n} size={20} />{n}</button>)}
      </div>
      <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Status">
        {["all", ...STATUSES].map((s) => <button key={s} role="tab" aria-selected={st === s} onClick={() => setSt(s)} className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold capitalize", st === s ? "bg-primary text-white" : "bg-primary-50 text-ink-2 hover:bg-primary-100")}>{s} {s === "all" ? posts.length : counts[s]}</button>)}
      </div>
      {loading && !posts.length ? <div className="columns-1 gap-6 sm:columns-2 xl:columns-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="mb-6 h-72" />)}</div> : list.length === 0 ? <div className="rounded-3xl bg-white shadow ring-1 ring-line"><Empty icon={<ListChecks size={28} />} title="No posts here" text="Try another network or status, or write a new post." action={<Link href="/compose"><Button>Write a post</Button></Link>} /></div> : (
        <div className="columns-1 gap-6 sm:columns-2 xl:columns-3 2xl:columns-4">
          {list.map((p, i) => {
            const n = net !== "all" ? net : p.networks[0];
            return (
              <motion.div key={`${p.id}-${n}`} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 10) * 0.04 }} className="relative mb-7 break-inside-avoid pt-3">
                <div className="absolute left-4 top-0 z-10 flex gap-1.5 shadow-lg"><StatusBadge s={p.status} />{p.networks.length > 1 && net === "all" && <span className="rounded-full bg-ink px-2.5 py-1 text-xs font-bold text-white">+{p.networks.length - 1}</span>}</div>
                <button onClick={() => setOpen(p)} className="block w-full text-left transition-transform duration-300 hover:-translate-y-1.5" aria-label={`Open post: ${p.text.slice(0, 40)}`}>
                  <PostPreview network={n} name={ws?.name ?? "Brand"} text={p.text} media={p.media} when={p.status === "published" ? fmtWhen(p.at) : p.status === "draft" ? "Draft, not scheduled" : p.status === "pending" ? `Waiting for approval · ${fmtWhen(p.at)}` : p.status === "rejected" ? "Rejected" : p.status === "failed" ? "Failed to publish" : `Scheduled · ${fmtWhen(p.at)}`} likes={p.metrics?.likes} />
                </button>
              </motion.div>);
          })}
        </div>)}
      <PostModal post={open} onClose={() => setOpen(null)} />
    </div>
  );
}
