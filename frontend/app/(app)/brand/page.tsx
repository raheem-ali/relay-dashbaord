"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Copy, ExternalLink, Lock, Save } from "lucide-react";
import Link from "next/link";
import { Button, Card, Field, PageHeader, Skeleton, TagInput, Toggle } from "@/components/ui";
import PostPreview from "@/components/PostPreview";
import { api } from "@/lib/api";
import { useApp } from "@/lib/store";
import { useFetch } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import type { Brand } from "@/lib/types";

const tones = [["friendly", "Friendly", "Warm, light and approachable"], ["professional", "Professional", "Clear, calm and credible"], ["bold", "Bold", "Short, direct and confident"]] as const;
const OPEN: Record<string, string> = { friendly: "Good news:", professional: "Announcement:", bold: "Here it is." };

export default function BrandPage() {
  const { ws, canManage, toast, fail, refresh } = useApp(); const { data, loading, reload } = useFetch<Brand>(ws ? `/ws/${ws.id}/brand` : null);
  const [b, setB] = useState<Brand | null>(null); const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setB(data); }, [data]);
  async function save() { if (!ws || !b) return; setBusy(true); try { await api(`/ws/${ws.id}/brand`, { method: "PUT", body: b }); toast("Brand brain saved"); reload(); refresh(); } catch (e) { fail(e); } finally { setBusy(false); } }
  const link = typeof window !== "undefined" && ws ? `${window.location.origin}/portal/${ws.portal}` : "";
  const dirty = b && data && JSON.stringify(b) !== JSON.stringify(data);
  const sample = b ? `${OPEN[b.tone]} Our new arrivals are in.${b.offer ? ` Right now: ${b.offer}.` : ""} ${b.hashtags.slice(0, 3).map((h) => `#${h}`).join(" ")}`.trim() : "";
  return (
    <div>
      <PageHeader title="Brand brain" subtitle={`How ${ws?.name} sounds and what it never says. Every draft and check uses this.`} actions={canManage ? <Button loading={busy} disabled={!dirty} icon={<Save size={16} />} onClick={save}>Save changes</Button> : <span className="flex items-center gap-2 rounded-xl bg-warn-50 px-3 py-2 text-sm font-bold text-warn"><Lock size={15} />Read only for editors</span>} />
      {loading || !b ? <div className="grid gap-6 lg:grid-cols-2"><Skeleton className="h-96" /><Skeleton className="h-96" /></div> : (
        <div className="grid items-start gap-6 xl:grid-cols-[1.3fr_1fr]">
          <div className="space-y-6">
            <Card className="p-6"><h2 className="font-display text-lg font-bold">Tone of voice</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Tone of voice">
                {tones.map(([v, t, d]) => { const on = b.tone === v; return (
                  <button key={v} role="radio" aria-checked={on} disabled={!canManage} onClick={() => setB({ ...b, tone: v })} className={cn("relative rounded-2xl border p-4 text-left transition-all disabled:cursor-not-allowed", on ? "border-primary bg-primary-50 ring-4 ring-primary/15" : "border-[#ddd6f5] hover:border-primary-200")}>
                    {on && <motion.span layoutId="tone" className="absolute right-3 top-3 h-3 w-3 rounded-full bg-primary" />}<p className="font-display font-bold">{t}</p><p className="mt-1 text-xs text-ink-2">{d}</p>
                  </button>); })}
              </div>
            </Card>
            <Card className="space-y-5 p-6"><h2 className="font-display text-lg font-bold">About the client</h2>
              <Field label="Current offer" hint="Used in captions and in replies about price."><input className="input" disabled={!canManage} value={b.offer} onChange={(e) => setB({ ...b, offer: e.target.value })} placeholder="Free delivery in town" /></Field>
              <Field label="Audience" hint="Used when planning the week."><input className="input" disabled={!canManage} value={b.audience} onChange={(e) => setB({ ...b, audience: e.target.value })} placeholder="Local gift buyers" /></Field>
              <Field label="Hashtags" hint="Press Enter to add. X gets 2, LinkedIn 3, other networks 5."><TagInput value={b.hashtags} disabled={!canManage} onChange={(hashtags) => setB({ ...b, hashtags })} placeholder="Add a hashtag" /></Field>
            </Card>
            <Card className="space-y-5 p-6"><h2 className="font-display text-lg font-bold">Guardrails</h2>
              <Field label="Banned words" hint="Posts containing any of these are refused. Matching is by plain text, so “cat” also blocks “category”."><TagInput tone="bad" value={b.banned} disabled={!canManage} onChange={(banned) => setB({ ...b, banned })} placeholder="Add a banned word" /></Field>
              <div className="flex items-center justify-between gap-4 rounded-2xl bg-primary-50 p-4"><div><p className="font-bold">Editors’ posts need approval</p><p className="text-sm text-ink-2">Keep on until you trust a new editor’s judgement.</p></div><Toggle on={b.needApproval} disabled={!canManage} onChange={(v) => setB({ ...b, needApproval: v })} label="Editors’ posts need approval" /></div>
            </Card>
          </div>
          <div className="space-y-6 xl:sticky xl:top-28">
            <Card className="p-6"><p className="text-sm font-bold text-ink-2">What a draft sounds like</p><div className="mt-4"><PostPreview network="Instagram" name={ws?.name ?? "Brand"} text={sample} /></div></Card>
            {canManage && ws && <Card className="bg-gradient-to-br from-primary-50 to-white p-6"><h2 className="font-display text-lg font-bold">Client approval link</h2><p className="mt-1 text-sm text-ink-2">Treat it like a password. Anyone with it can approve pending posts.</p><div className="mt-3 flex items-center gap-2 rounded-xl border border-primary-200 bg-white p-1.5 pl-3"><span className="min-w-0 flex-1 truncate text-xs font-semibold text-ink-2">{link}</span><Button size="sm" variant="soft" icon={<Copy size={14} />} onClick={() => { navigator.clipboard?.writeText(link); toast("Link copied"); }}>Copy</Button><Link href={`/portal/${ws.portal}`} target="_blank" aria-label="Open the client portal"><Button size="sm" variant="ghost"><ExternalLink size={15} /></Button></Link></div></Card>}
          </div>
        </div>)}
    </div>
  );
}
