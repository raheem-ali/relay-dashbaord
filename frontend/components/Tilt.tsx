"use client";
import { useState, type ReactNode } from "react";
/** 3D tilt that follows the pointer. */
export default function Tilt({ children, max = 8 }: { children: ReactNode; max?: number }) {
  const [d, setD] = useState({ x: 0, y: 0 });
  return (
    <div style={{ perspective: 1200 }} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setD({ x: ((e.clientX - r.left) / r.width - 0.5) * max * 2, y: ((e.clientY - r.top) / r.height - 0.5) * -max }); }} onPointerLeave={() => setD({ x: 0, y: 0 })}>
      <div style={{ transform: `rotateX(${d.y}deg) rotateY(${d.x}deg)`, transition: "transform .2s ease-out", transformStyle: "preserve-3d" }}>{children}</div>
    </div>
  );
}
