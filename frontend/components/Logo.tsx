import { useId } from "react";
export default function Logo({ light = false, size = 32 }: { light?: boolean; size?: number }) {
  const id = useId();
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden><defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#a58cff" /><stop offset="1" stopColor="#5b3fd6" /></linearGradient></defs><circle cx="16" cy="16" r="16" fill={`url(#${id})`} /><path d="M9 21V11h7a3.5 3.5 0 0 1 0 7h-3.5M16 18l5 3" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>
      <span className={`font-display text-xl font-bold tracking-tight ${light ? "text-white" : "text-ink"}`}>Relay</span>
    </span>
  );
}
