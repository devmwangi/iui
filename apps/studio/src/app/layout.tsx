import type { Metadata } from "next";
import { StudioShell } from "@/components/studio-shell";
import "./globals.css";

export const metadata: Metadata = {
  title: "IUI Studio — Intelligent UI Platform",
  description: "Control plane for configuring, deploying, and inspecting IUI assistants.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#fafafa] text-zinc-950">
        <StudioShell>{children}</StudioShell>
      </body>
    </html>
  );
}
