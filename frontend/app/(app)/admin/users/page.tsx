"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, Search } from "lucide-react";
import { Avatar, Badge, Button, Card, PageHeader, Skeleton, Toggle } from "@/components/ui";
import { api } from "@/lib/api";
import { useApp } from "@/lib/store";
import { useFetch } from "@/lib/hooks";
import { timeAgo } from "@/lib/utils";
import type { Role } from "@/lib/types";

interface U { id: number; name: string; email: string; role: Role; active: boolean; account: string; accountId: number; accountStatus: string; lastLogin: number | null }

export default function People() {
  const { data, loading, reload } = useFetch<U[]>("/admin/users"); const { impersonate, toast, fail } = useApp(); const router = useRouter(); const [q, setQ] = useState(""); const [busy, setBusy] = useState<number | null>(null);
  const list = (data ?? []).filter((u) => `${u.name} ${u.email} ${u.account}`.toLowerCase().includes(q.toLowerCase()));
  async function toggle(u: U, v: boolean) { try { await api(`/admin/users/${u.id}/active`, { method: "POST", body: { active: v } }); toast(v ? "Login switched on" : "Login switched off"); reload(); } catch (e) { fail(e); } }
  async function openAs(u: U) { setBusy(u.id); try { await impersonate(u.id); router.push("/dashboard"); } catch (e) { fail(e); setBusy(null); } }
  return (
    <div>
      <PageHeader title="People" subtitle="Everyone with a login, across all accounts." />
      <div className="relative mb-5 w-full sm:w-80"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" /><input className="input !pl-10" placeholder="Search people" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search people" /></div>
      <Card className="overflow-hidden">{loading ? <div className="space-y-3 p-5"><Skeleton className="h-14" /><Skeleton className="h-14" /></div> : <ul className="divide-y divide-line">{list.map((u) => (
        <li key={u.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-3.5"><Avatar name={u.name} size={40} /><span className="min-w-0 flex-1 basis-48"><b className="block truncate">{u.name}</b><span className="text-xs text-ink-3">{u.email}</span></span>
          <Link href={`/admin/accounts/${u.accountId}`} className="text-sm font-bold text-primary-600 hover:underline">{u.account}</Link><Badge className="capitalize">{u.role}</Badge><span className="w-28 text-xs text-ink-3">{u.lastLogin ? timeAgo(u.lastLogin) : "never signed in"}</span>
          <Toggle on={u.active} label={`Login for ${u.name}`} onChange={(v) => toggle(u, v)} /><Button size="sm" variant="soft" icon={<Eye size={14} />} loading={busy === u.id} disabled={!u.active || u.accountStatus === "suspended"} onClick={() => openAs(u)}>Open as</Button></li>))}</ul>}</Card>
    </div>
  );
}
