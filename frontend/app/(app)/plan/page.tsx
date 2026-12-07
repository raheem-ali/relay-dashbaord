"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { Check, Layers, ListChecks, Sparkles, Users } from "lucide-react";
import { Button, Card, PageHeader, Ring } from "@/components/ui";
import { api } from "@/lib/api";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

export default function Plan() {
  const { me, refresh, toast, fail, isOwner } = useApp(); const [busy, setBusy] = useState("");
  if (!me || !me.plan || !me.usage) return null;
  async function pick(key: string) { setBusy(key); try { const r = await api<{ note: string }>("/account/plan", { method: "POST", body: { plan: key } }); toast(r.note, "info"); await refresh(); } catch (e) { fail(e); } finally { setBusy(""); } }
  const plan = me.plan, usage = me.usage;
  const meters = [{ l: "Client workspaces", v: usage.workspaces, m: plan.ws, I: Layers }, { l: "Team seats", v: usage.seats, m: plan.seats, I: Users }, { l: "AI credits used", v: me.aiUsed, m: plan.ai, I: Sparkles }, { l: "Posts in the queue", v: usage.queue, m: usage.queueLimit, I: ListChecks }];
  return (
    <div>
      <PageHeader title="Plan and usage" subtitle="What your account includes and how much you have used this month." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {meters.map((m, i) => <motion.div key={m.l} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}><Card className="flex items-center gap-4 p-5"><Ring value={m.v} max={m.m} size={84} label={String(m.v)} sub={`of ${m.m.toLocaleString()}`} /><div><m.I size={18} className="text-primary-600" /><p className="mt-1 text-sm font-bold">{m.l}</p></div></Card></motion.div>)}
      </div>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {me.plans.map((p, i) => { const cur = p.key === plan.key; return (
          <motion.div key={p.key} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.07 }}>
            <Card hover className={cn("flex h-full flex-col p-6", cur && "!border-primary ring-4 ring-primary/15")}>
              <div className="flex items-center justify-between"><h2 className="font-display text-xl font-bold">{p.name}</h2>{cur && <span className="rounded-full bg-primary px-3 py-1 text-xs font-bold text-white">Current</span>}</div>
              <p className="mt-3 font-display text-4xl font-bold">${p.price}<span className="text-base font-medium text-ink-3"> /mo</span></p>
              <ul className="mt-5 flex-1 space-y-2.5 text-sm font-semibold">{[`${p.ws} client workspace${p.ws > 1 ? "s" : ""}`, `${p.seats} team seat${p.seats > 1 ? "s" : ""}`, `${p.ai.toLocaleString()} AI credits a month`, "Client approval links"].map((t) => <li key={t} className="flex items-center gap-2.5"><Check size={16} className="text-primary-600" />{t}</li>)}</ul>
              <Button className="mt-6" variant={cur ? "outline" : "primary"} disabled={cur || !isOwner} loading={busy === p.key} onClick={() => pick(p.key)}>{cur ? "Your plan" : isOwner ? `Switch to ${p.name}` : "Owner only"}</Button>
            </Card>
          </motion.div>); })}
      </div>
      <p className="mt-6 rounded-2xl bg-warn-50 p-4 text-sm font-semibold text-warn">Billing is not connected yet. Switching plan changes your limits but nothing is charged. Prices are display only.</p>
    </div>
  );
}
