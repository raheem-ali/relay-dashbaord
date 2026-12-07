"use client";
import { motion } from "framer-motion";
import { History } from "lucide-react";
import { Avatar, Card, Empty, PageHeader, Skeleton } from "@/components/ui";
import { useFetch } from "@/lib/hooks";
import { fmtDay, fmtTime, startOfDay } from "@/lib/utils";
import type { Audit } from "@/lib/types";

export default function Activity() {
  const { data, loading } = useFetch<Audit[]>("/audit");
  const groups = (data ?? []).reduce<Record<number, Audit[]>>((a, x) => { (a[startOfDay(x.at)] ??= []).push(x); return a; }, {});
  return (
    <div>
      <PageHeader title="Activity" subtitle="Who did what, and when. The latest 100 actions across the account." />
      <Card className="p-6">
        {loading ? <div className="space-y-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div> : !data?.length ? <Empty icon={<History size={28} />} title="No activity yet" /> : (
          <div className="space-y-8">
            {Object.entries(groups).sort((a, b) => +b[0] - +a[0]).map(([day, list]) => (
              <section key={day}><h2 className="mb-4 text-xs font-extrabold uppercase tracking-[0.14em] text-ink-3">{fmtDay(+day)}</h2>
                <ul className="relative space-y-4 before:absolute before:bottom-3 before:left-[19px] before:top-3 before:w-px before:bg-line">
                  {list.map((a, i) => (
                    <motion.li key={a.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 8) * 0.04 }} className="relative flex items-center gap-4"><span className="relative z-10 rounded-full ring-4 ring-white"><Avatar name={a.user} size={40} /></span><p className="min-w-0 flex-1 text-[15px]"><b>{a.user}</b> <span className="text-ink-2">{a.action.charAt(0).toLowerCase() + a.action.slice(1)}</span></p><span className="shrink-0 text-xs font-semibold text-ink-3">{fmtTime(a.at)}</span></motion.li>))}
                </ul>
              </section>))}
          </div>)}
      </Card>
    </div>
  );
}
