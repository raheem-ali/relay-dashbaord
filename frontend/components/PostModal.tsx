"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertTriangle, Check, Pencil, RotateCcw, Trash2, X } from "lucide-react";
import { Avatar, Button, Modal, Net, StatusBadge } from "./ui";
import PostPreview from "./PostPreview";
import { api } from "@/lib/api";
import { useApp } from "@/lib/store";
import { useLive } from "@/lib/live";
import { cn, fmtWhen } from "@/lib/utils";
import type { Post } from "@/lib/types";

export default function PostModal({ post, onClose }: { post: Post | null; onClose: () => void }) {
  const { ws, me, canManage, toast, fail } = useApp(); const live = useLive(); const router = useRouter();
  const [busy, setBusy] = useState(""); const [note, setNote] = useState(""); const [rejecting, setRejecting] = useState(false); const [view, setView] = useState<string | null>(null);
  async function run(kind: string, fn: () => Promise<unknown>, msg: string) { setBusy(kind); try { await fn(); toast(msg); live.reload(); onClose(); } catch (e) { fail(e); } finally { setBusy(""); setRejecting(false); setNote(""); } }
  const canEdit = !!post && post.status !== "published" && (canManage || post.byId === me?.user.id);
  const net = post && (view && post.networks.includes(view) ? view : post.networks[0]) || "Instagram";
  const errs = post ? Object.entries(post.errors ?? {}) : [];
  return (
    <Modal open={!!post} onClose={() => { setView(null); onClose(); }} title="Post details" wide>
      {post && (
        <div className="grid gap-6 sm:grid-cols-[1fr_270px]">
          <div>
            <div className="flex flex-wrap items-center gap-3"><StatusBadge s={post.status} /><span className="flex gap-1.5">{post.networks.map((n) => <Net key={n} n={n} size={24} />)}</span></div>
            <p className="mt-4 whitespace-pre-wrap text-[15px] leading-relaxed">{post.text}</p>
            <dl className="mt-5 space-y-2 text-sm"><div className="flex justify-between"><dt className="text-ink-3">When</dt><dd className="font-bold">{fmtWhen(post.at)}</dd></div>{post.by && <div className="flex items-center justify-between"><dt className="text-ink-3">Written by</dt><dd className="flex items-center gap-2 font-bold"><Avatar name={post.by} size={22} />{post.by}</dd></div>}{post.metrics && <><div className="flex justify-between"><dt className="text-ink-3">Reach</dt><dd className="font-bold">{post.metrics.reach.toLocaleString()}</dd></div><div className="flex justify-between"><dt className="text-ink-3">Likes</dt><dd className="font-bold">{post.metrics.likes.toLocaleString()}</dd></div></>}</dl>
            {post.note && <p className="mt-4 rounded-xl bg-bad-50 p-3 text-sm font-semibold text-bad">Note: {post.note}</p>}
            {errs.length > 0 && <div className="mt-4 rounded-xl bg-bad-50 p-3 text-sm font-semibold text-bad"><p className="mb-1 flex items-center gap-2"><AlertTriangle size={15} />Could not publish</p><ul className="space-y-0.5 font-medium">{errs.map(([n, e]) => <li key={n}><b>{n}:</b> {e}</li>)}</ul></div>}
            <div className="mt-6 space-y-3">
              {canManage && post.status === "pending" && !rejecting && <div className="flex flex-wrap gap-2"><Button variant="ok" loading={busy === "a"} icon={<Check size={16} />} onClick={() => run("a", () => api(`/posts/${post.id}/decide`, { method: "POST", body: { approve: true } }), "Approved and scheduled")}>Approve</Button><Button variant="outline" icon={<X size={16} />} onClick={() => setRejecting(true)}>Reject</Button></div>}
              {rejecting && <div className="space-y-2"><input className="input" autoFocus placeholder="Why? (optional)" value={note} onChange={(e) => setNote(e.target.value)} /><div className="flex gap-2"><Button variant="danger" loading={busy === "r"} onClick={() => run("r", () => api(`/posts/${post.id}/decide`, { method: "POST", body: { approve: false, note } }), "Post rejected")}>Confirm reject</Button><Button variant="ghost" onClick={() => setRejecting(false)}>Cancel</Button></div></div>}
              {canManage && post.status === "failed" && <Button variant="soft" loading={busy === "t"} icon={<RotateCcw size={16} />} onClick={() => run("t", () => api(`/posts/${post.id}/retry`, { method: "POST" }), "Back in the queue")}>Try again</Button>}
              <div className="flex flex-wrap gap-2">
                {canEdit && <Button variant="outline" icon={<Pencil size={16} />} onClick={() => { onClose(); router.push(`/compose?edit=${post.id}`); }}>Edit</Button>}
                {canManage && <Button variant="ghost" className="!text-bad" loading={busy === "d"} icon={<Trash2 size={16} />} onClick={() => run("d", () => api(`/posts/${post.id}`, { method: "DELETE" }), "Post deleted")}>Delete</Button>}
              </div>
            </div>
          </div>
          <div>
            {post.networks.length > 1 && <div className="mb-3 flex flex-wrap gap-1.5">{post.networks.map((n) => <button key={n} onClick={() => setView(n)} className={cn("flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold", net === n ? "bg-ink text-white" : "bg-primary-50 text-ink-2")}><Net n={n} size={14} />{n}</button>)}</div>}
            <PostPreview network={net} name={ws?.name ?? "Brand"} text={post.text} media={post.media} />
          </div>
        </div>
      )}
    </Modal>
  );
}
