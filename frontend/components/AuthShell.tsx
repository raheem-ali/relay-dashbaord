"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import Logo from "./Logo";
import PostPreview from "./PostPreview";

export default function AuthShell({ title, sub, children, foot }: { title: string; sub: string; children: React.ReactNode; foot: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-6 py-8 sm:px-12 lg:px-16">
        <Link href="/login" className="w-fit"><Logo /></Link>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mx-auto my-auto w-full max-w-md py-10">
          <h1 className="font-display text-3xl font-bold">{title}</h1>
          <p className="mt-2 text-ink-2">{sub}</p>
          <div className="mt-8">{children}</div>
          <div className="mt-6 text-center text-sm text-ink-2">{foot}</div>
        </motion.div>
      </div>
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-[#2a1a66] via-[#1b1140] to-[#120a30] lg:block">
        <div className="orb absolute -left-24 top-10 h-96 w-96 rounded-full bg-primary/40 blur-3xl" />
        <div className="orb absolute -right-20 bottom-0 h-[28rem] w-[28rem] rounded-full bg-[#a58cff]/30 blur-3xl" style={{ animationDelay: "-6s" }} />
        <div className="relative flex h-full flex-col items-center justify-center p-12 text-white">
          <div style={{ perspective: 1400 }} className="relative h-[430px] w-[420px]">
            <motion.div initial={{ opacity: 0, rotateY: 25, y: 40 }} animate={{ opacity: 1, rotateY: -10, y: 0 }} transition={{ duration: 1, ease: "easeOut" }} className="absolute left-14 top-0 w-[270px]" style={{ transformStyle: "preserve-3d" }}>
              <div className="drift"><PostPreview network="Instagram" name="Bloom Florist" text="Our spring bouquets are in. Order before Friday for free delivery. #flowers" /></div>
            </motion.div>
            <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 }} className="drift absolute -left-4 top-24 flex items-center gap-3 rounded-2xl bg-white px-4 py-3 text-sm font-bold text-ink shadow-2xl"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-ok-50 text-ok"><Check size={16} /></span>Approved by the client</motion.div>
            <motion.div initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.8 }} className="drift absolute -right-6 bottom-16 rounded-2xl bg-white p-4 text-ink shadow-2xl" style={{ animationDelay: "-3s" }}>
              <p className="text-xs font-semibold text-ink-3">This week</p><p className="font-display text-2xl font-bold">6 posts</p><p className="text-xs font-semibold text-ok">scheduled</p>
            </motion.div>
          </div>
          <h2 className="mt-8 max-w-sm text-center font-display text-2xl font-bold">One manager. Many clients. Every post approved.</h2>
          <p className="mt-2 max-w-xs text-center text-sm text-white/60">Draft, check, approve, publish and reply from one workspace per client.</p>
        </div>
      </div>
    </div>
  );
}
