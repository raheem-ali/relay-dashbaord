"use client";
import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import { ChevronRight, Search } from "lucide-react";
import { Avatar, Badge, Card, Empty, PageHeader, Skeleton } from "@/components/ui";
import { useFetch } from "@/lib/hooks";
import { cn, fmtDay } from "@/lib/utils";
import type { AdminAccount } from "@/lib/types";

export default function Accounts() {
  const { data, loading } = useFetch<AdminAccount[]>("/admin/accounts"); const [q, setQ] = useState(""); const [f, setF] = useState<"all" | "active" | "suspended">("all");
  const list = (data ?? []).filter((a) => (f === "all" || a.status === f) && `${a.name} ${a.owner} ${a.ownerEmail}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <PageHeader title="Accounts" subtitle="Every agency and brand using Relay. Open one to switch it on or off, change its plan or sign in as its people." />
      <div className="mb-5 flex flex-wrap items-center gap-3"><div className="relative w-full sm:w-72"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" /><input className="input !pl-10" placeholder="Search accounts" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search accounts" /></div>
        {(["all", "active", "suspended"] as const).map((k) => <button key={k} onClick={() => setF(k)} className={cn("rounded-full px-4 py-2 text-sm font-bold capitalize", f === k ? "bg-ink text-white" : "bg-white text-ink-2 ring-1 ring-line")}>{k}</button>)}</div>
      <Card className="overflow-hidden">
        {loading ? <div className="space-y-3 p-5">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div> : list.length === 0 ? <Empty icon={<Search size={26} />} title="No accounts match" /> : (
          <ul className="divide-y divide-line">{list.map((a, i) => (
            <motion.li key={a.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}>
              <Link href={`/admin/accounts/${a.id}`} className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4 transition-colors hover:bg-primary-50/60">
                <Avatar name={a.name} size={44} /><span className="min-w-0 flex-1 basis-48"><b className="block truncate font-display">{a.name}</b><span className="text-xs text-ink-3">{a.owner} · {a.ownerEmail}</span></span>
                <Badge className="capitalize">{a.plan}</Badge><span className="text-sm font-semibold text-ink-2">{a.users} people · {a.workspaces} clients</span><span className="hidden text-xs text-ink-3 md:block">since {fmtDay(a.createdAt)}</span>
                <span className={cn("rounded-full px-3 py-1 text-xs font-bold capitalize", a.status === "active" ? "bg-ok-50 text-ok" : "bg-bad-50 text-bad")}>{a.status}</span><ChevronRight size={18} className="text-ink-3" />
              </Link>
            </motion.li>))}</ul>)}
      </Card>
    </div>
  );
}
