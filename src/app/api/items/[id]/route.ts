import { requireAdminResponse } from "@/lib/rbac";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeItemStock } from "@/lib/inventory";
import { updateItemSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const item = await prisma.item.findUnique({
      where: { id },
      include: {
        batches: { orderBy: { expiryDate: "asc" } },
        movements: {
          orderBy: { createdAt: "desc" },
          take: 25,
          include: { createdBy: { select: { name: true, role: true } } },
        },
      },
    });

    if (!item) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    return NextResponse.json({
      item: { ...item, ...computeItemStock(item.batches, item.reorderLevel) },
    });
  } catch (error) {
    console.error("GET /api/items/[id] error:", error);
    return NextResponse.json({ error: "Failed to load item" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updateItemSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const updated = await prisma.item.update({
      where: { id },
      data: parsed.data,
    });

    return NextResponse.json({ item: updated });
  } catch (error) {
    console.error("PATCH /api/items/[id] error:", error);
    return NextResponse.json({ error: "Failed to update item" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const movementCount = await prisma.stockMovement.count({ where: { itemId: id } });

    if (movementCount > 0) {
      return NextResponse.json(
        {
          error:
            "This item has stock movement history and cannot be permanently deleted. Archive it instead.",
          canArchive: true,
        },
        { status: 409 }
      );
    }

    await prisma.$transaction([
      prisma.stockBatch.deleteMany({ where: { itemId: id } }),
      prisma.item.delete({ where: { id } }),
    ]);

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/items/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete item" }, { status: 500 });
  }
}
