import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import CommandPalette from "@/components/CommandPalette";
import { ToastProvider } from "@/components/ui/GlassUI";

export const metadata: Metadata = {
  title: "Clinic Inventory & Low-Stock Alert System",
  description: "Centralized clinic supply tracking, batch expiry alerts, and printable reorder reports.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen ambient-canvas text-slate-900 antialiased">
        <div className="flex min-h-screen flex-col lg:flex-row"><ToastProvider>
          <CommandPalette />
          <Navbar />
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8"><div className="mx-auto w-full max-w-[1600px]">
          {children}
          
        </div></main></ToastProvider></div>
      </body>
    </html>
  );
}
