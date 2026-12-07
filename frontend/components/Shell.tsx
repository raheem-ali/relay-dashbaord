"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Check, ChevronDown, Command, LogOut, Menu, PenSquare, Plus, Search, Sparkles, X, CalendarDays, Inbox, LayoutDashboard, ArrowRight, Building2, Users, ShieldCheck, Eye } from "lucide-react";
import Logo from "./Logo";
import { Avatar, Button, Field, Modal, Ring, Badge } from "./ui";
import { useApp } from "@/lib/store";
import { useLive } from "@/lib/live";
import { NAV, ADMIN_NAV } from "@/lib/nav";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

function useNav() {
  const { me } = useApp(); const live = useLive();
  return useMemo(() => (me?.role === "superadmin" ? ADMIN_NAV : NAV.filter((n) => !n.roles || (me && n.roles.includes(me.role)))).map((n) => ({ ...n, badge: n.href === "/inbox" ? live.unanswered : n.href === "/posts" ? live.pending : 0 })), [me, live.unanswered, live.pending]);
}

function SideContent({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname(); const { me, isOwner } = useApp(); const items = useNav();
  if (!me) return null;
  const groups = ["Platform", "Workspace", "Insights", "Account"] as const;
  return (
    <div className="flex h-full flex-col">
      <div className="px-6 pb-6 pt-7"><Link href="/dashboard" onClick={onNavigate}><Logo light /></Link></div>
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-4 no-scrollbar" aria-label="Main">
        {groups.map((g) => { const list = items.filter((i) => i.group === g); if (!list.length) return null; return (
          <div key={g}>
            <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-[0.14em] text-white/40">{g}</p>
            <ul className="space-y-1">
              {list.map((i) => { const active = path === i.href || path.startsWith(i.href + "/"); const I = i.icon; return (
                <li key={i.href}>
                  <Link href={i.href} onClick={onNavigate} aria-current={active ? "page" : undefined} className={cn("group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-semibold transition-colors", active ? "text-white" : "text-white/65 hover:text-white")}>
                    {active && <motion.span layoutId="navpill" className="absolute inset-0 rounded-xl bg-gradient-to-r from-primary/90 to-primary-600/80 shadow-lg shadow-primary/40" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                    {!active && <span className="absolute inset-0 rounded-xl bg-white/0 transition-colors group-hover:bg-white/[0.06]" />}
                    <I size={19} className="relative" /><span className="relative">{i.label}</span>
                    {i.badge > 0 && <span className="relative ml-auto rounded-full bg-peach px-2 py-0.5 text-[11px] font-extrabold text-ink">{i.badge}</span>}
                  </Link>
                </li>); })}
            </ul>
          </div>); })}
      </nav>
      {me.plan ? <div className="m-3 rounded-2xl bg-white/[0.07] p-4 ring-1 ring-white/10">
        <div className="flex items-center gap-3">
          <Ring value={me.aiUsed} max={me.plan.ai} size={64} label={String(Math.max(0, me.plan.ai - me.aiUsed))} sub="left" dark />
          <div className="min-w-0"><p className="text-xs font-semibold text-white/55">AI credits this month</p><p className="truncate font-display text-sm font-bold text-white">{me.plan.name} plan</p></div>
        </div>
        {isOwner && <Link href="/plan" onClick={onNavigate} className="mt-3 flex items-center justify-center gap-1.5 rounded-lg bg-white/10 py-2 text-[13px] font-bold text-white transition-colors hover:bg-white/20">Manage plan <ArrowRight size={14} /></Link>}
      </div> : <div className="m-3 rounded-2xl bg-white/[0.07] p-4 text-sm font-semibold text-white/80 ring-1 ring-white/10"><ShieldCheck size={20} className="mb-2 text-lilac" />Platform super admin. You can see and switch everything.</div>}
    </div>
  );
}

function WorkspaceSwitcher() {
  const { me, ws, setWs, canManage, toast, fail, refresh, isSuper } = useApp(); const [open, setOpen] = useState(false); const [add, setAdd] = useState(false); const [name, setName] = useState(""); const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const c = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); }; document.addEventListener("mousedown", c); return () => document.removeEventListener("mousedown", c); }, []);
  if (!me || !ws || isSuper) return null;
  async function create() {
    if (!name.trim()) return; setBusy(true);
    try { const r = await api<{ id: number }>("/workspaces", { method: "POST", body: { name } }); await refresh(); setWs(r.id); setAdd(false); setName(""); toast("Client workspace added"); } catch (e) { fail(e); } finally { setBusy(false); }
  }
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-haspopup="listbox" className="flex items-center gap-2.5 rounded-xl border border-line bg-white py-1.5 pl-1.5 pr-3 text-left shadow-sm transition-colors hover:border-primary-200">
        <Avatar name={ws.name} size={32} />
        <span className="hidden max-w-[11rem] sm:block"><span className="block text-[11px] font-semibold leading-none text-ink-3">Client workspace</span><span className="block truncate text-sm font-bold leading-tight">{ws.name}</span></span>
        <ChevronDown size={16} className={cn("text-ink-3 transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div role="listbox" initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }} className="absolute left-0 top-[calc(100%+8px)] z-50 w-72 rounded-2xl bg-white p-2 shadow-2xl shadow-primary/25 ring-1 ring-line">
            <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-ink-3">{me.account?.name}</p>
            {me.workspaces.map((w) => (
              <button key={w.id} role="option" aria-selected={w.id === ws.id} onClick={() => { setWs(w.id); setOpen(false); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-primary-50">
                <Avatar name={w.name} size={30} /><span className="flex-1 truncate text-sm font-bold">{w.name}</span>{w.id === ws.id && <Check size={16} className="text-primary-600" />}
              </button>
            ))}
            {canManage && <button onClick={() => { setOpen(false); setAdd(true); }} className="mt-1 flex w-full items-center gap-3 rounded-xl border border-dashed border-primary-200 px-3 py-2.5 text-sm font-bold text-primary-700 hover:bg-primary-50"><span className="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-primary-100"><Plus size={16} /></span>Add client</button>}
          </motion.div>
        )}
      </AnimatePresence>
      <Modal open={add} onClose={() => setAdd(false)} title="Add a client workspace">
        <p className="mb-4 text-sm text-ink-2">Each client gets its own posts, inbox and brand rules. Your plan allows {me.plan?.ws} workspace{(me.plan?.ws ?? 1) > 1 ? "s" : ""} ({me.usage?.workspaces} used).</p>
        <Field label="Client or brand name"><input className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && create()} placeholder="Bloom Florist" /></Field>
        <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={() => setAdd(false)}>Cancel</Button><Button loading={busy} onClick={create}>Add client</Button></div>
      </Modal>
    </div>
  );
}

function UserMenu() {
  const { me, signOut } = useApp(); const router = useRouter(); const [open, setOpen] = useState(false); const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const c = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); }; document.addEventListener("mousedown", c); return () => document.removeEventListener("mousedown", c); }, []);
  if (!me) return null;
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((v) => !v)} aria-label="Account menu" aria-expanded={open} className="rounded-full ring-2 ring-transparent transition-all hover:ring-primary-200"><Avatar name={me.user.name} size={38} /></button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} className="absolute right-0 top-[calc(100%+8px)] z-50 w-64 rounded-2xl bg-white p-2 shadow-2xl shadow-primary/25 ring-1 ring-line">
            <div className="flex items-center gap-3 p-3"><Avatar name={me.user.name} size={40} /><div className="min-w-0"><p className="truncate text-sm font-bold">{me.user.name}</p><p className="truncate text-xs text-ink-3">{me.user.email}</p><Badge className="mt-1 capitalize">{me.role}</Badge></div></div>
            <Link href="/settings" onClick={() => setOpen(false)} className="block rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-primary-50">Settings</Link>
            <button onClick={async () => { await signOut(); router.replace("/login"); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-bad hover:bg-bad-50"><LogOut size={16} />Sign out</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Palette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter(); const items = useNav(); const { me, setWs } = useApp(); const [q, setQ] = useState(""); const [i, setI] = useState(0);
  const all = useMemo(() => [
    ...(me?.role === "superadmin" ? [] : [{ label: "New post", hint: "Action", icon: PenSquare, run: () => router.push("/compose") }, { label: "New task", hint: "Action", icon: PenSquare, run: () => router.push("/tasks") }, { label: "Plan my week with AI", hint: "Action", icon: Sparkles, run: () => router.push("/dashboard?plan=1") }]),
    ...items.map((n) => ({ label: n.label, hint: "Go to", icon: n.icon, run: () => router.push(n.href) })),
    ...(me?.workspaces ?? []).map((w) => ({ label: `Switch to ${w.name}`, hint: "Client", icon: LayoutDashboard, run: () => setWs(w.id) })),
  ], [items, me, router, setWs]);
  const list = all.filter((a) => a.label.toLowerCase().includes(q.toLowerCase()));
  useEffect(() => { setI(0); }, [q, open]); useEffect(() => { if (!open) setQ(""); }, [open]);
  const go = (n: number) => { list[n]?.run(); onClose(); };
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[160] flex items-start justify-center bg-ink/50 p-4 pt-[12vh] backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <motion.div role="dialog" aria-label="Command menu" initial={{ y: -20, scale: 0.97, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: -10, opacity: 0 }} className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center gap-3 border-b border-line px-5"><Search size={18} className="text-ink-3" /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search pages, clients and actions" className="w-full bg-transparent py-4 text-[15px] outline-none" onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setI((x) => Math.min(list.length - 1, x + 1)); } else if (e.key === "ArrowUp") { e.preventDefault(); setI((x) => Math.max(0, x - 1)); } else if (e.key === "Enter") go(i); else if (e.key === "Escape") onClose(); }} /><kbd className="rounded-md bg-primary-50 px-2 py-1 text-[11px] font-bold text-ink-3">Esc</kbd></div>
            <ul className="max-h-[50vh] overflow-y-auto p-2">
              {list.length === 0 && <li className="p-6 text-center text-sm text-ink-3">Nothing matches “{q}”.</li>}
              {list.map((a, n) => { const I = a.icon; return (
                <li key={a.label}><button onMouseEnter={() => setI(n)} onClick={() => go(n)} className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold", n === i ? "bg-primary-100 text-primary-700" : "text-ink")}><I size={17} /><span className="flex-1">{a.label}</span><span className="text-xs font-medium text-ink-3">{a.hint}</span></button></li>); })}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const [drawer, setDrawer] = useState(false); const [pal, setPal] = useState(false); const path = usePathname(); const live = useLive(); const router = useRouter();
  useEffect(() => { setDrawer(false); }, [path]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPal((v) => !v); } }; document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k); }, []);
  const { me, exitImpersonation } = useApp(); const isSuper = me?.role === "superadmin";
  const tab = isSuper ? [{ href: "/admin", label: "Overview", icon: LayoutDashboard }, { href: "/admin/accounts", label: "Accounts", icon: Building2, fab: true }, { href: "/admin/users", label: "People", icon: Users }] : [{ href: "/dashboard", label: "Today", icon: LayoutDashboard }, { href: "/calendar", label: "Calendar", icon: CalendarDays }, { href: "/compose", label: "Compose", icon: PenSquare, fab: true }, { href: "/inbox", label: "Inbox", icon: Inbox, badge: live.unanswered }] as { href: string; label: string; icon: typeof Inbox; fab?: boolean; badge?: number }[];
  return (
    <div className="min-h-dvh">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] bg-gradient-to-b from-[#241657] via-[#1b1140] to-[#120a30] lg:block"><SideContent /></aside>
      <AnimatePresence>
        {drawer && (
          <>
            <motion.div className="fixed inset-0 z-[120] bg-ink/60 backdrop-blur-sm lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />
            <motion.aside className="fixed inset-y-0 left-0 z-[130] w-[280px] bg-gradient-to-b from-[#241657] via-[#1b1140] to-[#120a30] lg:hidden" initial={{ x: -300 }} animate={{ x: 0 }} exit={{ x: -300 }} transition={{ type: "spring", stiffness: 380, damping: 36 }}>
              <button onClick={() => setDrawer(false)} aria-label="Close menu" className="absolute right-3 top-5 rounded-lg p-2 text-white/70 hover:bg-white/10"><X size={20} /></button><SideContent onNavigate={() => setDrawer(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
      <div className="lg:pl-[264px]">
        <header className="glass sticky top-0 z-30 border-b border-line">
          <div className="flex h-[68px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button onClick={() => setDrawer(true)} aria-label="Open menu" className="rounded-xl p-2 text-ink hover:bg-primary-50 lg:hidden"><Menu size={22} /></button>
            <span className="lg:hidden"><Logo size={28} /></span>
            <div className="hidden lg:block"><WorkspaceSwitcher /></div>
            <button onClick={() => setPal(true)} className="ml-auto hidden items-center gap-3 rounded-xl border border-line bg-white py-2.5 pl-4 pr-3 text-sm text-ink-3 shadow-sm transition-colors hover:border-primary-200 md:flex md:w-72"><Search size={16} />Search or jump to<span className="ml-auto flex items-center gap-1 rounded-md bg-primary-50 px-1.5 py-0.5 text-[11px] font-bold"><Command size={11} />K</span></button>
            <button onClick={() => setPal(true)} aria-label="Search" className="ml-auto rounded-xl p-2 text-ink hover:bg-primary-50 md:hidden"><Search size={20} /></button>
            <Link href={isSuper ? "/admin" : "/posts"} aria-label={`${live.pending} posts waiting for approval`} className="relative rounded-xl border border-line bg-white p-2.5 text-ink-2 shadow-sm hover:border-primary-200 hover:text-primary-600"><Bell size={19} />{live.pending > 0 && <motion.span key={live.pending} initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-peach px-1 text-[11px] font-extrabold text-ink">{live.pending}</motion.span>}</Link>
            <UserMenu />
          </div>
          <div className="px-4 pb-3 sm:px-6 lg:hidden"><WorkspaceSwitcher /></div>
        </header>
        <main id="main" className="px-4 pb-32 pt-6 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8">{children}</main>
      </div>
      <nav className="glass fixed inset-x-0 bottom-0 z-40 border-t border-line pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Quick">
        <ul className="mx-auto flex max-w-md items-end justify-around px-2 pb-2 pt-1.5">
          {tab.map((t) => { const active = path.startsWith(t.href); const I = t.icon; return (
            <li key={t.href}>
              <Link href={t.href} className={cn("relative flex flex-col items-center gap-0.5 px-4 py-1.5 text-[11px] font-bold", active ? "text-primary-600" : "text-ink-3", t.fab && "-mt-6")}>
                {t.fab ? <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#9b82ff] to-primary-600 text-white shadow-xl shadow-primary/40"><I size={24} /></span> : <I size={22} />}
                {t.label}{!!t.badge && t.badge > 0 && <span className="absolute right-2 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-peach px-1 text-[10px] font-extrabold text-ink">{t.badge}</span>}
              </Link>
            </li>); })}
          <li><button onClick={() => setDrawer(true)} className="flex flex-col items-center gap-0.5 px-4 py-1.5 text-[11px] font-bold text-ink-3"><Menu size={22} />More</button></li>
        </ul>
      </nav>
      {me?.impersonating && <div className="fixed bottom-24 left-1/2 z-[140] flex -translate-x-1/2 items-center gap-3 rounded-full bg-ink px-5 py-3 text-sm font-bold text-white shadow-2xl lg:bottom-6"><Eye size={16} className="text-lilac" />Viewing {me.user.name}&apos;s account as super admin<button onClick={async () => { await exitImpersonation(); router.replace("/admin"); }} className="rounded-full bg-white px-3 py-1 text-ink">Exit</button></div>}
      <Palette open={pal} onClose={() => setPal(false)} />
    </div>
  );
}
