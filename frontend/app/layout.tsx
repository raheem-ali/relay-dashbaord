import type { Metadata, Viewport } from "next";
import "@fontsource-variable/manrope";
import "@fontsource-variable/sora";
import "./globals.css";
import { AppProvider } from "@/lib/store";

export const metadata: Metadata = { title: { default: "Relay", template: "%s | Relay" }, description: "Relay dashboard: draft, check, approve, publish and reply for every client.", robots: { index: false } };
export const viewport: Viewport = { themeColor: "#1b1140", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning><AppProvider>{children}</AppProvider></body>
    </html>
  );
}
