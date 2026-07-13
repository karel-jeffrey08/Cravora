import { NextResponse } from "next/server";
import { OrderStatus } from "@prisma/client";
import { requireAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { Role } from "@prisma/client";
import { advanceOrderStatus } from "@/lib/order-engine/service";

export async function POST(req: Request, { params }: { params: Promise<{ gateId: string }> }) {
  const authResult = await requireAuth([Role.RESTAURANT]);
  if (authResult.error) return authResult.error;
  const { gateId } = await params;
  const body = await req.json().catch(() => ({}));
  const slotId = body.slotId as string | undefined;

  const restaurant = await prisma.restaurant.findUnique({
    where: { ownerId: authResult.session!.user.id },
  });
  if (!restaurant) return NextResponse.json({ error: "No restaurant" }, { status: 404 });

  const orders = await prisma.order.findMany({
    where: {
      restaurantId: restaurant.id,
      deliveryPointId: gateId,
      status: OrderStatus.ARRIVED_AT_GATE,
      ...(slotId ? { deliverySlotId: slotId } : {}),
    },
  });

  for (const order of orders) {
    await advanceOrderStatus(order.id, OrderStatus.DELIVERED, authResult.session!.user.id);
  }

  return NextResponse.json({ updated: orders.length });
}
