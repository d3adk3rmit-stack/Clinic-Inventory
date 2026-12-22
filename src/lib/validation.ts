import { z } from "zod";

export const categoryEnum = z.enum(["PPE", "CONSUMABLES", "DENTAL", "DISPENSING"]);
export const movementTypeEnum = z.enum([
  "STOCK_IN",
  "STOCK_OUT",
  "ADJUSTMENT",
  "EXPIRED_WRITEOFF",
]);

export const createItemSchema = z.object({
  sku: z.string().trim().min(2, "SKU is required").max(32),
  name: z.string().trim().min(2, "Item name is required").max(120),
  category: categoryEnum,
  unit: z.string().trim().min(1, "Unit is required").max(30),
  reorderLevel: z.coerce.number().int().min(0, "Reorder level must be 0 or higher"),
  initialBatch: z
    .object({
      batchNumber: z.string().trim().min(1).max(60),
      quantityOnHand: z.coerce.number().int().min(0),
      expiryDate: z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
        message: "Valid expiry date is required",
      }),
      supplierName: z.string().trim().min(1).max(120),
    })
    .optional(),
});

export const updateItemSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  category: categoryEnum.optional(),
  unit: z.string().trim().min(1).max(30).optional(),
  reorderLevel: z.coerce.number().int().min(0).optional(),
  isArchived: z.boolean().optional(),
});

export const createBatchSchema = z.object({
  itemId: z.string().min(1),
  batchNumber: z.string().trim().min(1).max(60),
  quantityOnHand: z.coerce.number().int().min(1, "Quantity must be at least 1"),
  expiryDate: z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
    message: "Valid expiry date is required",
  }),
  supplierName: z.string().trim().min(1).max(120),
  reason: z.string().trim().min(2).max(200).default("New batch received"),
});

export const createMovementSchema = z.object({
  itemId: z.string().min(1),
  batchId: z.string().min(1),
  type: movementTypeEnum,
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1"),
  reason: z.string().trim().min(2, "Please provide a brief reason").max(200),
});
