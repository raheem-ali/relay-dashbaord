import { arts } from "./Art";

/** A post image. "art:flower" is a built-in illustration; anything else is an image URL. */
export default function Media({ src, className = "", alt = "" }: { src: string; className?: string; alt?: string }) {
  if (src.startsWith("art:")) {
    const A = arts[src.slice(4) as keyof typeof arts] ?? arts.flower;
    return <A className={className} />;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" className={`${className} object-cover`} />;
}
