"use client";
import { useEffect, useId, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { AnimatePresence, animate, motion } from "framer-motion";
import { Loader2, X, FileEdit, Clock, CalendarCheck, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import { FaXTwitter, FaLinkedinIn, FaInstagram, FaFacebookF, FaTiktok } from "react-icons/fa6";
import { cn, initials } from "@/lib/utils";
import type { Status } from "@/lib/types";

/* ---------- buttons ---------- */
const variants = {
  primary: "bg-primary text-white shadow-lg shadow-primary/30 hover:bg-primary-600 hover:shadow-primary/40",
  soft: "bg-primary-100 text-primary-700 hover:bg-primary-200",
  outline: "border border-[#ddd6f5] bg-white text-ink hover:border-primary hover:text-primary-600",
  ghost: "text-ink-2 hover:bg-primary-50 hover:text-primary-700",
  danger: "bg-bad-50 text-bad hover:bg-[#fbd5d1]",
  ok: "bg-ok text-white shadow-lg shadow-ok/25 hover:brightness-110",
};
export function Button({ variant = "primary", size = "md", loading, icon, className, children, disabled, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof variants; size?: "sm" | "md" | "lg"; loading?: boolean; icon?: ReactNode }) {
  return (
    <button disabled={disabled || loading} className={cn("inline-flex items-center justify-center gap-2 rounded-xl font-bold transition-all active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-50", size === "sm" ? "px-3 py-1.5 text-[13px]" : size === "lg" ? "px-6 py-3.5 text-base" : "px-4 py-2.5 text-sm", variants[variant], className)} {...p}>
      {loading ? <Loader2 size={16} className="animate-spin" /> : icon}{children}
    </button>
  );
}

/* ---------- surfaces ---------- */
export const Card = ({ className, children, hover, ...p }: { className?: string; children: ReactNode; hover?: boolean } & React.HTMLAttributes<HTMLDivElement>) => <div className={cn("card", hover && "card-hover", className)} {...p}>{children}</div>;
export const Skeleton = ({ className }: { className?: string }) => <div className={cn("skeleton", className)} />;

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="font-display text-2xl font-bold text-ink sm:text-[1.7rem]">{title}</h1>{subtitle && <p className="mt-1 text-sm text-ink-2">{subtitle}</p>}</div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-100 text-primary-600">{icon}</div>
      <h3 className="mt-4 font-display text-lg font-bold">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-sm text-ink-2">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* ---------- badges ---------- */
const st: Record<Status, { c: string; l: string; I: typeof Clock }> = {
  draft: { c: "bg-[#efecfa] text-[#5d5680]", l: "Draft", I: FileEdit }, pending: { c: "bg-warn-50 text-warn", l: "Pending", I: Clock },
  scheduled: { c: "bg-primary-100 text-primary-700", l: "Scheduled", I: CalendarCheck }, published: { c: "bg-ok-50 text-ok", l: "Published", I: CheckCircle2 }, rejected: { c: "bg-bad-50 text-bad", l: "Rejected", I: XCircle }, failed: { c: "bg-bad-50 text-bad", l: "Failed", I: AlertTriangle },
};
export const statusStyle = (s: Status) => st[s];
export function StatusBadge({ s }: { s: Status }) { const { c, l, I } = st[s]; return <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold", c)}><I size={12} />{l}</span>; }
export const Badge = ({ children, className }: { children: ReactNode; className?: string }) => <span className={cn("inline-flex items-center gap-1 rounded-full bg-primary-100 px-2.5 py-1 text-xs font-bold text-primary-700", className)}>{children}</span>;

const nets: Record<string, { i: ReactNode; bg: string }> = {
  X: { i: <FaXTwitter />, bg: "#0f0f10" }, LinkedIn: { i: <FaLinkedinIn />, bg: "#0a66c2" }, Facebook: { i: <FaFacebookF />, bg: "#1877f2" }, TikTok: { i: <FaTiktok />, bg: "#0f0f10" },
  Instagram: { i: <FaInstagram />, bg: "linear-gradient(45deg,#f9a03c,#e1306c 55%,#833ab4)" },
};
export function Net({ n, size = 24 }: { n: string; size?: number }) {
  const v = nets[n] ?? nets.X;
  return <span title={n} aria-label={n} className="inline-flex shrink-0 items-center justify-center rounded-lg text-white" style={{ width: size, height: size, background: v.bg, fontSize: size * 0.5 }}>{v.i}</span>;
}
export const NetStack = ({ list, size = 22 }: { list: string[]; size?: number }) => <span className="flex -space-x-1.5">{list.map((n) => <span key={n} className="rounded-lg ring-2 ring-white"><Net n={n} size={size} /></span>)}</span>;

const avc = ["from-[#9b82ff] to-[#5b3fd6]", "from-[#ffb48f] to-[#ff8fa8]", "from-[#7be0b4] to-[#3fae7c]", "from-[#ffd66b] to-[#ff9b7a]", "from-[#8fd0ff] to-[#5b8bff]"];
export function Avatar({ name, size = 36, className }: { name: string; size?: number; className?: string }) {
  const h = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % avc.length;
  return <span className={cn("inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-bold text-white", avc[h], className)} style={{ width: size, height: size, fontSize: size * 0.38 }} aria-hidden>{initials(name)}</span>;
}

/* ---------- inputs ---------- */
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="block"><span className="mb-1.5 block text-[13px] font-bold text-ink">{label}</span>{children}{hint && <span className="mt-1.5 block text-xs text-ink-3">{hint}</span>}</label>;
}
export function Toggle({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)} className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-50", on ? "bg-primary" : "bg-[#d9d3ee]")}>
      <motion.span layout transition={{ type: "spring", stiffness: 500, damping: 32 }} className={cn("absolute top-1 h-5 w-5 rounded-full bg-white shadow", on ? "right-1" : "left-1")} />
    </button>
  );
}
export function TagInput({ value, onChange, placeholder, disabled, tone = "primary" }: { value: string[]; onChange: (v: string[]) => void; placeholder: string; disabled?: boolean; tone?: "primary" | "bad" }) {
  const [v, setV] = useState("");
  const add = () => { const x = v.trim().replace(/^#/, ""); if (x && !value.includes(x)) onChange([...value, x]); setV(""); };
  return (
    <div className="rounded-xl border border-[#ddd6f5] bg-white p-2 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/15">
      <div className="flex flex-wrap gap-1.5">
        <AnimatePresence>
          {value.map((t) => (
            <motion.span key={t} initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.7, opacity: 0 }} className={cn("inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-sm font-bold", tone === "bad" ? "bg-bad-50 text-bad" : "bg-primary-100 text-primary-700")}>
              {t}{!disabled && <button type="button" aria-label={`Remove ${t}`} onClick={() => onChange(value.filter((x) => x !== t))}><X size={13} /></button>}
            </motion.span>
          ))}
        </AnimatePresence>
        {!disabled && <input value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); } else if (e.key === "Backspace" && !v && value.length) onChange(value.slice(0, -1)); }} onBlur={add} placeholder={value.length ? "" : placeholder} className="min-w-[8rem] flex-1 bg-transparent px-1.5 py-1 text-sm outline-none" aria-label={placeholder} />}
      </div>
    </div>
  );
}

/* ---------- overlays ---------- */
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k); }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[150] flex items-end justify-center bg-ink/50 p-0 backdrop-blur-sm sm:items-center sm:p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <motion.div role="dialog" aria-modal="true" aria-label={title} initial={{ y: 40, opacity: 0, scale: 0.97 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 30, opacity: 0 }} transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className={cn("max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl", wide ? "sm:max-w-2xl" : "sm:max-w-md")}>
            <div className="mb-4 flex items-center justify-between gap-4"><h2 className="font-display text-xl font-bold">{title}</h2><button onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-ink-3 hover:bg-primary-50 hover:text-ink"><X size={20} /></button></div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- motion helpers ---------- */
export function Counter({ value, format }: { value: number; format?: (n: number) => string }) {
  const [v, setV] = useState(0);
  useEffect(() => { const c = animate(0, value, { duration: 0.9, ease: "easeOut", onUpdate: (x) => setV(Math.round(x)) }); return () => c.stop(); }, [value]);
  return <>{format ? format(v) : v.toLocaleString()}</>;
}
export const Stagger = ({ children, className }: { children: ReactNode; className?: string }) => <motion.div className={className} initial="h" animate="s" variants={{ s: { transition: { staggerChildren: 0.06 } } }}>{children}</motion.div>;
export const Item = ({ children, className }: { children: ReactNode; className?: string }) => <motion.div className={className} variants={{ h: { opacity: 0, y: 16 }, s: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.2, 0.7, 0.2, 1] } } }}>{children}</motion.div>;

/* ---------- charts ---------- */
export function Ring({ value, max, size = 92, label, sub, dark }: { value: number; max: number; size?: number; label?: string; sub?: string; dark?: boolean }) {
  const gid = useId(); const r = (size - 14) / 2, c = 2 * Math.PI * r, p = Math.min(1, max ? value / max : 0);
  const hot = p > 0.9;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90"><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={dark ? "rgba(255,255,255,.14)" : "#ece8fa"} strokeWidth="9" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={hot ? "#ff8a65" : `url(#${gid})`} strokeWidth="9" strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - p) }} transition={{ duration: 1.1, ease: "easeOut" }} />
        <defs><linearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#b79bff" /><stop offset="1" stopColor="#5b3fd6" /></linearGradient></defs></svg>
      <div className={cn("absolute text-center leading-tight", dark && "text-white")}><b className="font-display text-base">{label ?? value}</b>{sub && <span className={cn("block text-[10px]", dark ? "text-white/60" : "text-ink-3")}>{sub}</span>}</div>
    </div>
  );
}

export function Spark({ data, color = "#7c5cfa" }: { data: number[]; color?: string }) {
  const w = 96, h = 32, max = Math.max(...data, 1), min = Math.min(...data, 0);
  const pts = data.map((v, i) => [(i / Math.max(1, data.length - 1)) * w, h - 3 - ((v - min) / (max - min || 1)) * (h - 8)]);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
  return <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden><motion.path d={d} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2 }} /></svg>;
}

export function AreaChart({ data, format = (n: number) => n.toLocaleString() }: { data: { label: string; value: number }[]; format?: (n: number) => string }) {
  const [hover, setHover] = useState<number | null>(null); const gid = useId();
  const W = 640, H = 230, padX = 18, top = 24, bottom = 30;
  const max = Math.max(...data.map((d) => d.value), 1) * 1.15;
  const xs = data.map((_, i) => padX + (i / Math.max(1, data.length - 1)) * (W - padX * 2));
  const ys = data.map((d) => top + (1 - d.value / max) * (H - top - bottom));
  const line = xs.map((x, i) => { if (!i) return `M${x} ${ys[i]}`; const cx = (xs[i - 1] + x) / 2; return `C${cx} ${ys[i - 1]} ${cx} ${ys[i]} ${x} ${ys[i]}`; }).join(" ");
  const area = `${line} L${xs[xs.length - 1]} ${H - bottom} L${xs[0]} ${H - bottom} Z`;
  return (
    <div className="relative" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Reach over the last seven days">
        <defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7c5cfa" stopOpacity=".35" /><stop offset="1" stopColor="#7c5cfa" stopOpacity="0" /></linearGradient></defs>
        {[0, 1, 2, 3].map((i) => <line key={i} x1={padX} x2={W - padX} y1={top + (i / 3) * (H - top - bottom)} y2={top + (i / 3) * (H - top - bottom)} stroke="#ece8fa" strokeDasharray="4 6" />)}
        <motion.path d={area} fill={`url(#${gid})`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.3 }} />
        <motion.path d={line} fill="none" stroke="#7c5cfa" strokeWidth="3.5" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.3, ease: "easeInOut" }} />
        {data.map((d, i) => (
          <g key={i} onMouseEnter={() => setHover(i)}>
            <rect x={xs[i] - 24} y={0} width={48} height={H} fill="transparent" />
            <circle cx={xs[i]} cy={ys[i]} r={hover === i ? 7 : 4.5} fill="#fff" stroke="#7c5cfa" strokeWidth="3" style={{ transition: "r .15s" }} />
            <text x={xs[i]} y={H - 8} textAnchor="middle" fontSize="12" fontWeight="600" fill={hover === i ? "#5b3fd6" : "#8f89ad"}>{d.label}</text>
          </g>
        ))}
      </svg>
      {hover !== null && <div className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-xl bg-ink px-3 py-2 text-xs font-bold text-white shadow-xl" style={{ left: `${(xs[hover] / W) * 100}%`, top: `${(ys[hover] / H) * 100 - 3}%` }}>{format(data[hover].value)}</div>}
    </div>
  );
}
