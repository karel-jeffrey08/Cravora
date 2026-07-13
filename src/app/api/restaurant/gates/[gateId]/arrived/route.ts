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
      status: { in: [OrderStatus.OUT_FOR_DELIVERY, OrderStatus.EN_ROUTE] },
      ...(slotId ? { deliverySlotId: slotId } : {}),
    },
  });

  for (const order of orders) {
    let current = order;
    while (current.status !== OrderStatus.ARRIVED_AT_GATE) {
      const next =
        current.status === OrderStatus.OUT_FOR_DELIVERY
          ? OrderStatus.EN_ROUTE
          : current.status === OrderStatus.EN_ROUTE
            ? OrderStatus.ARRIVED_AT_GATE
            : null;
      if (!next) break;
      current = await advanceOrderStatus(current.id, next, authResult.session!.user.id);
    }
  }

  return NextResponse.json({ updated: orders.length });
}
