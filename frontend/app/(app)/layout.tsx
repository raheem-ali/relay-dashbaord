"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import Shell from "@/components/Shell";
import Logo from "@/components/Logo";
import { useApp } from "@/lib/store";
import { LiveProvider } from "@/lib/live";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { me, ready } = useApp(); const router = useRouter(); const path = usePathname();
  const isSuper = me?.role === "superadmin"; const onAdmin = path.startsWith("/admin");
  useEffect(() => {
    if (!ready) return;
    if (!me) router.replace("/login");
    else if (isSuper && !onAdmin && path !== "/settings") router.replace("/admin");
    else if (!isSuper && onAdmin) router.replace("/dashboard");
  }, [ready, me, isSuper, onAdmin, path, router]);
  const blocked = !ready || !me || (isSuper && !onAdmin && path !== "/settings") || (!isSuper && onAdmin);
  if (blocked) return <div className="flex min-h-dvh items-center justify-center bg-canvas"><div className="animate-pulse"><Logo size={44} /></div></div>;
  return <LiveProvider><Shell>{children}</Shell></LiveProvider>;
}
