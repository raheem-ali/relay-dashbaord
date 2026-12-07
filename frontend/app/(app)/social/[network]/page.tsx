"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Button, Empty, Skeleton, PageHeader } from "@/components/ui";
import ProfileFeed from "@/components/social/ProfileFeed";
import PostModal from "@/components/PostModal";
import { useApp } from "@/lib/store";
import { useFetch } from "@/lib/hooks";
import type { Post, SocialConn } from "@/lib/types";

export default function NetworkPage() {
  const { network } = useParams<{ network: string }>(); const { ws } = useApp();
  const { data, loading, error } = useFetch<{ connection: SocialConn & { bio: string }; posts: Post[] }>(ws ? `/ws/${ws.id}/social/${network}/feed` : null);
  const [open, setOpen] = useState<Post | null>(null);
  return (
    <div>
      <Link href="/social" className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-primary-600 hover:underline"><ArrowLeft size={16} />All social accounts</Link>
      <PageHeader title={network} subtitle={`${ws?.name} as followers see it. Posts waiting to go out are marked.`} />
      {loading ? <Skeleton className="mx-auto h-96 max-w-3xl" /> : error || !data ? <div className="mx-auto max-w-lg rounded-3xl bg-white p-8 text-center shadow ring-1 ring-line"><Empty icon={<ArrowLeft size={26} />} title={error ?? "Not available"} action={<Link href="/social"><Button>Back to social accounts</Button></Link>} /></div> : <ProfileFeed conn={{ ...data.connection, network }} posts={data.posts} onOpen={(p) => !p.external && setOpen(p)} />}
      <PostModal post={open} onClose={() => setOpen(null)} />
    </div>
  );
}
