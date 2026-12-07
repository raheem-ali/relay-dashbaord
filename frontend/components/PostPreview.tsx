import { Heart, MessageCircle, Send, Bookmark, Repeat2, ThumbsUp, Share2, Music2, Images } from "lucide-react";
import { arts } from "./Art";
import { Avatar, Net } from "./ui";
import Media from "./Media";
import { compact } from "@/lib/utils";

const artKeys = ["flower", "coffee", "plant"] as const;
export function artFor(name: string) {
  const n = name.toLowerCase();
  if (/flor|bloom|flower|rose/.test(n)) return "flower"; if (/coffee|cafe|fika|bakery|tea/.test(n)) return "coffee"; if (/plant|leaf|garden|green/.test(n)) return "plant";
  return artKeys[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 3];
}

interface Props { text: string; network: string; name: string; media?: string[]; handle?: string; when?: string; likes?: number; comments?: number; className?: string; placeholderArt?: boolean }

/** A social post drawn the way the chosen network shows it. */
export default function PostPreview({ text, network, name, media = [], handle, when = "Just now", likes, comments, className = "", placeholderArt = true }: Props) {
  const first = media[0] ?? (placeholderArt && network !== "X" ? `art:${artFor(name)}` : null);
  const body = text.trim() || "Your post will appear here as you type.";
  const more = media.length > 1 ? media.length : 0;
  const img = first && <div className="relative"><Media src={first} className={network === "TikTok" ? "aspect-[4/5] w-full" : network === "X" ? "aspect-video w-full rounded-2xl" : "aspect-square w-full"} />{more > 0 && <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[11px] font-bold text-white"><Images size={12} />{more}</span>}</div>;
  const head = (
    <div className="flex items-center gap-2.5 p-3.5">
      <Avatar name={name} size={36} />
      <div className="min-w-0 leading-tight"><p className="truncate text-[13px] font-bold text-ink">{name}{network === "X" && handle && <span className="ml-1.5 font-medium text-ink-3">{handle}</span>}</p><p className="text-[11px] text-ink-3">{network === "LinkedIn" ? `Company · ${when}` : when}</p></div>
      <span className="ml-auto"><Net n={network} size={22} /></span>
    </div>
  );
  const counts = (likes ?? 0) > 0 && <p className="px-3.5 pt-1.5 text-[12.5px] font-bold text-ink">{compact(likes!)} likes{(comments ?? 0) > 0 && <span className="font-medium text-ink-3"> · {comments} comments</span>}</p>;
  return (
    <div className={`overflow-hidden rounded-2xl bg-white shadow-xl shadow-primary/15 ring-1 ring-line ${className}`}>
      {head}
      {network === "X" || network === "LinkedIn" || network === "Facebook" ? (
        <>
          <p className="whitespace-pre-wrap break-words px-4 pb-3 text-[14px] leading-relaxed text-ink">{body}</p>
          {first && (network === "X" ? <div className="px-4 pb-3">{img}</div> : img)}
          {counts}
          <div className="flex items-center gap-6 border-t border-line px-4 py-3 text-ink-3">{network === "X" ? <><MessageCircle size={17} /><Repeat2 size={17} /><Heart size={17} /><Share2 size={17} /></> : <><ThumbsUp size={17} /><MessageCircle size={17} /><Repeat2 size={17} /><Send size={17} /></>}</div>
        </>
      ) : (
        <>
          {img}
          <div className="flex items-center gap-4 px-3.5 pt-3 text-ink">{network === "TikTok" ? <><Heart size={19} /><MessageCircle size={19} /><Music2 size={19} /></> : <><Heart size={19} /><MessageCircle size={19} /><Send size={19} /><Bookmark size={19} className="ml-auto" /></>}</div>
          {counts}
          <p className="whitespace-pre-wrap break-words px-3.5 pb-4 pt-1.5 text-[13.5px] leading-snug text-ink"><b>{(handle ?? name.split(" ")[0]).replace(/^@/, "").toLowerCase()}</b> {body}</p>
        </>
      )}
    </div>
  );
}
