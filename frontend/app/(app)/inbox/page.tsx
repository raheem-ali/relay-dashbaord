"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Check, Inbox as InboxIcon, Plus, Send, Sparkles } from "lucide-react";
import { Avatar, Button, Card, Empty, Net, PageHeader, Skeleton } from "@/components/ui";
import { api } from "@/lib/api";
import { useApp } from "@/lib/store";
import { useLive } from "@/lib/live";
import { cn, timeAgo } from "@/lib/utils";

export default function Inbox() {
  const { ws, refresh, toast, fail } = useApp(); const live = useLive(); const { messages, loading } = live;
  const [sel, setSel] = useState<number | null>(null); const [text, setText] = useState(""); const [busy, setBusy] = useState(""); const [filter, setFilter] = useState<"all" | "open">("all");
  const list = messages.filter((m) => filter === "all" || !m.reply); const cur = messages.find((m) => m.id === sel) ?? null;
  useEffect(() => { if (!sel && list[0] && typeof window !== "undefined" && window.innerWidth >= 1024) setSel(list[0].id); }, [list, sel]);
  useEffect(() => { setText(cur?.reply ?? ""); }, [cur?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function draft() { if (!cur || !ws) return; setBusy("ai"); try { const r = await api<{ result: string }>("/ai/reply", { method: "POST", body: { ws: ws.id, text: cur.text, who: cur.who } }); setText(r.result); refresh(); } catch (e) { fail(e); } finally { setBusy(""); } }
  async function send() { if (!cur) return; setBusy("send"); try { await api(`/messages/${cur.id}/reply`, { method: "POST", body: { text } }); toast(`Reply sent to ${cur.who}`); live.reload(); } catch (e) { fail(e); } finally { setBusy(""); } }
  async function simulate() { if (!ws) return; try { await api(`/ws/${ws.id}/inbox/simulate`, { method: "POST" }); live.reload(); toast("Sample message added", "info"); } catch (e) { fail(e); } }

  return (
    <div>
      <PageHeader title="Inbox" subtitle="Comments and messages from every network, in one queue." actions={<Button variant="outline" size="sm" icon={<Plus size={15} />} onClick={simulate}>Add sample message</Button>} />
      <Card className="grid min-h-[560px] overflow-hidden lg:grid-cols-[360px_1fr]">
        <div className={cn("border-line lg:border-r", cur && "hidden lg:block")}>
          <div className="flex gap-2 border-b border-line p-3">{(["all", "open"] as const).map((k) => <button key={k} onClick={() => setFilter(k)} className={cn("rounded-lg px-3.5 py-1.5 text-sm font-bold", filter === k ? "bg-primary-100 text-primary-700" : "text-ink-3 hover:bg-primary-50")}>{k === "all" ? "All" : `Unanswered ${live.unanswered}`}</button>)}</div>
          {loading && !messages.length ? <div className="space-y-2 p-3"><Skeleton className="h-20" /><Skeleton className="h-20" /></div> : list.length === 0 ? <Empty icon={<Check size={26} />} title="Inbox zero" text="Every message has an answer." /> : (
            <ul className="max-h-[620px] overflow-y-auto">
              {list.map((m) => (
                <li key={m.id}><button onClick={() => setSel(m.id)} className={cn("flex w-full gap-3 border-b border-line px-4 py-3.5 text-left transition-colors", sel === m.id ? "bg-primary-50" : "hover:bg-primary-50/50")}>
                  <div className="relative"><Avatar name={m.who} size={40} /><span className="absolute -bottom-1 -right-1 rounded-md ring-2 ring-white"><Net n={m.network} size={16} /></span></div>
                  <div className="min-w-0 flex-1"><p className="flex items-center justify-between"><b className="text-sm">{m.who}</b><span className="text-xs text-ink-3">{timeAgo(m.at)}</span></p><p className="truncate text-sm text-ink-2">{m.text}</p></div>
                  {!m.reply && <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-peach" aria-label="Unanswered" />}
                </button></li>))}
            </ul>)}
        </div>
        <div className={cn("flex flex-col", !cur && "hidden lg:flex")}>
          {!cur ? <Empty icon={<InboxIcon size={28} />} title="Select a message" text="Pick a conversation to read it and reply." /> : (
            <AnimatePresence mode="wait">
              <motion.div key={cur.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="flex flex-1 flex-col">
                <div className="flex items-center gap-3 border-b border-line p-4"><button onClick={() => setSel(null)} aria-label="Back to list" className="rounded-lg p-2 hover:bg-primary-50 lg:hidden"><ArrowLeft size={18} /></button><Avatar name={cur.who} size={40} /><div><p className="font-display font-bold">{cur.who}</p><p className="flex items-center gap-1.5 text-xs font-semibold text-ink-3"><Net n={cur.network} size={14} />{cur.network} · {timeAgo(cur.at)}</p></div></div>
                <div className="flex-1 space-y-4 p-5">
                  <div className="flex gap-3"><Avatar name={cur.who} size={32} /><p className="max-w-[80%] rounded-2xl rounded-tl-sm px-4 py-3 text-[15px] [background:#f3f0fc]">{cur.text}</p></div>
                  {cur.reply && <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex justify-end"><p className="max-w-[80%] rounded-2xl rounded-tr-sm bg-primary px-4 py-3 text-[15px] text-white">{cur.reply}</p></motion.div>}
                </div>
                <div className="border-t border-line p-4">
                  <textarea className="input min-h-24 resize-y" value={text} onChange={(e) => setText(e.target.value)} placeholder={`Reply to ${cur.who}`} aria-label="Reply" />
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><Button variant="soft" loading={busy === "ai"} icon={<Sparkles size={16} />} onClick={draft}>Draft with AI</Button><Button loading={busy === "send"} disabled={!text.trim()} icon={<Send size={16} />} onClick={send}>{cur.reply ? "Update reply" : "Send reply"}</Button></div>
                </div>
              </motion.div>
            </AnimatePresence>)}
        </div>
      </Card>
    </div>
  );
}
