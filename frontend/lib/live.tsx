"use client";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useFetch } from "./hooks";
import { useApp } from "./store";
import type { Message, Post } from "./types";

interface Live { posts: Post[]; messages: Message[]; loading: boolean; reload: () => void; pending: number; unanswered: number }
const L = createContext<Live>(null as unknown as Live);
export const useLive = () => useContext(L);

/** Posts and messages of the current workspace, shared by every screen. */
export function LiveProvider({ children }: { children: ReactNode }) {
  const { ws } = useApp();
  const p = useFetch<Post[]>(ws ? `/ws/${ws.id}/posts` : null);
  const m = useFetch<Message[]>(ws ? `/ws/${ws.id}/inbox` : null);
  const value = useMemo<Live>(() => {
    const posts = p.loading && !p.data ? [] : p.data ?? []; const messages = m.data ?? [];
    return { posts, messages, loading: p.loading || m.loading, reload: () => { p.reload(); m.reload(); }, pending: posts.filter((x) => x.status === "pending").length, unanswered: messages.filter((x) => !x.reply).length };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.data, m.data, p.loading, m.loading, p.reload, m.reload]);
  return <L.Provider value={value}>{children}</L.Provider>;
}
