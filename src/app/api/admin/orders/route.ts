import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { Role } from "@prisma/client";
import { groupOrdersByGate } from "@/lib/order-groups";
import { orderInclude } from "@/lib/order-engine/service";

export async function GET(req: Request) {
  const authResult = await requireAuth([Role.ADMIN]);
  if (authResult.error) return authResult.error;

  const { searchParams } = new URL(req.url);
  const slotId = searchParams.get("slotId");

  const gates = await prisma.deliveryPoint.findMany({ orderBy: { sortOrder: "asc" } });
  const slots = await prisma.deliverySlot.findMany({ orderBy: { sortOrder: "asc" } });
  const activeSlot = slotId
    ? slots.find((s) => s.id === slotId)
    : slots[0];

  const orders = await prisma.order.findMany({
    where: activeSlot ? { deliverySlotId: activeSlot.id } : {},
    include: orderInclude,
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    slots,
    activeSlot,
    gates: groupOrdersByGate(orders, gates),
    stats: {
      total: orders.length,
      delivered: orders.filter((o) => o.status === "DELIVERED").length,
    },
  });
}
