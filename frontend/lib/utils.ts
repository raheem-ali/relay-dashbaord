export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
export const initials = (n: string) => n.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
const t = new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" });
const d = new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric" });
export const fmtTime = (ms: number) => t.format(ms);
export const fmtDay = (ms: number) => d.format(ms);
export const fmtWhen = (ms: number | null) => (ms ? `${fmtDay(ms)}, ${fmtTime(ms)}` : "Not scheduled");
export const startOfDay = (ms: number) => { const x = new Date(ms); x.setHours(0, 0, 0, 0); return x.getTime(); };
export const sameDay = (a: number, b: number) => startOfDay(a) === startOfDay(b);
export function timeAgo(ms: number) {
  const s = Math.max(1, Math.round((Date.now() - ms) / 1000));
  if (s < 60) return "just now"; if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`; return `${Math.round(s / 86400)}d ago`;
}
export const compact = (n: number) => new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
export const toLocalInput = (ms: number) => { const x = new Date(ms - new Date(ms).getTimezoneOffset() * 60000); return x.toISOString().slice(0, 16); };
