"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Building2, User } from "lucide-react";
import AuthShell from "@/components/AuthShell";
import { Button, Field } from "@/components/ui";
import { api } from "@/lib/api";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

export default function Register() {
  const { signIn, fail } = useApp(); const router = useRouter();
  const [f, setF] = useState({ name: "", company: "", email: "", password: "", type: "agency" }); const [busy, setBusy] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try { const r = await api<{ token: string }>("/register", { method: "POST", body: f }); await signIn(r.token); router.replace("/dashboard"); } catch (x) { fail(x); setBusy(false); }
  }
  return (
    <AuthShell title="Create your account" sub="Your first client workspace is ready in a minute." foot={<>Already have an account? <Link href="/login" className="font-bold text-primary-600 hover:underline">Sign in</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Account type">
          {[["agency", "Agency", "Many clients", Building2], ["solo", "Solo brand", "One brand", User]].map(([v, t, s, I]) => { const Ic = I as typeof User; const on = f.type === v; return (
            <button key={v as string} type="button" role="radio" aria-checked={on} onClick={() => setF({ ...f, type: v as string })} className={cn("rounded-2xl border p-4 text-left transition-all", on ? "border-primary bg-primary-50 ring-4 ring-primary/15" : "border-[#ddd6f5] bg-white hover:border-primary-200")}>
              <Ic size={20} className={on ? "text-primary-600" : "text-ink-3"} /><p className="mt-2 text-sm font-bold">{t as string}</p><p className="text-xs text-ink-3">{s as string}</p>
            </button>); })}
        </div>
        <Field label="Your name"><input className="input" required autoComplete="name" value={f.name} onChange={set("name")} /></Field>
        <Field label="Company or brand" hint="Optional. Used to name your first workspace."><input className="input" value={f.company} onChange={set("company")} /></Field>
        <Field label="Email"><input className="input" type="email" required autoComplete="email" value={f.email} onChange={set("email")} /></Field>
        <Field label="Password" hint="8 or more characters."><input className="input" type="password" required minLength={8} autoComplete="new-password" value={f.password} onChange={set("password")} /></Field>
        <Button type="submit" size="lg" loading={busy} className="w-full">Create account</Button>
      </form>
    </AuthShell>
  );
}
