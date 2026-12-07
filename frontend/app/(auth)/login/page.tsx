"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import AuthShell from "@/components/AuthShell";
import { Button, Field } from "@/components/ui";
import { api } from "@/lib/api";
import { useApp } from "@/lib/store";

export default function Login() {
  const { signIn, me, ready, fail } = useApp(); const isDemo = process.env.NEXT_PUBLIC_SHOW_DEMO_LOGINS !== "false"; const router = useRouter();
  const [email, setEmail] = useState(""); const [pw, setPw] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => { if (ready && me) router.replace(me.role === "superadmin" ? "/admin" : "/dashboard"); }, [ready, me, router]);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try { const r = await api<{ token: string }>("/login", { method: "POST", body: { email, password: pw } }); await signIn(r.token); } catch (x) { fail(x); setBusy(false); }
  }
  return (
    <AuthShell title="Welcome back" sub="Sign in to your Relay workspace." foot={<>New to Relay? <Link href="/register" className="font-bold text-primary-600 hover:underline">Create an account</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email"><input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" /></Field>
        <Field label="Password"><input className="input" type="password" autoComplete="current-password" required value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Your password" /></Field>
        <Button type="submit" size="lg" loading={busy} className="w-full">Sign in</Button>
      </form>
      {isDemo && (
        <div className="mt-6 rounded-2xl border border-dashed border-primary-200 bg-primary-50 p-4">
          <p className="text-sm font-bold text-primary-700">Demo logins</p>
          <p className="mt-1 text-xs text-ink-2">Created by the database seeder. Pick one (password is “password”, the super admin uses your .env password):</p>
          <div className="mt-3 flex flex-wrap gap-2">{[["Super admin", "admin"], ["Owner", "owner"], ["Manager", "manager"], ["Editor", "editor"]].map(([l, u]) => <button key={u} type="button" onClick={() => { setEmail(`${u}@relay.test`); setPw(u === "admin" ? "change-me-now" : "password"); }} className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-primary-700 shadow-sm hover:bg-primary-100">{l}</button>)}</div>
        </div>
      )}
    </AuthShell>
  );
}
