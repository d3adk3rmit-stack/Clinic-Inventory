import "dotenv/config";
import { PrismaClient, Category, Role, MovementType } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  const adminHash = await bcrypt.hash("Civ!Adm#94Kp2X", 10);
  const internHash = await bcrypt.hash("Civ!Int#67Mr8Q", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@civ.my" },
    update: { passwordHash: adminHash },
    create: {
      name: "Dr. Aina Rahman",
      email: "admin@civ.my",
      passwordHash: adminHash,
      role: Role.ADMIN,
    },
  });

  const pic = await prisma.user.upsert({
    where: { email: "intern@civ.my" },
    update: { passwordHash: internHash },
    create: {
      name: "Nurse Farah",
      email: "intern@civ.my",
      passwordHash: internHash,
      role: Role.CLINIC_PIC,
    },
  });

  const items = [
    {
      sku: "PPE-001",
      name: "Nitrile Gloves (Size M)",
      category: Category.PPE,
      unit: "box",
      reorderLevel: 15,
      qty: 8,
      expiryDays: 180,
      supplier: "MedSupply MY",
    },
    {
      sku: "CON-002",
      name: "Sterile Gauze Pads 10x10cm",
      category: Category.CONSUMABLES,
      unit: "pack",
      reorderLevel: 20,
      qty: 45,
      expiryDays: 365,
      supplier: "HealthCore Sdn Bhd",
    },
    {
      sku: "DEN-003",
      name: "Composite Resin A2",
      category: Category.DENTAL,
      unit: "syringe",
      reorderLevel: 10,
      qty: 4,
      expiryDays: 18,
      supplier: "DentalPro Asia",
    },
    {
      sku: "DIS-004",
      name: "Disposable Syringes 5ml",
      category: Category.DISPENSING,
      unit: "box",
      reorderLevel: 12,
      qty: 0,
      expiryDays: 240,
      supplier: "MedSupply MY",
    },
  ];

  for (const data of items) {
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + data.expiryDays);

    const item = await prisma.item.upsert({
      where: { sku: data.sku },
      update: {},
      create: {
        sku: data.sku,
        name: data.name,
        category: data.category,
        unit: data.unit,
        reorderLevel: data.reorderLevel,
        createdById: admin.id,
      },
    });

    const batch = await prisma.stockBatch.create({
      data: {
        itemId: item.id,
        batchNumber: `LOT-${data.sku}-26`,
        quantityOnHand: data.qty,
        expiryDate,
        supplierName: data.supplier,
        status: data.qty === 0 ? "DEPLETED" : "ACTIVE",
      },
    });

    await prisma.stockMovement.create({
      data: {
        itemId: item.id,
        batchId: batch.id,
        type: MovementType.STOCK_IN,
        quantityDelta: data.qty,
        reason: "Initial seed stock",
        createdById: pic.id,
      },
    });
  }

  console.log("Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
