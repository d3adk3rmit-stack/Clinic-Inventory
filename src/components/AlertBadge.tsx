import { AlertStatus } from "@/lib/inventory";

export function AlertBadge({ status }: { status: AlertStatus }) {
  const styles: Record<AlertStatus, string> = {
    HEALTHY: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    LOW_STOCK: "bg-amber-50 text-amber-800 ring-amber-200",
    OUT_OF_STOCK: "bg-rose-50 text-rose-700 ring-rose-200",
  };

  const labels: Record<AlertStatus, string> = {
    HEALTHY: "Healthy",
    LOW_STOCK: "Low Stock",
    OUT_OF_STOCK: "Out of Stock",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}
