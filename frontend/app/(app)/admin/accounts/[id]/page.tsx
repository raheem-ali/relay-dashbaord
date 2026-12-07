"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Ban, CheckCircle2, Eye, Power } from "lucide-react";
import { Avatar, Badge, Button, Card, Field, Modal, Net, PageHeader, Skeleton, Toggle } from "@/components/ui";
import { api } from "@/lib/api";
import { useApp } from "@/lib/store";
import { useFetch } from "@/lib/hooks";
import { cn, fmtWhen, timeAgo } from "@/lib/utils";
import type { Audit, Plan, Role } from "@/lib/types";

interface Detail {
  id: number; name: string; type: string; plan: string; status: "active" | "suspended"; reason: string | null; plans: Plan[];
  users: { id: number; name: string; email: string; role: Role; phone: string | null; active: boolean; lastLogin: number | null }[];
  workspaces: { id: number; name: string; active: boolean; posts: number; tasksOpen: number; whatsappGroupId: string | null; connectionList: { id: number; network: string; status: string; handle: string; followers: number }[] }[];
  activity: Audit[];
}

export default function AccountDetail() {
  const { id } = useParams<{ id: string }>(); const router = useRouter(); const { impersonate, toast, fail } = useApp();
  const { data: d, loading, reload } = useFetch<Detail>(`/admin/accounts/${id}`); const [sus, setSus] = useState(false); const [reason, setReason] = useState(""); const [busy, setBusy] = useState("");
  const call = async (key: string, path: string, body: unknown, msg: string) => { setBusy(key); try { await api(path, { method: "POST", body }); toast(msg); reload(); } catch (e) { fail(e); } finally { setBusy(""); } };
  async function openAs(userId: number) { setBusy(`as${userId}`); try { await impersonate(userId); router.push("/dashboard"); } catch (e) { fail(e); setBusy(""); } }
  if (loading || !d) return <Skeleton className="h-96" />;
  const suspended = d.status === "suspended";
  return (
    <div>
      <Link href="/admin/accounts" className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-primary-600 hover:underline"><ArrowLeft size={16} />All accounts</Link>
      <PageHeader title={d.name} subtitle={`${d.type === "solo" ? "Solo brand" : "Agency"} account #${d.id}`} actions={<>
        <select className="input !w-auto" value={d.plan} onChange={(e) => call("plan", `/admin/accounts/${d.id}/plan`, { plan: e.target.value }, "Plan changed")} aria-label="Plan">{d.plans.map((p) => <option key={p.key} value={p.key}>{p.name} · {p.ws} clients, {p.seats} seats</option>)}</select>
        {suspended ? <Button variant="ok" loading={busy === "st"} icon={<CheckCircle2 size={16} />} onClick={() => call("st", `/admin/accounts/${d.id}/status`, { status: "active" }, "Account re-activated")}>Re-activate</Button> : <Button variant="danger" icon={<Ban size={16} />} onClick={() => setSus(true)}>Suspend account</Button>}</>} />
      {suspended && <p className="mb-6 flex items-center gap-3 rounded-2xl bg-bad-50 p-4 text-sm font-bold text-bad"><Ban size={18} />This account is suspended{d.reason ? `: ${d.reason}` : ""}. Nobody in it can sign in or use the API.</p>}
      <div className="grid gap-6 xl:grid-cols-[1fr_1.3fr]">
        <Card className="p-6"><h2 className="font-display text-lg font-bold">People</h2>
          <ul className="mt-4 space-y-3">{d.users.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line p-3.5"><Avatar name={u.name} size={40} /><div className="min-w-0 flex-1 basis-40"><p className="truncate font-bold">{u.name}</p><p className="truncate text-xs text-ink-3">{u.email}{u.phone ? ` · +${u.phone}` : ""}</p><p className="text-xs text-ink-3">{u.lastLogin ? `Signed in ${timeAgo(u.lastLogin)}` : "Never signed in"}</p></div><Badge className="capitalize">{u.role}</Badge>
              <Toggle on={u.active} label={`Login for ${u.name}`} onChange={(v) => call(`u${u.id}`, `/admin/users/${u.id}/active`, { active: v }, v ? "Login switched on" : "Login switched off")} />
              <Button size="sm" variant="soft" icon={<Eye size={14} />} loading={busy === `as${u.id}`} disabled={!u.active || suspended} onClick={() => openAs(u.id)} aria-label={`Open the account as ${u.name}`}>Open as</Button></li>))}</ul></Card>
        <div className="space-y-6">
          {d.workspaces.map((w) => (
            <Card key={w.id} className={cn("p-6", !w.active && "opacity-80")}>
              <div className="flex items-center gap-3"><Avatar name={w.name} size={42} /><div className="min-w-0 flex-1"><h3 className="font-display text-lg font-bold">{w.name}</h3><p className="text-xs text-ink-3">{w.posts} posts · {w.tasksOpen} open tasks{w.whatsappGroupId ? " · WhatsApp group linked" : ""}</p></div><span className="flex items-center gap-2 text-xs font-bold"><Power size={14} className={w.active ? "text-ok" : "text-bad"} />{w.active ? "On" : "Off"}<Toggle on={w.active} label={`Client ${w.name}`} onChange={(v) => call(`w${w.id}`, `/admin/workspaces/${w.id}/active`, { active: v }, v ? "Client switched on" : "Client switched off")} /></span></div>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">{w.connectionList.length === 0 && <li className="text-sm text-ink-3">No social accounts connected.</li>}{w.connectionList.map((c) => (
                <li key={c.id} className="flex items-center gap-2.5 rounded-xl bg-primary-50/70 p-2.5"><Net n={c.network} size={28} /><span className="min-w-0 flex-1 text-xs"><b className="block truncate text-sm">{c.network}</b><span className="text-ink-3">{c.handle}</span></span><Toggle on={c.status === "connected"} label={`${c.network} for ${w.name}`} onChange={(v) => call(`c${c.id}`, `/admin/connections/${c.id}/status`, { status: v ? "connected" : "disabled" }, v ? `${c.network} switched on` : `${c.network} switched off`)} /></li>))}</ul>
            </Card>))}
          <Card className="p-6"><h2 className="font-display text-lg font-bold">Recent activity</h2><ul className="mt-3 space-y-2.5 text-sm">{d.activity.map((a) => <li key={a.id} className="flex justify-between gap-4"><span><b>{a.user}</b> <span className="text-ink-2">{a.action.charAt(0).toLowerCase() + a.action.slice(1)}</span></span><span className="shrink-0 text-xs text-ink-3">{fmtWhen(a.at)}</span></li>)}</ul></Card>
        </div>
      </div>
      <Modal open={sus} onClose={() => setSus(false)} title={`Suspend ${d.name}?`}><p className="text-sm text-ink-2">Everyone in this account is signed out of the API straight away, scheduled posts stop and WhatsApp reminders pause. You can re-activate it any time.</p><div className="mt-4"><Field label="Reason (shown to them)"><input className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Unpaid invoice" /></Field></div><div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={() => setSus(false)}>Cancel</Button><Button variant="danger" loading={busy === "st"} onClick={async () => { await call("st", `/admin/accounts/${d.id}/status`, { status: "suspended", reason }, "Account suspended"); setSus(false); setReason(""); }}>Suspend</Button></div></Modal>
    </div>
  );
}
