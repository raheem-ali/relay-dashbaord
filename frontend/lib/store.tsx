"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, AlertCircle, Info } from "lucide-react";
import { api, setToken } from "./api";
import type { Me, Workspace } from "./types";

type Kind = "ok" | "err" | "info";
interface Ctx {
  me: Me | null; ready: boolean; ws: Workspace | null; setWs: (id: number) => void;
  signIn: (token: string) => Promise<void>; signOut: () => Promise<void>; refresh: () => Promise<void>;
  toast: (msg: string, kind?: Kind) => void; fail: (e: unknown) => void;
  canManage: boolean; isOwner: boolean; isSuper: boolean;
  impersonate: (userId: number) => Promise<void>; exitImpersonation: () => Promise<void>;
}
const C = createContext<Ctx>(null as unknown as Ctx);
export const useApp = () => useContext(C);

export function AppProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);
  const [wsId, setWsId] = useState<number | null>(null);
  const [toasts, setToasts] = useState<{ id: number; msg: string; kind: Kind }[]>([]);

  const toast = useCallback((msg: string, kind: Kind = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);
  const fail = useCallback((e: unknown) => toast(e instanceof Error ? e.message : "Something went wrong", "err"), [toast]);

  const refresh = useCallback(async () => { setMe(await api<Me>("/me")); }, []);
  useEffect(() => {
    const t = localStorage.getItem("relay.token"); const w = Number(localStorage.getItem("relay.ws")) || null; setWsId(w);
    if (!t) { setReady(true); return; }
    setToken(t);
    api<Me>("/me").then(setMe).catch(() => { setToken(null); localStorage.removeItem("relay.token"); }).finally(() => setReady(true));
  }, []);

  const signIn = useCallback(async (token: string) => { localStorage.setItem("relay.token", token); setToken(token); await refresh(); }, [refresh]);
  const signOut = useCallback(async () => { try { await api("/logout", { method: "POST" }); } catch { /* ignore */ } localStorage.removeItem("relay.token"); setToken(null); setMe(null); }, []);
  const setWs = useCallback((id: number) => { setWsId(id); localStorage.setItem("relay.ws", String(id)); }, []);
  const ws = useMemo(() => me?.workspaces.find((w) => w.id === wsId) ?? me?.workspaces[0] ?? null, [me, wsId]);

  const impersonate = useCallback(async (userId: number) => {
    const r = await api<{ token: string }>(`/admin/users/${userId}/impersonate`, { method: "POST" });
    localStorage.setItem("relay.admin.token", localStorage.getItem("relay.token") ?? "");
    localStorage.removeItem("relay.ws"); setWsId(null);
    await signIn(r.token);
  }, [signIn]);
  const exitImpersonation = useCallback(async () => {
    const back = localStorage.getItem("relay.admin.token"); localStorage.removeItem("relay.admin.token"); localStorage.removeItem("relay.ws"); setWsId(null);
    if (back) await signIn(back); else await signOut();
  }, [signIn, signOut]);

  const value: Ctx = { me, ready, ws, setWs, signIn, signOut, refresh, toast, fail, canManage: !!me && me.role !== "editor", isOwner: me?.role === "owner" || me?.role === "superadmin", isSuper: me?.role === "superadmin", impersonate, exitImpersonation };
  const icon = { ok: <CheckCircle2 size={18} className="text-ok" />, err: <AlertCircle size={18} className="text-bad" />, info: <Info size={18} className="text-primary-600" /> };
  return (
    <C.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[200] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2" aria-live="polite">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div key={t.id} layout initial={{ opacity: 0, y: 20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: 40 }} className="pointer-events-auto flex items-start gap-3 rounded-2xl bg-white p-4 text-sm font-semibold shadow-2xl shadow-primary/25 ring-1 ring-line">
              {icon[t.kind]}<span className="leading-snug">{t.msg}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </C.Provider>
  );
}
