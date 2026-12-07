"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut, MessageCircle } from "lucide-react";
import { Avatar, Badge, Button, Card, Field, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { useApp } from "@/lib/store";

export default function Settings() {
  const { me, toast, fail, signOut, refresh } = useApp(); const router = useRouter();
  const [cur, setCur] = useState(""); const [pw, setPw] = useState(""); const [busy, setBusy] = useState(false);
  const [name, setName] = useState(me?.user.name ?? ""); const [phone, setPhone] = useState(me?.user.phone ? `+${me.user.phone}` : ""); const [saving, setSaving] = useState(false);
  if (!me) return null;
  async function saveProfile(e: React.FormEvent) { e.preventDefault(); setSaving(true); try { await api("/me/profile", { method: "PUT", body: { name, phone } }); await refresh(); toast("Profile saved"); } catch (x) { fail(x); } finally { setSaving(false); } }
  async function change(e: React.FormEvent) { e.preventDefault(); setBusy(true); try { await api("/account/password", { method: "POST", body: { current: cur, password: pw } }); toast("Password changed"); setCur(""); setPw(""); } catch (x) { fail(x); } finally { setBusy(false); } }
  return (
    <div>
      <PageHeader title="Settings" subtitle="Your profile and sign-in." />
      <div className="grid max-w-4xl gap-6 lg:grid-cols-2">
        <Card className="p-6"><div className="flex items-center gap-4"><Avatar name={me.user.name} size={64} /><div><p className="font-display text-lg font-bold">{me.user.name}</p><p className="text-sm text-ink-2">{me.user.email}</p><Badge className="mt-2 capitalize">{me.role}</Badge></div></div>
          <dl className="mt-6 space-y-3 text-sm"><div className="flex justify-between"><dt className="text-ink-3">Account</dt><dd className="font-bold">{me.account?.name ?? "Platform"}</dd></div><div className="flex justify-between"><dt className="text-ink-3">Type</dt><dd className="font-bold capitalize">{me.account?.type ?? "superadmin"}</dd></div><div className="flex justify-between"><dt className="text-ink-3">Plan</dt><dd className="font-bold">{me.plan?.name ?? "None"}</dd></div></dl>
          <Button variant="outline" className="mt-6" icon={<LogOut size={16} />} onClick={async () => { await signOut(); router.replace("/login"); }}>Sign out</Button>
        </Card>
        <Card className="p-6 lg:col-span-2"><h2 className="flex items-center gap-2 font-display text-lg font-bold"><MessageCircle size={18} className="text-primary-600" />Your profile and WhatsApp</h2><p className="mt-1 text-sm text-ink-2">Add your WhatsApp number (with country code) so the AI assistant can message you about your tasks and understand your replies.</p>
          <form onSubmit={saveProfile} className="mt-4 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"><Field label="Name"><input className="input" required value={name} onChange={(e) => setName(e.target.value)} /></Field><Field label="WhatsApp number"><input className="input" inputMode="tel" placeholder="+1 555 010 2030" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field><Button type="submit" loading={saving}>Save</Button></form></Card>
        <Card className="p-6"><h2 className="font-display text-lg font-bold">Change password</h2>
          <form onSubmit={change} className="mt-4 space-y-4"><Field label="Current password"><input className="input" type="password" autoComplete="current-password" required value={cur} onChange={(e) => setCur(e.target.value)} /></Field><Field label="New password" hint="8 or more characters."><input className="input" type="password" autoComplete="new-password" minLength={8} required value={pw} onChange={(e) => setPw(e.target.value)} /></Field><Button type="submit" loading={busy}>Update password</Button></form>
        </Card>
      </div>
    </div>
  );
}
