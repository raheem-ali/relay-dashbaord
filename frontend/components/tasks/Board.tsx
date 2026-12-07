"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, closestCorners, useSensor, useSensors, type DragEndEvent, type DragOverEvent, type DragStartEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, horizontalListSortingStrategy, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { motion } from "framer-motion";
import { AlertCircle, BellRing, CheckCircle2, CheckSquare, Clock, Flag, GripVertical, MoreHorizontal, Plus, X } from "lucide-react";
import { Avatar, Button } from "../ui";
import { api } from "@/lib/api";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { BoardMember, Task, TaskList } from "@/lib/types";

const labelColors = ["bg-[#e9e2ff] text-[#4a31b3]", "bg-[#ffe3d6] text-[#a8431f]", "bg-[#d8f6e9] text-[#12744e]", "bg-[#fff1c4] text-[#8a5a00]", "bg-[#dff1ff] text-[#1c5f9c]", "bg-[#ffdfe8] text-[#a3234f]"];
const labelColor = (l: string) => labelColors[[...l].reduce((a, c) => a + c.charCodeAt(0), 0) % labelColors.length];
const prio = { low: "", normal: "", high: "text-warn", urgent: "text-bad" } as const;

export function dueInfo(t: Task) {
  if (t.completedAt) return { label: "Done", tone: "bg-ok-50 text-ok", I: CheckCircle2 };
  if (!t.dueAt) return null;
  const d = new Date(t.dueAt); const diff = t.dueAt - Date.now();
  const label = d.toLocaleDateString("en", { month: "short", day: "numeric" }) + (diff < 86400000 * 2 ? ", " + d.toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" }) : "");
  return diff < 0 ? { label, tone: "bg-bad-50 text-bad", I: AlertCircle } : diff < 86400000 ? { label, tone: "bg-warn-50 text-warn", I: Clock } : { label, tone: "bg-primary-50 text-ink-2", I: Clock };
}

function CardBody({ t, ghost }: { t: Task; ghost?: boolean }) {
  const due = dueInfo(t); const done = t.checklist.filter((c) => c.done).length;
  return (
    <div className={cn("group rounded-xl border border-line bg-white p-3 shadow-sm transition-shadow hover:shadow-md", ghost && "rotate-2 shadow-2xl ring-2 ring-primary")}>
      {t.labels.length > 0 && <div className="mb-2 flex flex-wrap gap-1">{t.labels.map((l) => <span key={l} className={cn("rounded-md px-2 py-0.5 text-[10.5px] font-extrabold", labelColor(l))}>{l}</span>)}</div>}
      <p className="text-[14px] font-semibold leading-snug">{t.title}</p>
      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] font-bold">
        {due && <span className={cn("flex items-center gap-1 rounded-md px-1.5 py-0.5", due.tone)}><due.I size={12} />{due.label}</span>}
        {t.priority !== "low" && t.priority !== "normal" && <span className={cn("flex items-center gap-1 capitalize", prio[t.priority])}><Flag size={12} />{t.priority}</span>}
        {t.checklist.length > 0 && <span className={cn("flex items-center gap-1", done === t.checklist.length ? "text-ok" : "text-ink-3")}><CheckSquare size={12} />{done}/{t.checklist.length}</span>}
        {t.remindCount > 0 && <span className="flex items-center gap-1 text-primary-600" title="WhatsApp reminders sent"><BellRing size={12} />{t.remindCount}</span>}
        {t.assignee && <span className="ml-auto" title={t.assignee}><Avatar name={t.assignee} size={24} /></span>}
      </div>
    </div>
  );
}

function Card({ t, onOpen, disabled }: { t: Task; onOpen: (t: Task) => void; disabled: boolean }) {
  const s = useSortable({ id: `t${t.id}`, data: { type: "task" }, disabled });
  return (
    <div ref={s.setNodeRef} style={{ transform: CSS.Transform.toString(s.transform), transition: s.transition }} className={cn("touch-none", s.isDragging && "opacity-30")} {...s.attributes} {...s.listeners} onClick={() => onOpen(t)} role="button" aria-label={`Task: ${t.title}`} data-task={t.id}>
      <CardBody t={t} />
    </div>
  );
}

function Column({ list, onOpen, disabled, canManage, onChanged, members }: { list: TaskList; onOpen: (t: Task) => void; disabled: boolean; canManage: boolean; onChanged: () => void; members: BoardMember[] }) {
  const { fail, toast, ws } = useApp(); const s = useSortable({ id: `l${list.id}`, data: { type: "list" }, disabled: disabled || !canManage });
  const [adding, setAdding] = useState(false); const [title, setTitle] = useState(""); const [editing, setEditing] = useState(false); const [name, setName] = useState(list.name); const [menu, setMenu] = useState(false); const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => setName(list.name), [list.name]); useEffect(() => { if (adding) box.current?.focus(); }, [adding]);
  async function add() { const v = title.trim(); if (!v || !ws) return; try { await api(`/ws/${ws.id}/tasks`, { method: "POST", body: { title: v, listId: list.id } }); setTitle(""); onChanged(); } catch (e) { fail(e); } }
  async function rename() { setEditing(false); if (name.trim() && name !== list.name) { try { await api(`/lists/${list.id}`, { method: "PATCH", body: { name } }); onChanged(); } catch (e) { fail(e); } } else setName(list.name); }
  async function toggleDone() { setMenu(false); try { await api(`/lists/${list.id}`, { method: "PATCH", body: { isDone: !list.isDone } }); toast(list.isDone ? "Column no longer counts as done" : "Cards moved here now count as done"); onChanged(); } catch (e) { fail(e); } }
  async function remove() { setMenu(false); if (!confirm(`Delete the list "${list.name}"?`)) return; try { await api(`/lists/${list.id}`, { method: "DELETE" }); onChanged(); } catch (e) { fail(e); } }
  void members;
  return (
    <div ref={s.setNodeRef} style={{ transform: CSS.Transform.toString(s.transform), transition: s.transition }} className={cn("flex max-h-[calc(100dvh-15rem)] w-[300px] shrink-0 flex-col rounded-2xl bg-[#efebfb] p-2.5", s.isDragging && "opacity-40")} data-list={list.id}>
      <div className="flex items-center gap-1 px-1.5 pb-2 pt-1">
        {canManage && <button className="cursor-grab touch-none text-ink-3 hover:text-ink" aria-label="Drag list" {...s.attributes} {...s.listeners}><GripVertical size={16} /></button>}
        {editing ? <input autoFocus className="input !py-1 !text-sm !font-bold" value={name} onChange={(e) => setName(e.target.value)} onBlur={rename} onKeyDown={(e) => e.key === "Enter" && rename()} aria-label="List name" /> : <h3 className="flex-1 cursor-text truncate font-display text-[15px] font-bold" onClick={() => canManage && setEditing(true)}>{list.name}</h3>}
        {list.isDone && <CheckCircle2 size={16} className="text-ok" aria-label="Done column" />}
        <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-ink-2">{list.tasks.length}</span>
        {canManage && <div className="relative"><button aria-label="List menu" onClick={() => setMenu(!menu)} className="rounded-lg p-1 text-ink-3 hover:bg-white"><MoreHorizontal size={17} /></button>
          {menu && <div className="absolute right-0 top-8 z-20 w-56 rounded-xl bg-white p-1.5 shadow-2xl ring-1 ring-line"><button onClick={toggleDone} className="block w-full rounded-lg px-3 py-2 text-left text-sm font-semibold hover:bg-primary-50">{list.isDone ? "Stop counting as done" : "Count cards here as done"}</button><button onClick={remove} className="block w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-bad hover:bg-bad-50">Delete list</button></div>}</div>}
      </div>
      <div className="no-scrollbar flex-1 space-y-2 overflow-y-auto px-0.5 pb-1">
        <SortableContext items={list.tasks.map((t) => `t${t.id}`)} strategy={verticalListSortingStrategy}>
          {list.tasks.map((t) => <Card key={t.id} t={t} onOpen={onOpen} disabled={disabled} />)}
        </SortableContext>
        {list.tasks.length === 0 && !adding && <p className="rounded-xl border border-dashed border-primary-200 py-6 text-center text-xs font-semibold text-ink-3">Drop cards here</p>}
      </div>
      {adding ? (
        <div className="mt-2"><textarea ref={box} className="input min-h-16 resize-none !text-sm" placeholder="Title for this card…" value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); add(); } if (e.key === "Escape") { setAdding(false); setTitle(""); } }} aria-label="New card title" />
          <div className="mt-2 flex items-center gap-2"><Button size="sm" onClick={add}>Add card</Button><button aria-label="Cancel" onClick={() => { setAdding(false); setTitle(""); }} className="rounded-lg p-1.5 text-ink-3 hover:bg-white"><X size={18} /></button></div></div>
      ) : <button onClick={() => setAdding(true)} className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-ink-2 hover:bg-white/70"><Plus size={16} />Add a card</button>}
    </div>
  );
}

/** The Trello-style board. Cards and lists can be dragged. */
export default function Board({ initial, members, onOpen, onChanged, filtered }: { initial: TaskList[]; members: BoardMember[]; onOpen: (t: Task) => void; onChanged: () => void; filtered: boolean }) {
  const { ws, canManage, fail } = useApp(); const [lists, setLists] = useState(initial); const [active, setActive] = useState<{ type: "task" | "list"; id: string } | null>(null);
  const [adding, setAdding] = useState(false); const [name, setName] = useState("");
  useEffect(() => setLists(initial), [initial]);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const listOf = (id: string) => lists.find((l) => `l${l.id}` === id) ?? lists.find((l) => l.tasks.some((t) => `t${t.id}` === id));
  const activeTask = useMemo(() => (active?.type === "task" ? lists.flatMap((l) => l.tasks).find((t) => `t${t.id}` === active.id) : null), [active, lists]);
  const activeList = active?.type === "list" ? lists.find((l) => `l${l.id}` === active.id) : null;

  function start(e: DragStartEvent) { setActive({ type: e.active.data.current?.type, id: String(e.active.id) }); }
  function over(e: DragOverEvent) {
    const { active: a, over: o } = e; if (!o || a.data.current?.type !== "task") return;
    const from = listOf(String(a.id)), to = listOf(String(o.id)); if (!from || !to || from.id === to.id) return;
    setLists((ls) => {
      const task = from.tasks.find((t) => `t${t.id}` === a.id)!; const overIsTask = String(o.id).startsWith("t");
      const idx = overIsTask ? to.tasks.findIndex((t) => `t${t.id}` === o.id) : to.tasks.length;
      return ls.map((l) => l.id === from.id ? { ...l, tasks: l.tasks.filter((t) => t.id !== task.id) } : l.id === to.id ? { ...l, tasks: [...l.tasks.slice(0, idx), { ...task, listId: to.id, completedAt: l.isDone ? Date.now() : null }, ...l.tasks.slice(idx)] } : l);
    });
  }
  async function end(e: DragEndEvent) {
    const { active: a, over: o } = e; setActive(null); if (!o) return;
    if (a.data.current?.type === "list") {
      const oi = lists.findIndex((l) => `l${l.id}` === a.id), ni = lists.findIndex((l) => `l${l.id}` === o.id); if (oi === ni || ni < 0) return;
      const next = arrayMove(lists, oi, ni); setLists(next);
      try { await api(`/ws/${ws!.id}/lists/reorder`, { method: "POST", body: { ids: next.map((l) => l.id) } }); } catch (x) { fail(x); onChanged(); }
      return;
    }
    const list = listOf(String(a.id)); if (!list) return;
    let tasks = list.tasks; const oldI = tasks.findIndex((t) => `t${t.id}` === a.id);
    if (String(o.id).startsWith("t")) { const newI = tasks.findIndex((t) => `t${t.id}` === o.id); if (newI >= 0 && newI !== oldI) { tasks = arrayMove(tasks, oldI, newI); setLists((ls) => ls.map((l) => (l.id === list.id ? { ...l, tasks } : l))); } }
    const pos = tasks.findIndex((t) => `t${t.id}` === a.id);
    try { await api(`/tasks/${String(a.id).slice(1)}/move`, { method: "POST", body: { listId: list.id, position: pos } }); onChanged(); } catch (x) { fail(x); onChanged(); }
  }
  async function addList() { const v = name.trim(); if (!v || !ws) return; try { await api(`/ws/${ws.id}/lists`, { method: "POST", body: { name: v } }); setName(""); setAdding(false); onChanged(); } catch (x) { fail(x); } }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={start} onDragOver={over} onDragEnd={end} onDragCancel={() => { setActive(null); setLists(initial); }}>
      <div className="no-scrollbar -mx-4 flex items-start gap-4 overflow-x-auto px-4 pb-6 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8" data-board>
        <SortableContext items={lists.map((l) => `l${l.id}`)} strategy={horizontalListSortingStrategy}>
          {lists.map((l, i) => <motion.div key={l.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}><Column list={l} onOpen={onOpen} disabled={filtered} canManage={canManage} onChanged={onChanged} members={members} /></motion.div>)}
        </SortableContext>
        {canManage && (adding ? (
          <div className="w-[300px] shrink-0 rounded-2xl bg-[#efebfb] p-3"><input autoFocus className="input" placeholder="List name" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") addList(); if (e.key === "Escape") setAdding(false); }} aria-label="New list name" /><div className="mt-2 flex items-center gap-2"><Button size="sm" onClick={addList}>Add list</Button><button aria-label="Cancel" onClick={() => setAdding(false)} className="rounded-lg p-1.5 text-ink-3 hover:bg-white"><X size={18} /></button></div></div>
        ) : <button onClick={() => setAdding(true)} className="flex w-[300px] shrink-0 items-center gap-2 rounded-2xl border-2 border-dashed border-primary-200 px-4 py-3.5 font-bold text-primary-600 hover:bg-primary-50"><Plus size={18} />Add another list</button>)}
      </div>
      <DragOverlay dropAnimation={{ duration: 200 }}>{activeTask ? <div className="w-[280px]"><CardBody t={activeTask} ghost /></div> : activeList ? <div className="w-[300px] rounded-2xl bg-[#efebfb] p-3 font-display font-bold shadow-2xl">{activeList.name}</div> : null}</DragOverlay>
    </DndContext>
  );
}
