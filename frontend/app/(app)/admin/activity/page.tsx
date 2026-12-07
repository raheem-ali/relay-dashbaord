"use client";
import { Avatar, Card, PageHeader, Skeleton } from "@/components/ui";
import { useFetch } from "@/lib/hooks";
import { fmtWhen } from "@/lib/utils";
import type { Audit } from "@/lib/types";

export default function AdminActivity() {
  const { data, loading } = useFetch<Audit[]>("/admin/activity");
  return (
    <div>
      <PageHeader title="Platform activity" subtitle="The latest 150 actions across every account." />
      <Card className="p-6">{loading ? <Skeleton className="h-64" /> : <ul className="space-y-3.5">{data?.map((a) => <li key={a.id} className="flex flex-wrap items-center gap-3 text-sm"><Avatar name={a.user} size={34} /><span className="min-w-0 flex-1 basis-60"><b>{a.user}</b> <span className="text-ink-2">{a.action.charAt(0).toLowerCase() + a.action.slice(1)}</span></span>{a.account && <span className="rounded-md bg-primary-50 px-2 py-0.5 text-xs font-bold text-primary-700">{a.account}</span>}<span className="w-36 text-right text-xs text-ink-3">{fmtWhen(a.at)}</span></li>)}</ul>}</Card>
    </div>
  );
}
