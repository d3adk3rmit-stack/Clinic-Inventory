import { getSessionUser } from "@/lib/auth";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeItemStock } from "@/lib/inventory";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const items = await prisma.item.findMany({
      where: { isArchived: false },
      include: { batches: { orderBy: { expiryDate: "asc" } } },
      orderBy: { name: "asc" },
    });

    const enriched = items.map((item) => ({
      ...item,
      ...computeItemStock(item.batches, item.reorderLevel),
    }));

    const lowStockItems = enriched.filter((i) => i.alertStatus === "LOW_STOCK");
    const outOfStockItems = enriched.filter((i) => i.alertStatus === "OUT_OF_STOCK");
    const expiringItems = enriched.filter((i) => i.expiringSoonCount > 0);

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const monthMovements = await prisma.stockMovement.findMany({
      where: { createdAt: { gte: startOfMonth } },
      select: { type: true, quantityDelta: true },
    });

    const monthlyIn = monthMovements
      .filter((m) => m.quantityDelta > 0)
      .reduce((sum, m) => sum + m.quantityDelta, 0);

    const monthlyOut = monthMovements
      .filter((m) => m.quantityDelta < 0)
      .reduce((sum, m) => sum + Math.abs(m.quantityDelta), 0);

    return NextResponse.json({
      generatedAt: new Date().toISOString(),
      kpis: {
        totalActiveItems: enriched.length,
        healthyCount: enriched.filter((i) => i.alertStatus === "HEALTHY").length,
        lowStockCount: lowStockItems.length,
        outOfStockCount: outOfStockItems.length,
        expiringSoonCount: expiringItems.length,
        monthlyIn,
        monthlyOut,
      },
      reorderPriority: [...outOfStockItems, ...lowStockItems],
      expiringItems,
    });
  } catch (error) {
    console.error("GET /api/reports/summary error:", error);
    return NextResponse.json({ error: "Failed to generate summary" }, { status: 500 });
  }
}
