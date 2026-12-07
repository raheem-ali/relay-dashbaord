"use client";
import Link from "next/link";
import { useState } from "react";
import { MessageCircle, Search } from "lucide-react";
import { Avatar, Card, PageHeader, Skeleton } from "@/components/ui";
import Board from "@/components/tasks/Board";
import TaskModal from "@/components/tasks/TaskModal";
import { useApp } from "@/lib/store";
import { useFetch } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import type { BoardMember, Task, TaskList } from "@/lib/types";

export default function Tasks() {
  const { ws, me } = useApp(); const { data, loading, reload } = useFetch<{ lists: TaskList[]; members: BoardMember[] }>(ws ? `/ws/${ws.id}/board` : null);
  const [open, setOpen] = useState<Task | null>(null); const [who, setWho] = useState<number | "all">("all"); const [q, setQ] = useState("");
  const filtered = who !== "all" || q.trim() !== "";
  const lists = (data?.lists ?? []).map((l) => ({ ...l, tasks: l.tasks.filter((t) => (who === "all" || t.assigneeId === who) && (!q.trim() || t.title.toLowerCase().includes(q.toLowerCase()))) }));
  const all = data?.lists.flatMap((l) => l.tasks) ?? []; const pending = all.filter((t) => !t.completedAt); const overdue = pending.filter((t) => t.dueAt && t.dueAt < Date.now()).length;
  const listName = data?.lists.find((l) => l.id === open?.listId)?.name ?? "";
  return (
    <div>
      <PageHeader title="Tasks" subtitle={`${ws?.name}'s board. Drag cards between lists. ${ws?.aiAssistant ? "The WhatsApp AI follows up on anything assigned." : "The WhatsApp AI is switched off for this client."}`} actions={<Link href="/whatsapp" className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-primary-700 shadow-sm ring-1 ring-line hover:ring-primary-200"><MessageCircle size={16} />WhatsApp AI</Link>} />
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="flex gap-4 text-sm font-bold"><span className="rounded-xl bg-white px-3.5 py-2 shadow-sm ring-1 ring-line">{pending.length} open</span><span className={cn("rounded-xl px-3.5 py-2 shadow-sm ring-1 ring-line", overdue ? "bg-bad-50 text-bad" : "bg-white text-ok")}>{overdue} overdue</span></div>
        <div className="relative ml-auto w-full sm:w-60"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" /><input className="input !pl-10" placeholder="Filter cards" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter cards" /></div>
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto" role="group" aria-label="Filter by person">
          <button onClick={() => setWho("all")} className={cn("shrink-0 rounded-full px-3.5 py-2 text-xs font-bold", who === "all" ? "bg-ink text-white" : "bg-white text-ink-2 ring-1 ring-line")}>Everyone</button>
          {data?.members.map((m) => <button key={m.id} onClick={() => setWho(who === m.id ? "all" : m.id)} aria-pressed={who === m.id} className={cn("flex shrink-0 items-center gap-1.5 rounded-full py-1 pl-1 pr-3 text-xs font-bold", who === m.id ? "bg-ink text-white" : "bg-white text-ink-2 ring-1 ring-line")}><Avatar name={m.name} size={22} />{m.name.split(" ")[0]}{me?.user.id === m.id && " (you)"}</button>)}
        </div>
      </div>
      {filtered && <p className="mb-3 text-xs font-semibold text-ink-3">Filters are on, so dragging is paused. Clear them to move cards.</p>}
      {loading && !data ? <div className="flex gap-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-96 w-[300px] shrink-0" />)}</div> : <Board initial={lists} members={data?.members ?? []} onOpen={(t) => { const full = data?.lists.flatMap((l) => l.tasks).find((x) => x.id === t.id); setOpen(full ?? t); }} onChanged={reload} filtered={filtered} />}
      <TaskModal task={open} listName={listName} members={data?.members ?? []} onClose={() => setOpen(null)} onSaved={reload} />
      <Card className="mt-2 max-w-2xl bg-gradient-to-br from-primary-50 to-white p-5 text-sm text-ink-2"><b className="text-ink">How reminders work:</b> when a card has an assignee and a deadline, the AI messages them on WhatsApp as it gets close, and again if it goes overdue. They can reply &ldquo;done&rdquo;, &ldquo;after 2 days&rdquo; or &ldquo;delete&rdquo; and the board updates by itself.</Card>
    </div>
  );
}
