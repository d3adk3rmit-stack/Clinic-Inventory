"use client";
import { AdminOnly } from "@/components/RoleGate";

import { useEffect, useState, useCallback } from "react";
import { Plus, Search, ArrowUpDown, Archive, Trash2, X } from "lucide-react";
import { AlertBadge } from "@/components/AlertBadge";
import type { AlertStatus } from "@/lib/inventory";

interface Batch {
  id: string;
  batchNumber: string;
  quantityOnHand: number;
  expiryDate: string;
  supplierName: string;
  status: string;
}

interface ItemRow {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  reorderLevel: number;
  isArchived: boolean;
  totalOnHand: number;
  alertStatus: AlertStatus;
  expiringSoonCount: number;
  nearestExpiry: string | null;
  batches: Batch[];
}

export default function ItemsPage() {
  const [items, setItems] = useState<ItemRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [alertStatus, setAlertStatus] = useState("");
  const [expiringOnly, setExpiringOnly] = useState(false);

  const [showAdd, setShowAdd] = useState(false);
  const [moveItem, setMoveItem] = useState<ItemRow | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  // Add Item Form State
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [itemCat, setItemCat] = useState("CONSUMABLES");
  const [unit, setUnit] = useState("box");
  const [reorderLevel, setReorderLevel] = useState(10);
  const [batchNumber, setBatchNumber] = useState("");
  const [qty, setQty] = useState(20);
  const [expiryDate, setExpiryDate] = useState("2027-06-30");
  const [supplierName, setSupplierName] = useState("");

  // Movement Form State
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [moveType, setMoveType] = useState("STOCK_IN");
  const [moveQty, setMoveQty] = useState(5);
  const [moveReason, setMoveReason] = useState("");

  const loadItems = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (category) params.set("category", category);
    if (alertStatus) params.set("alertStatus", alertStatus);
    if (expiringOnly) params.set("expiringOnly", "true");

    const res = await fetch(`/api/items?${params.toString()}`);
    const data = await res.json();
    setItems(data.items ?? []);
    setLoading(false);
  }, [q, category, alertStatus, expiringOnly]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  async function handleCreateItem(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    const payload = {
      sku,
      name,
      category: itemCat,
      unit,
      reorderLevel: Number(reorderLevel),
      initialBatch: batchNumber.trim()
        ? {
            batchNumber,
            quantityOnHand: Number(qty),
            expiryDate,
            supplierName: supplierName || "General Supplier",
          }
        : undefined,
    };

    const res = await fetch("/api/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Failed to add item.");
      return;
    }

    setShowAdd(false);
    setSku("");
    setName("");
    setBatchNumber("");
    setSupplierName("");
    loadItems();
  }

  async function handleMovement(e: React.FormEvent) {
    e.preventDefault();
    if (!moveItem) return;
    setErrorMsg("");

    const res = await fetch("/api/movements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        itemId: moveItem.id,
        batchId: selectedBatchId,
        type: moveType,
        quantity: Number(moveQty),
        reason: moveReason || "Manual stock update",
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Failed to record movement.");
      return;
    }

    setMoveItem(null);
    setMoveReason("");
    setMoveQty(5);
    loadItems();
  }

  async function handleDeleteOrArchive(item: ItemRow) {
    setErrorMsg("");
    const confirmed = window.confirm(
      `Remove "${item.name}"? Items with audit history will be archived instead.`
    );
    if (!confirmed) return;

    const res = await fetch(`/api/items/${item.id}`, { method: "DELETE" });
    if (res.status === 409) {
      const archiveOk = window.confirm(
        `"${item.name}" has stock movement history and cannot be permanently deleted. Archive it instead?`
      );
      if (!archiveOk) return;
      await fetch(`/api/items/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isArchived: true }),
      });
    }
    loadItems();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Inventory &amp; Search
          </h1>
          <p className="text-sm text-slate-600">
            Add clinic supplies, filter low-stock items, and record stock movements.
          </p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-teal-700"
        >
          <Plus className="h-4 w-4" />
          Add Item
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by SKU or item name..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-teal-500"
          />
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-500"
        >
          <option value="">All Categories</option>
          <option value="PPE">PPE</option>
          <option value="CONSUMABLES">Consumables</option>
          <option value="DENTAL">Dental</option>
          <option value="DISPENSING">Dispensing</option>
        </select>

        <select
          value={alertStatus}
          onChange={(e) => setAlertStatus(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-500"
        >
          <option value="">All Statuses</option>
          <option value="OUT_OF_STOCK">Out of Stock</option>
          <option value="LOW_STOCK">Low Stock</option>
          <option value="HEALTHY">Healthy</option>
        </select>

        <label className="inline-flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={expiringOnly}
            onChange={(e) => setExpiringOnly(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-teal-600"
          />
          Expiring &le; 30d
        </label>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">SKU</th>
              <th className="px-4 py-3 font-medium">Item</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium text-right">On Hand</th>
              <th className="px-4 py-3 font-medium text-right">Reorder At</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  Loading inventory...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  No matching items found.
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{item.sku}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{item.name}</div>
                    {item.expiringSoonCount > 0 && (
                      <span className="text-xs text-indigo-600">
                        {item.expiringSoonCount} batch expiring within 30 days
                      </span>
                    )}
                  </td>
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
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        disabled={item.batches.length === 0}
                        onClick={() => {
                          setMoveItem(item);
                          setSelectedBatchId(item.batches[0]?.id ?? "");
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                      >
                        <ArrowUpDown className="h-3.5 w-3.5" />
                        Stock In/Out
                      </button>
                      <AdminOnly><button
                        onClick={() => handleDeleteOrArchive(item)}
                        title="Delete or archive item"
                        className="inline-flex items-center rounded-md border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button></AdminOnly>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add Item Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Add Clinic Item</h2>
              <button onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateItem} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="SKU (e.g. PPE-010)"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <select
                  value={itemCat}
                  onChange={(e) => setItemCat(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="PPE">PPE</option>
                  <option value="CONSUMABLES">Consumables</option>
                  <option value="DENTAL">Dental</option>
                  <option value="DISPENSING">Dispensing</option>
                </select>
              </div>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Item name"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="Unit (box, pack)"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  type="number"
                  min={0}
                  value={reorderLevel}
                  onChange={(e) => setReorderLevel(Number(e.target.value))}
                  placeholder="Reorder threshold"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="border-t border-slate-200 pt-3">
                <p className="mb-2 text-xs font-medium uppercase text-slate-500">
                  Optional Initial Batch
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    value={batchNumber}
                    onChange={(e) => setBatchNumber(e.target.value)}
                    placeholder="Lot / Batch #"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="number"
                    min={0}
                    value={qty}
                    onChange={(e) => setQty(Number(e.target.value))}
                    placeholder="Quantity"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    placeholder="Supplier name"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
                >
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock Movement Modal */}
      {moveItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                Stock Movement — {moveItem.name}
              </h2>
              <button onClick={() => setMoveItem(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleMovement} className="space-y-3">
              <select
                value={selectedBatchId}
                onChange={(e) => setSelectedBatchId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {moveItem.batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.batchNumber} ({b.quantityOnHand} {moveItem.unit} left)
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={moveType}
                  onChange={(e) => setMoveType(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="STOCK_IN">Stock In (+)</option>
                  <option value="STOCK_OUT">Stock Out (-)</option>
                  <option value="ADJUSTMENT">Adjustment (+)</option>
                  <option value="EXPIRED_WRITEOFF">Expired Write-Off (-)</option>
                </select>
                <input
                  required
                  type="number"
                  min={1}
                  value={moveQty}
                  onChange={(e) => setMoveQty(Number(e.target.value))}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <input
                required
                value={moveReason}
                onChange={(e) => setMoveReason(e.target.value)}
                placeholder="Reason (e.g. Monthly restock / Clinic Room 2)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMoveItem(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
                >
                  Record Movement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
