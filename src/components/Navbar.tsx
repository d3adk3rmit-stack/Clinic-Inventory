"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  X,
  LayoutDashboard,
  Package,
  ClipboardList,
  BarChart3,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Search,
  Activity,
} from "lucide-react";

const navLinks = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/items", label: "Inventory", icon: Package },
  { href: "/movements", label: "Stock Audits", icon: ClipboardList },
  { href: "/reports", label: "Reports", icon: BarChart3 },
];

type CurrentUser = {
  email?: string;
  name?: string;
  role?: string;
};

const STORAGE_KEY = "clinic-sidebar-collapsed";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<CurrentUser | null>(null);

  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) === "true") {
        setCollapsed(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        toggleCollapsed();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (pathname === "/login") return;
    let active = true;
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setUser(data.user ?? data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }

  function openSearch() {
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true })
    );
  }

  if (pathname === "/login") return null;

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setMobileOpen(false);
    router.push("/login");
    router.refresh();
  }

  const roleLabel = user?.role
    ? user.role.toLowerCase() === "admin"
      ? "Admin"
      : "Clinic PIC"
    : "Staff";

  const userInitial = ((user?.name || user?.email || "U").replace(/^dr\.?\s+/i, "").trim().charAt(0) || "U").toUpperCase();

  return (
    <>
      {/* Mobile-only top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-white/10 bg-[#0B2228]/95 px-4 text-white backdrop-blur-md print:hidden lg:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-teal-100/80 transition hover:bg-white/10 hover:text-white"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/logo.png"
              alt="Clinic Inventory Logo"
              width={32}
              height={32}
              priority
              className="h-8 w-8 rounded-xl object-contain"
            />
            <span className="text-sm font-bold tracking-tight text-white">
              Clinic Inventory
            </span>
          </Link>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          aria-label="Sign Out"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-300 transition hover:bg-rose-500/15 hover:text-rose-200"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </header>

      {/* Mobile backdrop */}
      <div
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-[2px] transition-opacity duration-300 ease-out print:hidden lg:hidden ${
          mobileOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
      />

      {/* Persistent Desktop Sidebar + Mobile Slide-over Drawer */}
      <aside
        className={`glass-sidebar fixed inset-y-0 left-0 z-50 flex flex-col text-white shadow-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] print:hidden lg:sticky lg:top-0 lg:z-30 lg:h-screen lg:shrink-0 lg:translate-x-0 lg:shadow-none ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } ${collapsed ? "w-64 lg:w-[76px]" : "w-64"}`}
      >
        {/* Header: Brand icon + Title/Role + Collapse button */}
        <div
          className={`flex items-center px-3.5 pt-4 pb-3 ${
            collapsed ? "lg:justify-center lg:px-0" : "justify-between"
          }`}
        >
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-3 overflow-hidden ${
              collapsed ? "lg:hidden" : ""
            }`}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-400/10 ring-1 ring-teal-300/25 shadow-[0_0_16px_-4px_rgba(45,212,191,0.35)]">
              <Image
                src="/logo.png"
                alt="Clinic Inventory Logo"
                width={32} height={32} priority className="h-8 w-8 rounded-xl object-contain"
              />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold leading-tight text-white">
                Clinic
              </p>
              <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-300/80">
                <Activity className="h-3 w-3 shrink-0 text-teal-300/80" />
                Inventory System
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Minimize sidebar"}
            title={
              collapsed ? "Expand sidebar (Ctrl+B)" : "Minimize sidebar (Ctrl+B)"
            }
            className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-300 transition hover:bg-white/10 hover:text-white lg:inline-flex"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-300 transition hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search Trigger Button (matches GChat Ctrl+K pill) */}
        <div className={`px-3 pb-3 ${collapsed ? "lg:flex lg:justify-center" : ""}`}>
          <button
            type="button"
            onClick={openSearch}
            title="Search (Ctrl+K)"
            className={`group flex items-center rounded-xl border border-white/15 bg-white/5 text-sm text-slate-300 transition hover:border-teal-400/40 hover:bg-white/10 hover:text-white ${
              collapsed
                ? "w-full justify-between px-3 py-2 lg:h-10 lg:w-10 lg:justify-center lg:px-0"
                : "w-full justify-between px-3 py-2"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Search className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-teal-200" />
              <span className={collapsed ? "lg:hidden" : ""}>Search</span>
            </span>
            <kbd
              className={`rounded-md border border-white/15 bg-white/5 px-1.5 py-0.5 text-[11px] font-medium text-slate-300 ${
                collapsed ? "lg:hidden" : ""
              }`}
            >
              Ctrl K
            </kbd>
          </button>
        </div>

        {/* Divider */}
        <div className="mx-3 border-t border-white/10" />

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {!collapsed && (
            <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400/70">
              Workspace
            </p>
          )}
          {navLinks.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                className={`group relative flex items-center rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  collapsed ? "lg:justify-center lg:px-0" : "gap-3"
                } ${
                  active
                    ? "glass-nav-active text-teal-100"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className={collapsed ? "truncate lg:hidden" : "truncate"}>
                  {label}
                </span>
                {collapsed && (
                  <span className="pointer-events-none absolute left-full z-50 ml-3 hidden whitespace-nowrap rounded-xl bg-[#0B2228] px-2.5 py-1.5 text-xs font-medium text-teal-100 opacity-0 shadow-xl ring-1 ring-teal-400/30 transition-opacity duration-150 group-hover:opacity-100 lg:block">
                    {label}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* User Badge + Sign Out Footer */}
        <div className="space-y-2 border-t border-white/10 p-3">
          {user?.email && (
            <div
              title={
                collapsed
                  ? `${user.email}${roleLabel ? ` (${roleLabel})` : ""}`
                  : undefined
              }
              className={`flex items-center rounded-xl bg-white/5 px-2.5 py-2 ring-1 ring-white/10 ${
                collapsed ? "lg:justify-center lg:px-0" : "gap-2.5"
              }`}
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0F766E]/40 text-xs font-bold text-teal-200 ring-1 ring-teal-400/30">
                {userInitial}
              </div>
              <div
                className={`min-w-0 flex-1 ${collapsed ? "lg:hidden" : ""}`}
              >
                <p className="truncate text-xs font-medium text-white">
                  {user.email}
                </p>
                <span className="mt-0.5 inline-flex items-center gap-1 rounded bg-teal-400/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-teal-200">
                  <ShieldCheck className="h-2.5 w-2.5" />
                  {roleLabel}
                </span>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? "Sign Out" : undefined}
            className={`flex w-full items-center rounded-xl px-3 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-rose-500/15 hover:text-rose-200 ${
              collapsed ? "lg:justify-center lg:px-0" : "gap-3"
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span className={collapsed ? "truncate lg:hidden" : "truncate"}>
              Sign Out
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}
