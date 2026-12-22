import { getSessionUser } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { BatchStatus, Category, MovementType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { computeItemStock, AlertStatus } from "@/lib/inventory";
import { createItemSchema } from "@/lib/validation";

const VALID_CATEGORIES = new Set<string>(Object.values(Category));

export async function GET(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim() ?? "";
    const category = searchParams.get("category")?.trim() ?? "";
    const alertStatus = searchParams.get("alertStatus")?.trim() as AlertStatus | "" | null;
    const expiringOnly = searchParams.get("expiringOnly") === "true";
    const includeArchived = searchParams.get("includeArchived") === "true";

    const where: Prisma.ItemWhereInput = {
      ...(includeArchived ? {} : { isArchived: false }),
      ...(category && VALID_CATEGORIES.has(category)
        ? { category: category as Category }
        : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { sku: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const items = await prisma.item.findMany({
      where,
      include: {
        batches: {
          orderBy: { expiryDate: "asc" },
        },
        createdBy: {
          select: { id: true, name: true, role: true },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    const enriched = items
      .map((item) => {
        const summary = computeItemStock(item.batches, item.reorderLevel);
        return { ...item, ...summary };
      })
      .filter((item) => {
        if (alertStatus && item.alertStatus !== alertStatus) return false;
        if (expiringOnly && item.expiringSoonCount === 0) return false;
        return true;
      });

    return NextResponse.json({ items: enriched });
  } catch (error) {
    console.error("GET /api/items error:", error);
    return NextResponse.json({ error: "Failed to load items" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const parsed = createItemSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { sku, name, category, unit, reorderLevel, initialBatch } = parsed.data;

    const actor = await prisma.user.findFirst({ orderBy: { createdAt: "asc" } });
    if (!actor) {
      return NextResponse.json(
        { error: "No users found in database. Run seed first." },
        { status: 400 }
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      const item = await tx.item.create({
        data: {
          sku,
          name,
          category,
          unit,
          reorderLevel,
          createdById: actor.id,
        },
      });

      if (initialBatch) {
        const batch = await tx.stockBatch.create({
          data: {
            itemId: item.id,
            batchNumber: initialBatch.batchNumber,
            quantityOnHand: initialBatch.quantityOnHand,
            expiryDate: new Date(initialBatch.expiryDate),
            supplierName: initialBatch.supplierName,
            status:
              initialBatch.quantityOnHand > 0
                ? BatchStatus.ACTIVE
                : BatchStatus.DEPLETED,
          },
        });

        await tx.stockMovement.create({
          data: {
            itemId: item.id,
            batchId: batch.id,
            type: MovementType.STOCK_IN,
            quantityDelta: initialBatch.quantityOnHand,
            reason: "Initial batch on item creation",
            createdById: actor.id,
          },
        });
      }

      return item;
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json({ error: "SKU already exists" }, { status: 409 });
    }
    console.error("POST /api/items error:", error);
    return NextResponse.json({ error: "Failed to create item" }, { status: 500 });
  }
}
