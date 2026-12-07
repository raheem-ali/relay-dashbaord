"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Check, ImagePlus, Info, Link2, Save, Send, Sparkles, X } from "lucide-react";
import { Button, Card, Field, Net, PageHeader } from "@/components/ui";
import PostPreview from "@/components/PostPreview";
import Media from "@/components/Media";
import Tilt from "@/components/Tilt";
import { api } from "@/lib/api";
import { NETWORKS, NETWORK_NAMES } from "@/lib/constants";
import { useApp } from "@/lib/store";
import { useLive } from "@/lib/live";
import { useFetch } from "@/lib/hooks";
import { cn, toLocalInput } from "@/lib/utils";
import type { Brand } from "@/lib/types";

function Compose() {
  const { ws, me, refresh, toast, fail } = useApp(); const live = useLive(); const router = useRouter(); const params = useSearchParams();
  const editId = Number(params.get("edit")) || null; const editing = live.posts.find((p) => p.id === editId) ?? null;
  const brand = useFetch<Brand>(ws ? `/ws/${ws.id}/brand` : null);
  const connected = useMemo(() => new Set(ws?.connections.filter((c) => c.status === "connected").map((c) => c.network)), [ws]);
  const [text, setText] = useState(""); const [sel, setSel] = useState<string[]>([]); const [preview, setPreview] = useState("Instagram"); const [media, setMedia] = useState<string[]>([]);
  const [when, setWhen] = useState(() => { const d = new Date(Date.now() + 86400000); d.setHours(9, 0, 0, 0); return toLocalInput(d.getTime()); });
  const [idea, setIdea] = useState(""); const [gen, setGen] = useState(false); const [busy, setBusy] = useState<"" | "draft" | "send">(""); const [up, setUp] = useState(false); const file = useRef<HTMLInputElement>(null); const loaded = useRef(false);

  useEffect(() => { const i = sessionStorage.getItem("relay.idea"); if (i) { setIdea(i); sessionStorage.removeItem("relay.idea"); } }, []);
  useEffect(() => { // preload the post being edited, once
    if (!editing || loaded.current) return; loaded.current = true;
    setText(editing.text); setSel(editing.networks); setMedia(editing.media); if (editing.at) setWhen(toLocalInput(editing.at));
  }, [editing]);
  useEffect(() => { if (!editId && !loaded.current && connected.size && !sel.length) setSel([NETWORK_NAMES.find((n) => connected.has(n)) ?? "X"]); }, [connected, editId, sel.length]);
  useEffect(() => { if (!sel.includes(preview) && sel[0]) setPreview(sel[0]); }, [sel, preview]);

  const banned = brand.data?.banned ?? []; const hit = banned.filter((w) => w && text.toLowerCase().includes(w.toLowerCase()));
  const over = sel.filter((n) => text.length > NETWORKS[n]); const needsApproval = !!ws?.needApproval && me?.role === "editor";
  const missing = sel.filter((n) => !connected.has(n)); const needImage = sel.filter((n) => (n === "Instagram" || n === "TikTok") && !media.length);
  const problems = [...(!text.trim() ? ["Write something to post"] : []), ...(!sel.length ? ["Choose at least one network"] : []), ...(over.length ? [`Too long for ${over.join(", ")}`] : []), ...(hit.length ? [`Banned word: ${hit.join(", ")}`] : []), ...(missing.length ? [`Connect ${missing.join(", ")} first`] : []), ...(needImage.length ? [`${needImage.join(" and ")} need an image`] : [])];

  async function aiCaption() {
    if (!ws || !idea.trim()) return toast("Describe the idea first", "info"); setGen(true);
    try { const r = await api<{ result: string }>("/ai/caption", { method: "POST", body: { ws: ws.id, idea, network: preview } }); setText(r.result); refresh(); toast("Caption drafted. Edit it however you like."); } catch (e) { fail(e); } finally { setGen(false); }
  }
  async function upload(files: FileList | null) {
    if (!ws || !files?.length) return; setUp(true);
    try { for (const f of Array.from(files).slice(0, 4 - media.length)) { const form = new FormData(); form.append("file", f); const r = await api<{ url: string }>(`/ws/${ws.id}/media`, { method: "POST", form }); setMedia((m) => [...m, r.url]); } } catch (e) { fail(e); } finally { setUp(false); if (file.current) file.current.value = ""; }
  }
  async function submit(draft: boolean) {
    if (!ws) return; setBusy(draft ? "draft" : "send");
    const body = { text, networks: sel, media, at: draft && !when ? undefined : new Date(when).getTime(), draft };
    try {
      const r = editing ? await api<{ status: string }>(`/posts/${editing.id}`, { method: "PUT", body }) : await api<{ status: string }>(`/ws/${ws.id}/posts`, { method: "POST", body });
      toast(draft ? "Draft saved" : r.status === "pending" ? "Sent for approval" : editing ? "Post updated" : "Post scheduled"); live.reload(); refresh(); router.push(draft ? "/posts" : `/calendar?at=${body.at}`);
    } catch (e) { fail(e); } finally { setBusy(""); }
  }
  const toggle = (n: string) => setSel((s) => (s.includes(n) ? s.filter((x) => x !== n) : [...s, n]));

  return (
    <div>
      <PageHeader title={editing ? "Edit post" : "Compose"} subtitle={`Write once for ${ws?.name}. Relay checks every network before it queues.`} />
      <div className="grid items-start gap-6 xl:grid-cols-[1.25fr_1fr]">
        <div className="space-y-6">
          <Card className="p-5 sm:p-6">
            <div className="rounded-2xl bg-gradient-to-br from-primary-50 to-white p-4 ring-1 ring-primary-100">
              <p className="flex items-center gap-2 text-sm font-bold text-primary-700"><Sparkles size={16} />Draft with AI <span className="font-medium text-ink-3">· 1 credit</span></p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row"><input className="input" value={idea} onChange={(e) => setIdea(e.target.value)} onKeyDown={(e) => e.key === "Enter" && aiCaption()} placeholder="Idea: spring bouquets, free delivery" aria-label="Idea for the caption" /><Button onClick={aiCaption} loading={gen} icon={<Sparkles size={16} />} className="shrink-0">Write it</Button></div>
            </div>
            <div className="mt-5">
              <Field label="Post text"><textarea className="input min-h-40 resize-y leading-relaxed" value={text} onChange={(e) => setText(e.target.value)} placeholder="What do you want to say?" /></Field>
              <div className="mt-4"><p className="mb-2 text-[13px] font-bold">Images</p>
                <div className="flex flex-wrap items-center gap-3">
                  <AnimatePresence>{media.map((m) => <motion.div key={m} initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.7, opacity: 0 }} className="relative h-20 w-20 overflow-hidden rounded-xl ring-1 ring-line"><Media src={m} className="h-full w-full" /><button aria-label="Remove image" onClick={() => setMedia(media.filter((x) => x !== m))} className="absolute right-1 top-1 rounded-full bg-ink/70 p-1 text-white"><X size={12} /></button></motion.div>)}</AnimatePresence>
                  {media.length < 4 && <button type="button" onClick={() => file.current?.click()} className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-primary-200 text-xs font-bold text-primary-600 hover:bg-primary-50">{up ? "…" : <><ImagePlus size={20} />Upload</>}</button>}
                  <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" multiple hidden onChange={(e) => upload(e.target.files)} aria-label="Upload images" />
                </div>
                <p className="mt-2 text-xs text-ink-3">Or use a sample: {["flower", "coffee", "plant"].map((a) => <button key={a} type="button" className="mr-2 font-bold text-primary-600 hover:underline" onClick={() => media.length < 4 && setMedia([...media, `art:${a}`])}>{a}</button>)}</p>
              </div>
              <div className="mt-5"><p className="mb-2 text-[13px] font-bold">Networks</p>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Networks">
                  {NETWORK_NAMES.map((n) => { const on = sel.includes(n); const ok = connected.has(n); const bad = on && text.length > NETWORKS[n]; return ok || on ? (
                    <button key={n} type="button" aria-pressed={on} onClick={() => toggle(n)} className={cn("flex items-center gap-2 rounded-xl border py-1.5 pl-1.5 pr-3 text-sm font-bold transition-all", on ? (bad || !ok ? "border-bad bg-bad-50 text-bad" : "border-primary bg-primary-50 text-primary-700") : "border-[#ddd6f5] bg-white text-ink-2 hover:border-primary-200")}>
                      <Net n={n} size={26} /><span>{n}</span><span className={cn("rounded-md px-1.5 py-0.5 text-[11px]", on ? (bad || !ok ? "bg-bad text-white" : "bg-primary text-white") : "bg-primary-50 text-ink-3")}>{text.length}/{NETWORKS[n]}</span>
                    </button>) : (
                    <Link key={n} href="/social" title={`Connect ${n} first`} className="flex items-center gap-2 rounded-xl border border-dashed border-[#ddd6f5] py-1.5 pl-1.5 pr-3 text-sm font-bold text-ink-3 opacity-80 hover:border-primary hover:opacity-100"><Net n={n} size={26} />{n}<Link2 size={13} /></Link>); })}
                </div>
              </div>
              <div className="mt-5 max-w-xs"><Field label="Publish time"><input type="datetime-local" className="input" value={when} onChange={(e) => setWhen(e.target.value)} /></Field></div>
            </div>
          </Card>
          <Card className="p-5 sm:p-6">
            <h2 className="font-display text-base font-bold">Pre-flight checks</h2>
            <ul className="mt-3 space-y-2 text-sm font-semibold">
              {[[!over.length && sel.length > 0, over.length ? `Too long for ${over.join(", ")}` : "Length fits every selected network"], [!hit.length, hit.length ? `Banned word for this client: ${hit.join(", ")}` : `No banned words found${banned.length ? ` (${banned.length} rules)` : ""}`], [!missing.length && !needImage.length, missing.length ? `Not connected: ${missing.join(", ")}` : needImage.length ? `${needImage.join(" and ")} need an image` : "Accounts connected and images in place"]].map(([ok, t], i) => <motion.li key={i} layout className={cn("flex items-center gap-2.5", ok ? "text-ok" : "text-bad")}>{ok ? <Check size={17} /> : <X size={17} />}{t as string}</motion.li>)}
              {needsApproval && <li className="flex items-center gap-2.5 text-warn"><Info size={17} />This workspace needs approval, so your post will wait for a manager.</li>}
            </ul>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button size="lg" icon={<Send size={18} />} loading={busy === "send"} disabled={problems.length > 0 || !when} onClick={() => submit(false)}>{needsApproval ? "Send for approval" : editing ? "Save and schedule" : "Schedule post"}</Button>
              <Button size="lg" variant="outline" icon={<Save size={18} />} loading={busy === "draft"} disabled={!text.trim() || !sel.length} onClick={() => submit(true)}>Save draft</Button>
            </div>
            {problems.length > 0 && text.trim() && <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-bad"><AlertTriangle size={14} />{problems[0]}</p>}
          </Card>
        </div>
        <div className="xl:sticky xl:top-28">
          <p className="mb-3 text-sm font-bold text-ink-2">Live preview</p>
          <div className="mb-4 flex flex-wrap gap-2">{sel.map((n) => <button key={n} onClick={() => setPreview(n)} className={cn("flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors", preview === n ? "bg-ink text-white" : "bg-white text-ink-2 ring-1 ring-line hover:ring-primary-200")}><Net n={n} size={16} />{n}</button>)}</div>
          <div className="mx-auto max-w-sm"><Tilt><motion.div key={preview} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}><PostPreview network={preview} name={ws?.name ?? "Your brand"} text={text} media={media} /></motion.div></Tilt></div>
        </div>
      </div>
    </div>
  );
}
export default function Page() { return <Suspense><Compose /></Suspense>; }
