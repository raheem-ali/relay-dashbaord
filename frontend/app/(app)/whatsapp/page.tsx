"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BellRing, Check, CheckCheck, Phone, Save, Send, Users as UsersIcon, XCircle } from "lucide-react";
import { Avatar, Badge, Button, Card, Field, PageHeader, Skeleton, Toggle } from "@/components/ui";
import { api } from "@/lib/api";
import { useApp } from "@/lib/store";
import { useFetch } from "@/lib/hooks";
import { cn, fmtTime } from "@/lib/utils";
import type { WaMessage, WaOverview } from "@/lib/types";

const quick = ["after 1 day", "tomorrow", "next week", "extend by 2 days", "it's done", "delete the task", "what's pending?"];
const driverInfo = { dummy: "Simulated. Messages are stored here and nothing is sent to WhatsApp. Use the simulator below.", cloud: "Meta WhatsApp Cloud API. Official, direct messages, replies inside 24 hours are free.", waha: "WAHA gateway. Free and supports groups, but unofficial: use a dedicated number." } as const;

export default function WhatsApp() {
  const { ws, me, canManage, toast, fail, refresh } = useApp(); const { data, loading, reload } = useFetch<WaOverview>(ws ? `/ws/${ws.id}/whatsapp` : null);
  const [group, setGroup] = useState(""); const [ai, setAi] = useState(true); const [saving, setSaving] = useState(false);
  const [who, setWho] = useState<number | null>(null); const [inGroup, setInGroup] = useState(false); const [text, setText] = useState(""); const [sending, setSending] = useState(false); const [chasing, setChasing] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { if (data) { setGroup(data.groupId ?? ""); setAi(data.aiAssistant); setWho((w) => w ?? data.members.find((m) => m.phone)?.id ?? null); } }, [data]);
  useEffect(() => { end.current?.scrollTo({ top: end.current.scrollHeight, behavior: "smooth" }); }, [data?.messages.length]);

  async function save() { if (!ws) return; setSaving(true); try { await api(`/ws/${ws.id}/whatsapp`, { method: "PUT", body: { whatsappGroupId: group, aiAssistant: ai } }); toast("WhatsApp settings saved"); reload(); refresh(); } catch (e) { fail(e); } finally { setSaving(false); } }
  async function send(t = text) { if (!ws || !who || !t.trim()) return; setSending(true); try { await api(`/ws/${ws.id}/whatsapp/simulate`, { method: "POST", body: { memberId: who, text: t, group: inGroup } }); setText(""); reload(); } catch (e) { fail(e); } finally { setSending(false); } }
  async function remind() { if (!ws) return; setChasing(true); try { const r = await api<{ chased: number }>(`/ws/${ws.id}/whatsapp/remind-now`, { method: "POST" }); toast(r.chased ? `Reminded about ${r.chased} task${r.chased > 1 ? "s" : ""}` : "No open tasks are due soon", "info"); reload(); } catch (e) { fail(e); } finally { setChasing(false); } }

  const msgs = data?.messages ?? []; const nameOf = (m: WaMessage) => (m.direction === "out" ? "Relay AI" : m.sender ?? "Unknown");
  return (
    <div>
      <PageHeader title="WhatsApp AI assistant" subtitle={`Follows up on ${ws?.name}'s tasks, answers replies and updates the board for you.`} actions={canManage ? <Button variant="outline" loading={chasing} icon={<BellRing size={16} />} onClick={remind}>Send reminders now</Button> : undefined} />
      <div className="grid items-start gap-6 xl:grid-cols-[1.3fr_1fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center gap-3 bg-gradient-to-r from-[#0b6b5a] to-[#128c7e] px-5 py-3.5 text-white"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20"><Phone size={18} /></span><div><p className="font-display font-bold">{ws?.name} · task assistant</p><p className="text-xs text-white/75">{data?.groupId ? "Group linked" : "No group linked yet"} · {data?.driver ?? "…"}</p></div></div>
          <div ref={end} className="h-[480px] space-y-2.5 overflow-y-auto bg-[#efeae2] p-4" style={{ backgroundImage: "radial-gradient(rgba(0,0,0,.03) 1px, transparent 1px)", backgroundSize: "18px 18px" }}>
            {loading && !data ? <Skeleton className="h-20" /> : msgs.length === 0 ? <p className="mx-auto mt-24 max-w-xs rounded-xl bg-white/80 p-4 text-center text-sm text-ink-2">No messages yet. Assign a task with a deadline, or write one below as a team member.</p> : (
              <AnimatePresence initial={false}>
                {msgs.map((m) => (
                  <motion.div key={m.id} initial={{ opacity: 0, y: 12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} className={cn("flex", m.direction === "out" ? "justify-end" : "justify-start")}>
                    <div className={cn("max-w-[82%] rounded-2xl px-3.5 py-2 text-[14px] shadow-sm", m.direction === "out" ? "rounded-tr-sm bg-[#d9fdd3]" : "rounded-tl-sm bg-white")}>
                      <p className="mb-0.5 flex items-center gap-2 text-[11px] font-extrabold text-[#128c7e]">{nameOf(m)}{m.chat.endsWith("@g.us") && <span className="rounded bg-black/5 px-1.5 text-[10px] text-ink-3">group</span>}{m.intent && m.direction === "out" && <span className="rounded bg-black/5 px-1.5 text-[10px] font-bold capitalize text-ink-3">{m.intent}</span>}</p>
                      <p className="whitespace-pre-wrap break-words">{m.body}</p>
                      <p className="mt-1 flex items-center justify-end gap-1.5 text-[10.5px] text-ink-3">{fmtTime(m.at)}{m.status === "failed" ? <XCircle size={13} className="text-bad" /> : m.direction === "out" ? <CheckCheck size={14} className={m.status === "sent" ? "text-[#34b7f1]" : ""} /> : <Check size={13} />}{m.status === "simulated" && <span>simulated</span>}{m.status === "failed" && <span className="text-bad">not sent</span>}</p>
                    </div>
                  </motion.div>))}
              </AnimatePresence>)}
          </div>
          {data?.simulate && (
            <div className="border-t border-line bg-white p-4">
              <div className="mb-3 flex flex-wrap items-center gap-3"><p className="text-sm font-bold">Try it as</p><select className="input !w-auto !py-1.5" value={who ?? ""} onChange={(e) => setWho(Number(e.target.value))} aria-label="Team member">{data.members.map((m) => <option key={m.id} value={m.id} disabled={!m.phone}>{m.name}{m.phone ? "" : " (no number)"}</option>)}</select><label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="accent-[#7c5cfa]" checked={inGroup} onChange={(e) => setInGroup(e.target.checked)} />in the client group</label></div>
              <div className="no-scrollbar mb-3 flex gap-2 overflow-x-auto">{quick.map((q) => <button key={q} onClick={() => send(q)} disabled={sending} className="shrink-0 rounded-full bg-primary-50 px-3 py-1.5 text-xs font-bold text-primary-700 hover:bg-primary-100 disabled:opacity-50">{q}</button>)}</div>
              <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex gap-2"><input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a WhatsApp reply, like “I will do it after 1 day”" aria-label="Message" /><Button type="submit" loading={sending} disabled={!text.trim() || !who} icon={<Send size={16} />}>Send</Button></form>
            </div>)}
        </Card>

        <div className="space-y-6">
          <Card className="p-5"><h2 className="font-display text-base font-bold">Connection</h2><div className="mt-3 flex items-center gap-2"><Badge className="capitalize">{data?.driver ?? "…"}</Badge></div><p className="mt-2 text-sm text-ink-2">{data ? driverInfo[data.driver] : ""}</p><p className="mt-2 text-xs text-ink-3">Change it with WHATSAPP_DRIVER and the keys in the API .env file.</p></Card>
          <Card className="p-5"><h2 className="font-display text-base font-bold">This client&apos;s group</h2>
            <div className="mt-3 space-y-4"><Field label="WhatsApp group id" hint="Add the Relay number to the client's group, then paste its id here (it ends in @g.us)."><input className="input" disabled={!canManage} value={group} onChange={(e) => setGroup(e.target.value)} placeholder="120363000000000001@g.us" /></Field>
              <div className="flex items-center justify-between gap-4 rounded-2xl bg-primary-50 p-3.5"><div><p className="text-sm font-bold">AI follows up on tasks</p><p className="text-xs text-ink-2">Reminders, replies and board updates.</p></div><Toggle on={ai} disabled={!canManage} onChange={setAi} label="AI follows up on tasks" /></div>
              {canManage && <Button loading={saving} icon={<Save size={16} />} onClick={save}>Save</Button>}</div>
          </Card>
          <Card className="p-5"><h2 className="flex items-center gap-2 font-display text-base font-bold"><UsersIcon size={17} className="text-primary-600" />Team numbers</h2>
            <ul className="mt-3 space-y-2.5">{data?.members.map((m) => <li key={m.id} className="flex items-center gap-3 text-sm"><Avatar name={m.name} size={32} /><span className="min-w-0 flex-1"><b className="block truncate">{m.name}</b><span className="text-xs text-ink-3 capitalize">{m.role}</span></span>{m.phone ? <span className="rounded-full bg-ok-50 px-2.5 py-1 text-xs font-bold text-ok">+{m.phone}</span> : <span className="rounded-full bg-warn-50 px-2.5 py-1 text-xs font-bold text-warn">no number</span>}</li>)}</ul>
            {me && !me.user.phone && <Link href="/settings" className="mt-4 block rounded-xl bg-primary-50 p-3 text-sm font-bold text-primary-700 hover:bg-primary-100">Add your own WhatsApp number in Settings →</Link>}</Card>
        </div>
      </div>
    </div>
  );
}
