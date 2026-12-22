"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  Search,
  LayoutDashboard,
  Package,
  ClipboardList,
  BarChart3,
  CornerDownLeft,
} from "lucide-react";

const actions = [
  { href: "/", label: "Dashboard", group: "Navigate", icon: LayoutDashboard },
  { href: "/items", label: "Inventory Items", group: "Navigate", icon: Package },
  { href: "/movements", label: "Stock Audits & Movements", group: "Navigate", icon: ClipboardList },
  { href: "/reports", label: "Reports & Exports", group: "Navigate", icon: BarChart3 },
];

export default function CommandPalette() {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (pathname === "/login" || !open) return null;

  const filtered = actions.filter((a) =>
    a.label.toLowerCase().includes(query.toLowerCase())
  );

  function go(href: string) {
    setOpen(false);
    setQuery("");
    router.push(href);
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center p-4 pt-[15vh] print:hidden">
      <div
        onClick={() => setOpen(false)}
        className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
      />
      <div className="glass-card relative z-10 w-full max-w-lg overflow-hidden rounded-2xl shadow-2xl">
        <div className="flex items-center gap-3 border-b border-slate-900/10 px-4 py-3">
          <Search className="h-4 w-4 text-teal-700" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to page or search…"
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <kbd className="rounded bg-slate-900/5 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
            ESC
          </kbd>
        </div>

        <div className="max-h-72 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-slate-500">
              No matching pages.
            </p>
          ) : (
            filtered.map(({ href, label, icon: Icon }) => (
              <button
                key={href}
                type="button"
                onClick={() => go(href)}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-800 transition hover:bg-teal-500/10 hover:text-teal-900"
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 text-teal-700" />
                  {label}
                </span>
                <CornerDownLeft className="h-3.5 w-3.5 text-slate-400" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
