import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import { getOrderById } from "@/lib/order-engine/service";
import { Role } from "@prisma/client";
import { formatCollectMessage } from "@/lib/eta-engine";

async function canAccessOrder(
  order: NonNullable<Awaited<ReturnType<typeof getOrderById>>>,
  userId: string,
  role: Role,
) {
  if (role === Role.ADMIN) return true;
  if (role === Role.STUDENT && order.studentId === userId) return true;
  if (role === Role.RESTAURANT && order.restaurant.ownerId === userId) return true;
  return false;
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const authResult = await requireAuth();
  if (authResult.error) return authResult.error;
  const { id } = await params;

  const order = await getOrderById(id);
  if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const allowed = await canAccessOrder(order, authResult.session!.user.id, authResult.session!.user.role);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  return NextResponse.json({
    ...order,
    collectMessage: formatCollectMessage(order.deliveryPoint.name, order.deliverySlot.deliveryTime),
  });
}
