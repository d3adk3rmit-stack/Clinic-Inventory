"use client";

import { useEffect, useState } from "react";

interface MovementRow {
  id: string;
  type: string;
  quantityDelta: number;
  reason: string;
  createdAt: string;
  item: { sku: string; name: string; unit: string };
  batch: { batchNumber: string } | null;
  createdBy: { name: string; role: string };
}

export default function MovementsPage() {
  const [rows, setRows] = useState<MovementRow[]>([]);
  const [typeFilter, setTypeFilter] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const url = typeFilter ? `/api/movements?type=${typeFilter}` : "/api/movements";
      const res = await fetch(url);
      const data = await res.json();
      setRows(data.movements ?? []);
      setLoading(false);
    }
    load();
  }, [typeFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Stock Audit Log
          </h1>
          <p className="text-sm text-slate-600">
            Complete history of stock-in, usage, adjustments, and write-offs.
          </p>
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
        >
          <option value="">All Movement Types</option>
          <option value="STOCK_IN">Stock In</option>
          <option value="STOCK_OUT">Stock Out</option>
          <option value="ADJUSTMENT">Adjustment</option>
          <option value="EXPIRED_WRITEOFF">Expired Write-Off</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Item</th>
              <th className="px-4 py-3 font-medium">Batch</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium text-right">Delta</th>
              <th className="px-4 py-3 font-medium">Reason</th>
              <th className="px-4 py-3 font-medium">Staff</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  Loading audit log...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  No movements recorded yet.
                </td>
              </tr>
            ) : (
              rows.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {new Date(m.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{m.item.name}</div>
                    <div className="font-mono text-xs text-slate-500">{m.item.sku}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">
                    {m.batch?.batchNumber ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-slate-700">{m.type}</td>
                  <td
                    className={`px-4 py-3 text-right font-semibold ${
                      m.quantityDelta >= 0 ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {m.quantityDelta >= 0 ? `+${m.quantityDelta}` : m.quantityDelta} {m.item.unit}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{m.reason}</td>
                  <td className="px-4 py-3 text-slate-600">{m.createdBy.name}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
