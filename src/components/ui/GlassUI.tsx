"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import { AlertTriangle, CheckCircle2, Info, X, Download, PackageOpen } from "lucide-react";

/* -------------------------------------------------------------------------- */
/* 1. Status Badges (In Stock / Low Stock / Expiring Soon / Expired)          */
/* -------------------------------------------------------------------------- */
export function getStockStatus(
  quantity: number,
  minStock: number = 10,
  expiryDate?: string | Date | null
): "expired" | "expiring" | "low" | "ok" {
  if (expiryDate) {
    const exp = new Date(expiryDate).getTime();
    const now = Date.now();
    const thirtyDays = 30 * 24 * 60 * 60 * 1000;
    if (exp < now) return "expired";
    if (exp - now <= thirtyDays) return "expiring";
  }
  if (quantity <= minStock) return "low";
  return "ok";
}

export function StatusBadge({
  status,
}: {
  status: "expired" | "expiring" | "low" | "ok";
}) {
  const styles = {
    ok: "bg-emerald-500/15 text-emerald-700 ring-emerald-500/30",
    low: "bg-amber-500/15 text-amber-800 ring-amber-500/35",
    expiring: "bg-orange-500/15 text-orange-800 ring-orange-500/35",
    expired: "bg-rose-500/15 text-rose-700 ring-rose-500/35",
  };
  const labels = {
    ok: "In Stock",
    low: "Low Stock",
    expiring: "Expiring Soon",
    expired: "Expired",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Empty State Card                                                        */
/* -------------------------------------------------------------------------- */
export function EmptyState({
  title = "No records found",
  description = "Get started by adding your first item.",
  action,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="glass-card flex flex-col items-center justify-center rounded-2xl px-6 py-14 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-500/10 text-teal-700 ring-1 ring-teal-500/20">
        <PackageOpen className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Glass Confirmation Modal                                                */
/* -------------------------------------------------------------------------- */
export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  danger = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
      />
      <div className="glass-card relative z-10 w-full max-w-md rounded-2xl p-6">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              danger
                ? "bg-rose-500/15 text-rose-600"
                : "bg-teal-500/15 text-teal-700"
            }`}
          >
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-semibold text-slate-900">{title}</h3>
            <p className="mt-1 text-sm text-slate-600">{description}</p>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-900/5"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`rounded-lg px-4 py-2 text-sm font-semibold text-white shadow-sm transition ${
              danger
                ? "bg-rose-600 hover:bg-rose-700"
                : "bg-[#0F766E] hover:bg-[#0D625B]"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Toast Notifications                                                     */
/* -------------------------------------------------------------------------- */
type Toast = { id: number; message: string; type: "success" | "error" | "info" };
const ToastContext = createContext<{
  showToast: (message: string, type?: Toast["type"]) => void;
}>({ showToast: () => {} });

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback(
    (message: string, type: Toast["type"] = "success") => {
      const id = Date.now();
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed right-4 bottom-4 z-[60] flex flex-col gap-2 print:hidden">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="glass-card flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-medium text-slate-800 shadow-lg"
          >
            {t.type === "success" && (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            )}
            {t.type === "error" && (
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
            )}
            {t.type === "info" && (
              <Info className="h-4 w-4 shrink-0 text-teal-600" />
            )}
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() =>
                setToasts((prev) => prev.filter((x) => x.id !== t.id))
              }
              className="ml-1 text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

/* -------------------------------------------------------------------------- */
/* 5. One-Click CSV Export Button                                             */
/* -------------------------------------------------------------------------- */
export function ExportCsvButton({
  data,
  filename = "clinic-inventory.csv",
  label = "Export CSV",
}: {
  data: Record<string, unknown>[];
  filename?: string;
  label?: string;
}) {
  function handleExport() {
    if (!data || data.length === 0) return;
    const headers = Object.keys(data[0]);
    const rows = data.map((row) =>
      headers
        .map((h) => {
          const val = String(row[h] ?? "").replaceAll('"', '""');
          return `"${val}"`;
        })
        .join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <button
      type="button"
      onClick={handleExport}
      disabled={!data || data.length === 0}
      className="inline-flex items-center gap-2 rounded-lg bg-[#0F766E] px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-[#0D625B] disabled:cursor-not-allowed disabled:opacity-50 print:hidden"
    >
      <Download className="h-4 w-4" />
      {label}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Print-Only Report Header                                                */
/* -------------------------------------------------------------------------- */
export function PrintHeader({
  title = "Clinic Inventory Report",
  subtitle,
}: {
  title?: string;
  subtitle?: string;
}) {
  const dateStr = new Date().toLocaleString();
  return (
    <div className="mb-6 hidden border-b border-slate-300 pb-4 print:block">
      <h1 className="text-xl font-bold text-slate-900">{title}</h1>
      <p className="mt-1 text-xs text-slate-600">
        {subtitle ? `${subtitle} • ` : ""}Generated on {dateStr}
      </p>
    </div>
  );
}
