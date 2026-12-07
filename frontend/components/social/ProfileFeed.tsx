"use client";
import { Heart, MessageCircle, Play, Images, BadgeCheck } from "lucide-react";
import Media from "../Media";
import PostPreview from "../PostPreview";
import { Avatar, Button, Net, StatusBadge } from "../ui";
import { compact, fmtDay, fmtWhen } from "@/lib/utils";
import type { Post, SocialConn } from "@/lib/types";

type Conn = Pick<SocialConn, "handle" | "name" | "followers"> & { network: string; bio?: string };
const likes = (p: Post) => p.likes ?? p.metrics?.likes ?? 0;
const when = (p: Post) => (p.status === "published" || p.external ? fmtDay(p.at ?? Date.now()) : p.status === "draft" ? "Draft, not scheduled" : `${p.status === "pending" ? "Waiting for approval" : "Scheduled"} · ${fmtWhen(p.at)}`);

function Wrapped({ p, children, onOpen }: { p: Post; children: React.ReactNode; onOpen: (p: Post) => void }) {
  return (
    <div className="relative">
      {p.status !== "published" && !p.external && <div className="absolute -top-3 left-4 z-10 shadow-lg"><StatusBadge s={p.status} /></div>}
      <button onClick={() => onOpen(p)} className="block w-full text-left transition-transform hover:-translate-y-1" aria-label="Open post">{children}</button>
    </div>
  );
}

function Tile({ p, onOpen, tall }: { p: Post; onOpen: (p: Post) => void; tall?: boolean }) {
  const src = p.media[0] ?? "art:flower";
  return (
    <button onClick={() => onOpen(p)} className={`group relative block w-full overflow-hidden bg-primary-50 ${tall ? "aspect-[3/4]" : "aspect-square"}`} aria-label="Open post">
      {p.media.length || !p.text ? <Media src={src} className="h-full w-full transition-transform duration-500 group-hover:scale-105" /> : <div className="flex h-full w-full items-center bg-gradient-to-br from-primary-100 to-primary-50 p-4 text-left text-sm font-semibold text-ink-2"><span className="line-clamp-6">{p.text}</span></div>}
      {p.media.length > 1 && <Images size={16} className="absolute right-2 top-2 text-white drop-shadow" />}
      {tall && <Play size={16} className="absolute bottom-2 left-2 fill-white text-white drop-shadow" />}
      {p.status !== "published" && !p.external && <span className="absolute left-2 top-2"><StatusBadge s={p.status} /></span>}
      <span className="absolute inset-0 flex items-center justify-center gap-5 bg-ink/45 text-sm font-bold text-white opacity-0 transition-opacity group-hover:opacity-100"><span className="flex items-center gap-1.5"><Heart size={18} className="fill-white" />{compact(likes(p))}</span><span className="flex items-center gap-1.5"><MessageCircle size={18} className="fill-white" />{p.comments ?? 0}</span></span>
    </button>
  );
}

/** A network profile and its posts, drawn like the real thing. */
export default function ProfileFeed({ conn, posts, onOpen }: { conn: Conn; posts: Post[]; onOpen: (p: Post) => void }) {
  const n = conn.network; const handle = conn.handle;
  const stat = (v: string, l: string) => <div className="text-center"><b className="block font-display text-lg">{v}</b><span className="text-xs text-ink-3">{l}</span></div>;
  const card = (p: Post) => <Wrapped key={p.id} p={p} onOpen={onOpen}><PostPreview network={n} name={conn.name} handle={handle} text={p.text} media={p.media} when={when(p)} likes={likes(p)} comments={p.comments} placeholderArt={false} /></Wrapped>;

  if (n === "Instagram" || n === "TikTok") {
    const tt = n === "TikTok";
    return (
      <div className="mx-auto max-w-4xl overflow-hidden rounded-3xl bg-white shadow-xl shadow-primary/10 ring-1 ring-line">
        <div className="flex flex-wrap items-center gap-6 p-6 sm:p-8">
          <span className={`rounded-full p-1 ${tt ? "bg-ink" : "bg-gradient-to-tr from-[#f9a03c] via-[#e1306c] to-[#833ab4]"}`}><span className="block rounded-full bg-white p-1"><Avatar name={conn.name} size={96} /></span></span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3"><h2 className="font-display text-xl font-bold">{handle.replace(/^@/, "")}</h2><BadgeCheck size={18} className="text-primary-600" /><Button size="sm" variant="soft">Following</Button><Button size="sm" variant="outline">Message</Button></div>
            <div className="mt-4 flex gap-8">{stat(String(posts.length), "posts")}{stat(compact(conn.followers), "followers")}{stat(String(120 + (conn.followers % 400)), "following")}</div>
            <p className="mt-3 text-sm"><b>{conn.name}</b><br /><span className="text-ink-2">{conn.bio || "Official page managed with Relay."}</span></p>
          </div>
        </div>
        <div className="border-t border-line"><div className={`grid gap-0.5 ${tt ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"}`}>{posts.map((p) => <Tile key={p.id} p={p} onOpen={onOpen} tall={tt} />)}</div></div>
      </div>
    );
  }
  const banner = n === "X" ? "from-[#1d1d1f] to-[#3b3b45]" : n === "LinkedIn" ? "from-[#0a66c2] to-[#7bb5ee]" : "from-[#1877f2] to-[#8bb7ff]";
  return (
    <div className="mx-auto max-w-2xl">
      <div className="overflow-hidden rounded-3xl bg-white shadow-xl shadow-primary/10 ring-1 ring-line">
        <div className={`h-36 bg-gradient-to-br ${banner}`} />
        <div className="relative px-6 pb-6"><div className="-mt-12 flex items-end justify-between"><span className="rounded-full bg-white p-1.5 shadow-lg"><Avatar name={conn.name} size={88} /></span><div className="flex gap-2 pb-2"><Net n={n} size={30} /><Button size="sm">{n === "X" ? "Follow" : n === "LinkedIn" ? "+ Follow" : "Like page"}</Button></div></div>
          <h2 className="mt-3 flex items-center gap-1.5 font-display text-xl font-bold">{conn.name}<BadgeCheck size={18} className="text-primary-600" /></h2>
          <p className="text-sm text-ink-3">{n === "X" ? handle : n === "LinkedIn" ? "Company" : "Local business"} · {compact(conn.followers)} {n === "Facebook" ? "likes" : "followers"}</p>
          <p className="mt-2 text-sm text-ink-2">{conn.bio || "Official page managed with Relay."}</p></div>
      </div>
      <div className="mt-8 space-y-7">{posts.map(card)}</div>
    </div>
  );
}
