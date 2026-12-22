export const instant = false;

import Link from "next/link";
import { AlertTriangle, Package, XCircle, CalendarClock, ArrowRight, History } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { computeItemStock } from "@/lib/inventory";
import { AlertBadge } from "@/components/AlertBadge";

export default async function DashboardPage() {
  const [items, recentMovements] = await Promise.all([
    prisma.item.findMany({
      where: { isArchived: false },
      include: { batches: { orderBy: { expiryDate: "asc" } } },
      orderBy: { name: "asc" },
    }),
    prisma.stockMovement.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      include: {
        item: { select: { name: true, sku: true, unit: true } },
        createdBy: { select: { name: true } },
      },
    }),
  ]);

  const enriched = items.map((item) => ({
    ...item,
    ...computeItemStock(item.batches, item.reorderLevel),
  }));

  const outOfStock = enriched.filter((i) => i.alertStatus === "OUT_OF_STOCK");
  const lowStock = enriched.filter((i) => i.alertStatus === "LOW_STOCK");
  const expiringSoon = enriched.filter((i) => i.expiringSoonCount > 0);
  const reorderPriority = [...outOfStock, ...lowStock];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Inventory Dashboard
          </h1>
          <p className="text-sm text-slate-600">
            Live stock health, low-stock warnings, and near-expiry alerts.
          </p>
        </div>
        <Link
          href="/items"
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-teal-700"
        >
          Manage Inventory
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {reorderPriority.length > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div className="text-sm">
            <p className="font-semibold">
              {reorderPriority.length} item{reorderPriority.length > 1 ? "s" : ""} need restocking
            </p>
            <p className="text-amber-800">
              {outOfStock.length} out of stock and {lowStock.length} at or below reorder threshold.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium uppercase tracking-wide">Active Items</span>
            <Package className="h-4 w-4 text-teal-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{enriched.length}</p>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium uppercase tracking-wide">Low Stock</span>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-600">{lowStock.length}</p>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium uppercase tracking-wide">Out of Stock</span>
            <XCircle className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-rose-600">{outOfStock.length}</p>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium uppercase tracking-wide">Expiring &le; 30d</span>
            <CalendarClock className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-indigo-600">{expiringSoon.length}</p>
        </div>
      </div>

      {/* Main 2-column grid for better desktop space usage */}
      <div className="grid gap-6 xl:grid-cols-3">
        <section className="glass-card rounded-2xl xl:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 sm:px-6">
            <h2 className="text-sm font-semibold text-slate-900">Priority Reorder List</h2>
            <Link href="/reports" className="text-xs font-medium text-teal-600 hover:underline">
              View printable report &rarr;
            </Link>
          </div>

          {reorderPriority.length === 0 ? (
            <p className="px-6 py-8 text-center text-sm text-slate-500">
              All active clinic items are above their reorder threshold.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-medium sm:px-6">SKU</th>
                    <th className="px-4 py-3 font-medium">Item</th>
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 font-medium text-right">On Hand</th>
                    <th className="px-4 py-3 font-medium text-right">Reorder Level</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reorderPriority.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-xs text-slate-600 sm:px-6">
                        {item.sku}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">{item.name}</td>
                      <td className="px-4 py-3 text-slate-600">{item.category}</td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900">
                        {item.totalOnHand} {item.unit}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-600">
                        {item.reorderLevel} {item.unit}
                      </td>
                      <td className="px-4 py-3">
                        <AlertBadge status={item.alertStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="glass-card rounded-2xl">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 sm:px-5">
            <h2 className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <History className="h-4 w-4 text-teal-600" />
              Recent Activity
            </h2>
            <Link href="/movements" className="text-xs font-medium text-teal-600 hover:underline">
              See all &rarr;
            </Link>
          </div>
          {recentMovements.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-slate-500">
              No stock movements yet.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentMovements.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{m.item.name}</p>
                    <p className="truncate text-xs text-slate-500">
                      {m.reason} &middot; {m.createdBy.name}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-xs font-semibold ${
                      m.quantityDelta >= 0 ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {m.quantityDelta >= 0 ? `${m.quantityDelta === 0 ? "0" : `+${m.quantityDelta}`}` : m.quantityDelta} {m.item.unit}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Near-Expiry Watchlist */}
      <section className="glass-card rounded-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 sm:px-6">
          <h2 className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
            <CalendarClock className="h-4 w-4 text-indigo-500" />
            Expiring Within 30 Days
          </h2>
          <Link href="/items" className="text-xs font-medium text-teal-600 hover:underline">
            Inspect batches &rarr;
          </Link>
        </div>
        {expiringSoon.length === 0 ? (
          <p className="px-6 py-6 text-center text-sm text-slate-500">
            No batches expiring in the next 30 days.
          </p>
        ) : (
          <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3 sm:px-6">
            {expiringSoon.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-lg border border-indigo-100 bg-indigo-50/60 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{item.name}</p>
                  <p className="font-mono text-xs text-slate-500">{item.sku}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold text-indigo-700">
                    {item.nearestExpiry ? new Date(item.nearestExpiry).toLocaleDateString() : "—"}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {item.expiringSoonCount} batch{item.expiringSoonCount > 1 ? "es" : ""}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
