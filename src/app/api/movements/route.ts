import { getSessionUser } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { BatchStatus, MovementType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createMovementSchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const { searchParams } = new URL(req.url);
    const itemId = searchParams.get("itemId")?.trim();
    const type = searchParams.get("type")?.trim() as MovementType | undefined;

    const movements = await prisma.stockMovement.findMany({
      where: {
        ...(itemId ? { itemId } : {}),
        ...(type &&
        ["STOCK_IN", "STOCK_OUT", "ADJUSTMENT", "EXPIRED_WRITEOFF"].includes(type)
          ? { type }
          : {}),
      },
      include: {
        item: { select: { sku: true, name: true, unit: true, category: true } },
        batch: { select: { batchNumber: true, expiryDate: true } },
        createdBy: { select: { name: true, role: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json({ movements });
  } catch (error) {
    console.error("GET /api/movements error:", error);
    return NextResponse.json({ error: "Failed to load movements" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const parsed = createMovementSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { itemId, batchId, type, quantity, reason } = parsed.data;
    const isOutflow =
      type === MovementType.STOCK_OUT || type === MovementType.EXPIRED_WRITEOFF;
    const delta = isOutflow ? -quantity : quantity;

    const actor = await prisma.user.findFirst({ orderBy: { createdAt: "asc" } });
    if (!actor) {
      return NextResponse.json({ error: "No users found in database." }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const batch = await tx.stockBatch.findUnique({ where: { id: batchId } });
      if (!batch || batch.itemId !== itemId) {
        throw new Error("BATCH_NOT_FOUND");
      }

      const nextQty = batch.quantityOnHand + delta;
      if (nextQty < 0) {
        throw new Error("INSUFFICIENT_STOCK");
      }

      const nextStatus =
        type === MovementType.EXPIRED_WRITEOFF && nextQty === 0
          ? BatchStatus.EXPIRED
          : nextQty === 0
          ? BatchStatus.DEPLETED
          : BatchStatus.ACTIVE;

      const updatedBatch = await tx.stockBatch.update({
        where: { id: batchId },
        data: { quantityOnHand: nextQty, status: nextStatus },
      });

      const movement = await tx.stockMovement.create({
        data: {
          itemId,
          batchId,
          type,
          quantityDelta: delta,
          reason,
          createdById: actor.id,
        },
      });

      return { batch: updatedBatch, movement };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "BATCH_NOT_FOUND") {
        return NextResponse.json({ error: "Batch not found for item" }, { status: 404 });
      }
      if (error.message === "INSUFFICIENT_STOCK") {
        return NextResponse.json(
          { error: "Insufficient stock in selected batch" },
          { status: 409 }
        );
      }
    }
    console.error("POST /api/movements error:", error);
    return NextResponse.json({ error: "Failed to record movement" }, { status: 500 });
  }
}
