import { NextResponse } from "next/server";
import { OrderStatus } from "@prisma/client";
import { requireAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { Role } from "@prisma/client";
import { groupOrdersByGate } from "@/lib/order-groups";
import { orderInclude } from "@/lib/order-engine/service";

export async function GET(req: Request) {
  const authResult = await requireAuth([Role.RESTAURANT]);
  if (authResult.error) return authResult.error;

  const restaurant = await prisma.restaurant.findUnique({
    where: { ownerId: authResult.session!.user.id },
  });
  if (!restaurant) return NextResponse.json({ error: "No restaurant" }, { status: 404 });

  const { searchParams } = new URL(req.url);
  const slotId = searchParams.get("slotId");
  const statusParam = searchParams.get("status");

  const statuses = statusParam
    ? statusParam.split(",") as OrderStatus[]
    : undefined;

  const gates = await prisma.deliveryPoint.findMany({ orderBy: { sortOrder: "asc" } });
  const slot = slotId
    ? await prisma.deliverySlot.findUnique({ where: { id: slotId } })
    : await prisma.deliverySlot.findFirst({ orderBy: { sortOrder: "asc" } });

  if (!slot) return NextResponse.json({ error: "No slots" }, { status: 404 });

  const orders = await prisma.order.findMany({
    where: {
      restaurantId: restaurant.id,
      deliverySlotId: slot.id,
      ...(statuses ? { status: { in: statuses } } : {}),
    },
    include: orderInclude,
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({
    slot,
    gates: groupOrdersByGate(orders, gates),
  });
}
