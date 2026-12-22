import { BatchStatus } from "@prisma/client";

export type AlertStatus = "HEALTHY" | "LOW_STOCK" | "OUT_OF_STOCK";

export interface BatchLike {
  quantityOnHand: number;
  expiryDate: Date | string;
  status: BatchStatus;
}

export interface ItemStockSummary {
  totalOnHand: number;
  alertStatus: AlertStatus;
  expiringSoonCount: number;
  nearestExpiry: string | null;
}

/**
 * Computes active non-expired stock total and alert status for a clinic item.
 * Default near-expiry warning window is 30 days.
 */
export function computeItemStock(
  batches: BatchLike[],
  reorderLevel: number,
  expiringWindowDays = 30
): ItemStockSummary {
  const now = new Date();
  const warningCutoff = new Date();
  warningCutoff.setDate(now.getDate() + expiringWindowDays);

  let totalOnHand = 0;
  let expiringSoonCount = 0;
  let nearestExpiryDate: Date | null = null;

  for (const batch of batches) {
    const expiry = new Date(batch.expiryDate);
    const isExpired = expiry < now || batch.status === BatchStatus.EXPIRED;

    if (batch.status === BatchStatus.ACTIVE && !isExpired && batch.quantityOnHand > 0) {
      totalOnHand += batch.quantityOnHand;

      if (expiry <= warningCutoff) {
        expiringSoonCount += 1;
      }

      if (!nearestExpiryDate || expiry < nearestExpiryDate) {
        nearestExpiryDate = expiry;
      }
    }
  }

  let alertStatus: AlertStatus = "HEALTHY";
  if (totalOnHand <= 0) {
    alertStatus = "OUT_OF_STOCK";
  } else if (totalOnHand <= reorderLevel) {
    alertStatus = "LOW_STOCK";
  }

  return {
    totalOnHand,
    alertStatus,
    expiringSoonCount,
    nearestExpiry: nearestExpiryDate ? nearestExpiryDate.toISOString() : null,
  };
}
