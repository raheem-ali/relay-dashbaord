"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { Button, Net } from "@/components/ui";
import { api } from "@/lib/api";
import { useApp } from "@/lib/store";

/** The network sends the browser back here with a code. We hand it to the API to finish the connection. */
function Callback() {
  const p = useSearchParams(); const router = useRouter(); const { refresh, setWs, toast } = useApp(); const [err, setErr] = useState(""); const started = useRef(false);
  const network = p.get("network") ?? p.get("state")?.slice(0, 0) ?? "";
  useEffect(() => {
    if (started.current) return; started.current = true;
    const code = p.get("code"), state = p.get("state");
    if (p.get("error")) return setErr(p.get("error_description") || "The network refused the connection.");
    if (!code || !state) return setErr("This page needs a code from the network. Start from Social accounts.");
    api<{ connection: { network: string }; workspaceId: number }>("/oauth/exchange", { method: "POST", body: { code, state } })
      .then(async (r) => { setWs(r.workspaceId); await refresh(); toast(`${r.connection.network} connected`); router.replace(`/social/${r.connection.network}`); })
      .catch((e: Error) => setErr(e.message));
  }, [p, refresh, router, setWs, toast]);
  return (
    <div className="mx-auto mt-16 max-w-md rounded-3xl bg-white p-10 text-center shadow-xl ring-1 ring-line">
      {network && <div className="mb-4 flex justify-center"><Net n={network} size={52} /></div>}
      {err ? <><AlertCircle className="mx-auto text-bad" size={40} /><h1 className="mt-4 font-display text-xl font-bold">Could not connect</h1><p className="mt-2 text-sm text-ink-2">{err}</p><Link href="/social"><Button className="mt-6">Back to social accounts</Button></Link></>
        : <><motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1.2, ease: "linear" }} className="mx-auto w-fit text-primary-600"><Loader2 size={40} /></motion.div><h1 className="mt-4 font-display text-xl font-bold">Finishing the connection…</h1><p className="mt-2 text-sm text-ink-2">Just a moment.</p><CheckCircle2 className="hidden" /></>}
    </div>
  );
}
export default function Page() { return <Suspense><Callback /></Suspense>; }
