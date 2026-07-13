import { NextResponse } from "next/server";
import { OrderStatus } from "@prisma/client";
import { requireAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { Role } from "@prisma/client";
import { advanceOrderStatus } from "@/lib/order-engine/service";

async function getRestaurant(userId: string) {
  return prisma.restaurant.findUnique({ where: { ownerId: userId } });
}

async function bulkUpdateGate(
  userId: string,
  gateId: string,
  fromStatuses: OrderStatus[],
  toStatus: OrderStatus,
  slotId?: string | null,
) {
  const restaurant = await getRestaurant(userId);
  if (!restaurant) throw new Error("No restaurant");

  const orders = await prisma.order.findMany({
    where: {
      restaurantId: restaurant.id,
      deliveryPointId: gateId,
      status: { in: fromStatuses },
      ...(slotId ? { deliverySlotId: slotId } : {}),
    },
  });

  for (const order of orders) {
    await advanceOrderStatus(order.id, toStatus, userId);
  }
  return orders.length;
}

export async function POST(req: Request, { params }: { params: Promise<{ gateId: string }> }) {
  const authResult = await requireAuth([Role.RESTAURANT]);
  if (authResult.error) return authResult.error;
  const { gateId } = await params;
  const body = await req.json().catch(() => ({}));
  const slotId = body.slotId as string | undefined;

  try {
    const count = await bulkUpdateGate(
      authResult.session!.user.id,
      gateId,
      [OrderStatus.PREPARING],
      OrderStatus.OUT_FOR_DELIVERY,
      slotId,
    );
    return NextResponse.json({ updated: count });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
