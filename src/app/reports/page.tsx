"use client";

import { useEffect, useState } from "react";
import { Printer } from "lucide-react";
import { AlertBadge } from "@/components/AlertBadge";
import type { AlertStatus } from "@/lib/inventory";

interface SummaryData {
  generatedAt: string;
  kpis: {
    totalActiveItems: number;
    healthyCount: number;
    lowStockCount: number;
    outOfStockCount: number;
    expiringSoonCount: number;
    monthlyIn: number;
    monthlyOut: number;
  };
  reorderPriority: {
    id: string;
    sku: string;
    name: string;
    category: string;
    unit: string;
    totalOnHand: number;
    reorderLevel: number;
    alertStatus: AlertStatus;
  }[];
  expiringItems: {
    id: string;
    sku: string;
    name: string;
    expiringSoonCount: number;
    nearestExpiry: string | null;
  }[];
}

export default function ReportsPage() {
  const [data, setData] = useState<SummaryData | null>(null);

  useEffect(() => {
    fetch("/api/reports/summary")
      .then((r) => r.json())
      .then((d) => setData(d));
  }, []);

  if (!data) {
    return <p className="py-10 text-center text-sm text-slate-500">Generating report...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Clinic Inventory Summary Report
          </h1>
          <p className="text-xs text-slate-500">
            Generated: {new Date(data.generatedAt).toLocaleString()}
          </p>
        </div>
        <button
          onClick={() => window.print()}
          className="no-print inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-teal-700"
        >
          <Printer className="h-4 w-4" />
          Print Report
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Total Active Items</p>
          <p className="mt-1 text-xl font-bold text-slate-900">{data.kpis.totalActiveItems}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Low / Out of Stock</p>
          <p className="mt-1 text-xl font-bold text-amber-600">
            {data.kpis.lowStockCount + data.kpis.outOfStockCount}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Monthly Stock In</p>
          <p className="mt-1 text-xl font-bold text-emerald-600">+{data.kpis.monthlyIn}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Monthly Stock Out</p>
          <p className="mt-1 text-xl font-bold text-rose-600">-{data.kpis.monthlyOut}</p>
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-4 py-3">
          <h2 className="text-sm font-semibold text-slate-900">Reorder Priority List</h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-2.5 font-medium">SKU</th>
              <th className="px-4 py-2.5 font-medium">Item</th>
              <th className="px-4 py-2.5 font-medium">Category</th>
              <th className="px-4 py-2.5 font-medium text-right">On Hand</th>
              <th className="px-4 py-2.5 font-medium text-right">Threshold</th>
              <th className="px-4 py-2.5 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.reorderPriority.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                  No items require restocking.
                </td>
              </tr>
            ) : (
              data.reorderPriority.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-2.5 font-mono text-xs">{item.sku}</td>
                  <td className="px-4 py-2.5 font-medium">{item.name}</td>
                  <td className="px-4 py-2.5">{item.category}</td>
                  <td className="px-4 py-2.5 text-right font-semibold">
                    {item.totalOnHand} {item.unit}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {item.reorderLevel} {item.unit}
                  </td>
                  <td className="px-4 py-2.5">
                    <AlertBadge status={item.alertStatus} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-4 py-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Near-Expiry Items (&le; 30 Days)
          </h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-2.5 font-medium">SKU</th>
              <th className="px-4 py-2.5 font-medium">Item</th>
              <th className="px-4 py-2.5 font-medium text-right">Expiring Batches</th>
              <th className="px-4 py-2.5 font-medium">Nearest Expiry</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.expiringItems.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                  No batches expiring within 30 days.
                </td>
              </tr>
            ) : (
              data.expiringItems.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-2.5 font-mono text-xs">{item.sku}</td>
                  <td className="px-4 py-2.5 font-medium">{item.name}</td>
                  <td className="px-4 py-2.5 text-right">{item.expiringSoonCount}</td>
                  <td className="px-4 py-2.5">
                    {item.nearestExpiry
                      ? new Date(item.nearestExpiry).toLocaleDateString()
                      : "—"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
