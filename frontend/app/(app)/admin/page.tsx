"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Building2, Layers, ListChecks, MessageCircle, Share2, Users } from "lucide-react";
import { Avatar, Card, Counter, Item, PageHeader, Skeleton, Stagger, statusStyle } from "@/components/ui";
import { useFetch } from "@/lib/hooks";
import { timeAgo } from "@/lib/utils";
import type { Audit, Status } from "@/lib/types";

interface Overview { accounts: { total: number; active: number; suspended: number }; users: number; workspaces: number; connections: number; tasksOpen: number; posts: Record<string, number>; whatsapp24h: number; plans: Record<string, number>; recent: Audit[] }

export default function AdminOverview() {
  const { data: d, loading } = useFetch<Overview>("/admin/overview");
  const cards = d ? [{ l: "Accounts", v: d.accounts.total, I: Building2, c: "from-[#9b82ff] to-[#5b3fd6]", href: "/admin/accounts" }, { l: "People", v: d.users, I: Users, c: "from-[#ff9b7a] to-[#ff7a9e]", href: "/admin/users" }, { l: "Client workspaces", v: d.workspaces, I: Layers, c: "from-[#7be0b4] to-[#2fa77a]", href: "/admin/accounts" }, { l: "Social accounts", v: d.connections, I: Share2, c: "from-[#ffd66b] to-[#ffb340]", href: "/admin/accounts" }, { l: "Open tasks", v: d.tasksOpen, I: ListChecks, c: "from-[#8fd0ff] to-[#5b8bff]", href: "/admin/accounts" }, { l: "WhatsApp, 24h", v: d.whatsapp24h, I: MessageCircle, c: "from-[#7be0b4] to-[#128c7e]", href: "/admin/activity" }] : [];
  const totalPosts = d ? Object.values(d.posts).reduce((a, b) => a + b, 0) || 1 : 1;
  return (
    <div>
      <PageHeader title="Platform overview" subtitle="Everything across every agency and client. You can open or switch off anything from here." />
      {loading || !d ? <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-32" />)}</div> : (
        <>
          <Stagger className="grid grid-cols-2 gap-4 xl:grid-cols-6">{cards.map((c) => <Item key={c.l}><Link href={c.href}><Card hover className="p-5"><span className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg ${c.c}`}><c.I size={20} /></span><p className="mt-4 font-display text-3xl font-bold"><Counter value={c.v} /></p><p className="text-sm font-semibold text-ink-2">{c.l}</p></Card></Link></Item>)}</Stagger>
          <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1fr_1.3fr]">
            <Card className="p-6"><h2 className="font-display text-lg font-bold">Accounts</h2><div className="mt-4 flex h-3 overflow-hidden rounded-full bg-primary-50"><motion.div initial={{ width: 0 }} animate={{ width: `${(d.accounts.active / Math.max(1, d.accounts.total)) * 100}%` }} className="bg-ok" /><div className="flex-1 bg-bad/70" /></div><p className="mt-3 flex justify-between text-sm font-bold"><span className="text-ok">{d.accounts.active} active</span><span className="text-bad">{d.accounts.suspended} suspended</span></p>
              <h3 className="mb-2 mt-6 text-sm font-bold text-ink-2">By plan</h3><ul className="space-y-2">{Object.entries(d.plans).map(([p, n]) => <li key={p} className="flex items-center gap-3 text-sm font-semibold capitalize"><span className="w-16">{p}</span><div className="h-2 flex-1 overflow-hidden rounded-full bg-primary-50"><div className="h-full rounded-full bg-gradient-to-r from-primary to-lilac" style={{ width: `${(n / d.accounts.total) * 100}%` }} /></div>{n}</li>)}</ul></Card>
            <Card className="p-6"><h2 className="font-display text-lg font-bold">Posts by status</h2><ul className="mt-4 space-y-3">{(Object.keys(d.posts) as Status[]).map((s) => <li key={s}><div className="mb-1 flex justify-between text-sm font-bold"><span>{statusStyle(s).l}</span><span>{d.posts[s]}</span></div><div className="h-2.5 overflow-hidden rounded-full bg-primary-50"><motion.div initial={{ width: 0 }} animate={{ width: `${(d.posts[s] / totalPosts) * 100}%` }} className={`h-full rounded-full ${statusStyle(s).c}`} /></div></li>)}</ul></Card>
            <Card className="p-6"><div className="mb-4 flex items-center justify-between"><h2 className="font-display text-lg font-bold">Latest activity</h2><Link href="/admin/activity" className="flex items-center gap-1 text-sm font-bold text-primary-600 hover:underline">All <ArrowRight size={14} /></Link></div>
              <ul className="space-y-3">{d.recent.slice(0, 7).map((a) => <li key={a.id} className="flex items-center gap-3 text-sm"><Avatar name={a.user} size={30} /><span className="min-w-0 flex-1"><b>{a.user}</b> <span className="text-ink-2">{a.action.charAt(0).toLowerCase() + a.action.slice(1)}</span>{a.account && <span className="ml-1.5 rounded-md bg-primary-50 px-1.5 py-0.5 text-[11px] font-bold text-primary-700">{a.account}</span>}</span><span className="shrink-0 text-xs text-ink-3">{timeAgo(a.at)}</span></li>)}</ul></Card>
          </div>
        </>)}
    </div>
  );
}
