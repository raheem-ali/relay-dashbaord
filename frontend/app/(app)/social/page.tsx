"use client";
import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, Link2, Unplug } from "lucide-react";
import { Avatar, Button, Card, Net, PageHeader, Skeleton } from "@/components/ui";
import { api } from "@/lib/api";
import { useApp } from "@/lib/store";
import { useFetch } from "@/lib/hooks";
import { compact } from "@/lib/utils";
import type { SocialOverview } from "@/lib/types";

const tint: Record<string, string> = { X: "from-[#1d1d1f] to-[#52525c]", LinkedIn: "from-[#0a66c2] to-[#5aa2e0]", Instagram: "from-[#f9a03c] via-[#e1306c] to-[#833ab4]", Facebook: "from-[#1877f2] to-[#6aa5ff]", TikTok: "from-[#111] via-[#25f4ee]/40 to-[#fe2c55]/70" };

export default function Social() {
  const { ws, canManage, fail, toast, refresh } = useApp(); const { data, loading, reload } = useFetch<SocialOverview>(ws ? `/ws/${ws.id}/social` : null); const [busy, setBusy] = useState("");
  async function connect(n: string) { if (!ws) return; setBusy(n); try { const r = await api<{ url: string }>(`/ws/${ws.id}/social/${n}/connect`, { method: "POST" }); window.location.href = r.url; } catch (e) { fail(e); setBusy(""); } }
  async function disconnect(n: string) { if (!ws || !confirm(`Disconnect ${n} from ${ws.name}? Scheduled posts for it will fail until you reconnect.`)) return; setBusy(n); try { await api(`/ws/${ws.id}/social/${n}`, { method: "DELETE" }); toast(`${n} disconnected`); reload(); refresh(); } catch (e) { fail(e); } finally { setBusy(""); } }
  return (
    <div>
      <PageHeader title="Social accounts" subtitle={`Connect ${ws?.name}'s networks, then open any of them here to see the profile and posts the way followers do.`} />
      {data?.driver === "dummy" && <p className="mb-6 flex items-start gap-3 rounded-2xl bg-warn-50 p-4 text-sm font-semibold text-warn"><Link2 size={18} className="mt-0.5 shrink-0" />Connections are simulated while SOCIAL_DRIVER=dummy in the API .env. Clicking Connect walks through the same steps as a real network. Add the keys and set SOCIAL_DRIVER=live to use real accounts.</p>}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {loading || !data ? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-60" />) : data.networks.map((n, i) => {
          const c = n.connection; const off = c?.status === "disabled";
          return (
            <motion.div key={n.network} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
              <Card hover className="overflow-hidden">
                <div className={`flex items-center justify-between bg-gradient-to-br p-5 text-white ${tint[n.network]}`}><div className="flex items-center gap-3"><Net n={n.network} size={40} /><h2 className="font-display text-xl font-bold">{n.network}</h2></div><span className={`rounded-full px-3 py-1 text-xs font-bold ${c ? (off ? "bg-bad text-white" : "bg-white text-ok") : "bg-white/20"}`}>{c ? (off ? "Switched off" : "Connected") : "Not connected"}</span></div>
                <div className="p-5">
                  {c ? (
                    <>
                      <div className="flex items-center gap-3"><Avatar name={c.name} size={44} /><div className="min-w-0"><p className="truncate font-bold">{c.name}</p><p className="truncate text-sm text-ink-3">{c.handle} · {compact(c.followers)} followers</p></div></div>
                      <div className="mt-5 flex gap-2">{off ? <p className="text-sm font-semibold text-bad">Switched off by an administrator.</p> : <Link href={`/social/${n.network}`} className="flex-1"><Button className="w-full" icon={<ArrowUpRight size={16} />}>Open {n.network}</Button></Link>}{canManage && <Button variant="ghost" loading={busy === n.network} onClick={() => disconnect(n.network)} aria-label={`Disconnect ${n.network}`}><Unplug size={17} /></Button>}</div>
                    </>
                  ) : (
                    <>
                      <p className="text-sm text-ink-2">Posts up to {n.limit.toLocaleString()} characters. Connect the client's account to schedule and publish here.</p>
                      <Button className="mt-5 w-full" variant="soft" disabled={!canManage} loading={busy === n.network} icon={<Link2 size={16} />} onClick={() => connect(n.network)}>{canManage ? `Connect ${n.network}` : "Ask a manager to connect"}</Button>
                    </>
                  )}
                </div>
              </Card>
            </motion.div>);
        })}
      </div>
    </div>
  );
}
