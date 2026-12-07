"use client";
import { useEffect, useState } from "react";
import { MessageCircle, Plus, Trash2, X } from "lucide-react";
import { Avatar, Button, Field, Modal, TagInput } from "../ui";
import { api } from "@/lib/api";
import { useApp } from "@/lib/store";
import { toLocalInput } from "@/lib/utils";
import type { BoardMember, Task } from "@/lib/types";

export default function TaskModal({ task, listName, members, onClose, onSaved }: { task: Task | null; listName: string; members: BoardMember[]; onClose: () => void; onSaved: () => void }) {
  const { toast, fail } = useApp();
  const [t, setT] = useState<Task | null>(task); const [busy, setBusy] = useState(""); const [item, setItem] = useState("");
  useEffect(() => { setT(task); setItem(""); }, [task]);
  if (!t) return <Modal open={false} onClose={onClose} title="Task"><span /></Modal>;
  const set = (p: Partial<Task>) => setT({ ...t, ...p });
  const assignee = members.find((m) => m.id === t.assigneeId);
  async function save() {
    if (!t) return; setBusy("save");
    try { await api(`/tasks/${t.id}`, { method: "PATCH", body: { title: t.title, description: t.description, assigneeId: t.assigneeId, dueAt: t.dueAt, priority: t.priority, labels: t.labels, checklist: t.checklist } }); toast("Task saved"); onSaved(); onClose(); } catch (e) { fail(e); } finally { setBusy(""); }
  }
  async function del() { if (!t || !confirm(`Delete "${t.title}"?`)) return; setBusy("del"); try { await api(`/tasks/${t.id}`, { method: "DELETE" }); toast("Task deleted"); onSaved(); onClose(); } catch (e) { fail(e); } finally { setBusy(""); } }
  const done = t.checklist.filter((c) => c.done).length;
  return (
    <Modal open={!!task} onClose={onClose} title={`Task in ${listName}`} wide>
      <div className="grid gap-6 md:grid-cols-[1fr_250px]">
        <div className="space-y-5">
          <Field label="Title"><input className="input !text-base !font-bold" value={t.title} onChange={(e) => set({ title: e.target.value })} /></Field>
          <Field label="Description"><textarea className="input min-h-28 resize-y" value={t.description} onChange={(e) => set({ description: e.target.value })} placeholder="Details, links, what done looks like" /></Field>
          <div>
            <div className="mb-2 flex items-center justify-between"><p className="text-[13px] font-bold">Checklist</p>{t.checklist.length > 0 && <span className="text-xs font-bold text-ink-3">{done}/{t.checklist.length}</span>}</div>
            {t.checklist.length > 0 && <div className="mb-3 h-2 overflow-hidden rounded-full bg-primary-50"><div className="h-full rounded-full bg-gradient-to-r from-primary to-lilac transition-all" style={{ width: `${(done / t.checklist.length) * 100}%` }} /></div>}
            <ul className="space-y-1.5">{t.checklist.map((c, i) => <li key={i} className="flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-primary-50"><input type="checkbox" className="h-4 w-4 accent-[#7c5cfa]" checked={c.done} onChange={() => set({ checklist: t.checklist.map((x, j) => (j === i ? { ...x, done: !x.done } : x)) })} aria-label={c.text} /><span className={c.done ? "flex-1 text-ink-3 line-through" : "flex-1"}>{c.text}</span><button aria-label="Remove item" onClick={() => set({ checklist: t.checklist.filter((_, j) => j !== i) })} className="text-ink-3 hover:text-bad"><X size={15} /></button></li>)}</ul>
            <div className="mt-2 flex gap-2"><input className="input" value={item} onChange={(e) => setItem(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && item.trim()) { e.preventDefault(); set({ checklist: [...t.checklist, { text: item.trim(), done: false }] }); setItem(""); } }} placeholder="Add an item" aria-label="New checklist item" /><Button variant="soft" icon={<Plus size={16} />} onClick={() => { if (item.trim()) { set({ checklist: [...t.checklist, { text: item.trim(), done: false }] }); setItem(""); } }}>Add</Button></div>
          </div>
        </div>
        <div className="space-y-4">
          <Field label="Assigned to"><select className="input" value={t.assigneeId ?? ""} onChange={(e) => { const m = members.find((x) => x.id === Number(e.target.value)); set({ assigneeId: m?.id ?? null, assignee: m?.name ?? null }); }}><option value="">Nobody</option>{members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></Field>
          <Field label="Deadline"><input type="datetime-local" className="input" value={t.dueAt ? toLocalInput(t.dueAt) : ""} onChange={(e) => set({ dueAt: e.target.value ? new Date(e.target.value).getTime() : null })} /></Field>
          <Field label="Priority"><select className="input" value={t.priority} onChange={(e) => set({ priority: e.target.value as Task["priority"] })}><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option></select></Field>
          <Field label="Labels"><TagInput value={t.labels} onChange={(labels) => set({ labels })} placeholder="Add a label" /></Field>
          <div className="rounded-2xl bg-primary-50 p-3.5 text-xs text-ink-2">
            <p className="flex items-center gap-2 font-bold text-primary-700"><MessageCircle size={15} />WhatsApp assistant</p>
            {assignee ? <p className="mt-1.5 flex items-center gap-2"><Avatar name={assignee.name} size={20} />{assignee.hasPhone ? `${assignee.name.split(" ")[0]} gets a message when assigned and reminders before the deadline.` : `${assignee.name.split(" ")[0]} has no WhatsApp number yet, so no messages can be sent.`}</p> : <p className="mt-1.5">Assign someone and set a deadline to start reminders.</p>}
            {t.remindCount > 0 && <p className="mt-1.5 font-bold">{t.remindCount} reminder{t.remindCount > 1 ? "s" : ""} sent so far.</p>}
          </div>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4"><Button variant="ghost" className="!text-bad" loading={busy === "del"} icon={<Trash2 size={16} />} onClick={del}>Delete</Button><div className="flex gap-2"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={busy === "save"} onClick={save} disabled={!t.title.trim()}>Save changes</Button></div></div>
    </Modal>
  );
}
