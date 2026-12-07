"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Copy, Plus, ShieldCheck, Trash2, UserPlus } from "lucide-react";
import { Avatar, Badge, Button, Card, Field, Modal, PageHeader, Ring, Skeleton } from "@/components/ui";
import { api } from "@/lib/api";
import { useApp } from "@/lib/store";
import { useFetch } from "@/lib/hooks";
import type { Member } from "@/lib/types";

const roleInfo = { owner: "Pays, manages the team and the plan.", manager: "Approves content and edits brand rules.", editor: "Creates content. Posts wait for approval." } as const;

export default function Team() {
  const { me, isOwner, refresh, toast, fail } = useApp(); const { data, loading, reload } = useFetch<Member[]>("/team");
  const [open, setOpen] = useState(false); const [f, setF] = useState({ name: "", email: "", role: "editor" }); const [busy, setBusy] = useState(false); const [temp, setTemp] = useState<string | null>(null);
  async function invite() { setBusy(true); try { const r = await api<{ tempPassword: string }>("/team", { method: "POST", body: f }); setTemp(r.tempPassword); reload(); refresh(); } catch (e) { fail(e); } finally { setBusy(false); } }
  async function remove(m: Member) { if (!confirm(`Remove ${m.name} from the team?`)) return; try { await api(`/team/${m.id}`, { method: "DELETE" }); toast(`${m.name} removed`); reload(); refresh(); } catch (e) { fail(e); } }
  const close = () => { setOpen(false); setTemp(null); setF({ name: "", email: "", role: "editor" }); };
  return (
    <div>
      <PageHeader title="Team" subtitle="Everyone who can sign in to this account." actions={isOwner ? <Button icon={<UserPlus size={16} />} onClick={() => setOpen(true)}>Invite member</Button> : undefined} />
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="grid gap-4 sm:grid-cols-2">
          {loading ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-36" />) : <AnimatePresence>{data?.map((m, i) => (
            <motion.div key={m.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} exit={{ opacity: 0, scale: 0.9 }}>
              <Card hover className="p-5"><div className="flex items-start gap-4"><Avatar name={m.name} size={52} /><div className="min-w-0 flex-1"><p className="truncate font-display font-bold">{m.name}{m.id === me?.user.id && <span className="ml-2 text-xs font-semibold text-ink-3">(you)</span>}</p><p className="truncate text-sm text-ink-2">{m.email}</p><Badge className="mt-2 capitalize">{m.role}</Badge></div>
                {isOwner && m.id !== me?.user.id && <button aria-label={`Remove ${m.name}`} onClick={() => remove(m)} className="rounded-lg p-2 text-ink-3 hover:bg-bad-50 hover:text-bad"><Trash2 size={17} /></button>}</div>
                <p className="mt-3 text-xs text-ink-3">{roleInfo[m.role as keyof typeof roleInfo]}</p></Card>
            </motion.div>))}</AnimatePresence>}
        </div>
        <div className="space-y-6">
          {me?.plan && me.usage && <Card className="p-6 text-center"><Ring value={me.usage.seats} max={me.plan.seats} size={120} label={`${me.usage.seats}/${me.plan.seats}`} sub="seats" /><p className="mt-3 text-sm text-ink-2">{me.plan.name} plan includes {me.plan.seats} seat{me.plan.seats > 1 ? "s" : ""}.</p></Card>}
          <Card className="p-6"><h2 className="flex items-center gap-2 font-display text-base font-bold"><ShieldCheck size={18} className="text-primary-600" />Roles</h2><ul className="mt-3 space-y-3 text-sm">{(Object.keys(roleInfo) as (keyof typeof roleInfo)[]).map((r) => <li key={r}><b className="capitalize">{r}</b><p className="text-ink-2">{roleInfo[r]}</p></li>)}</ul></Card>
        </div>
      </div>
      <Modal open={open} onClose={close} title={temp ? "Member added" : "Invite a team member"}>
        {temp ? (
          <div><p className="text-sm text-ink-2">Share this temporary password with {f.name}. They can change it in Settings after signing in.</p><div className="mt-4 flex items-center justify-between gap-2 rounded-2xl bg-primary-50 p-4"><code className="text-lg font-extrabold tracking-wider text-primary-700">{temp}</code><Button size="sm" variant="soft" icon={<Copy size={14} />} onClick={() => { navigator.clipboard?.writeText(temp); toast("Copied"); }}>Copy</Button></div><div className="mt-5 flex justify-end"><Button onClick={close}>Done</Button></div></div>
        ) : (
          <div className="space-y-4">
            <Field label="Name"><input className="input" autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="Email"><input className="input" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
            <Field label="Role"><select className="input" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}><option value="editor">Editor: creates content</option><option value="manager">Manager: approves content</option></select></Field>
            <div className="flex justify-end gap-2 pt-2"><Button variant="ghost" onClick={close}>Cancel</Button><Button loading={busy} icon={<Plus size={16} />} onClick={invite}>Add member</Button></div>
          </div>)}
      </Modal>
    </div>
  );
}
