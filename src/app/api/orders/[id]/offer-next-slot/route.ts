import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import { getOrderById, offerNextSlot } from "@/lib/order-engine/service";
import { Role } from "@prisma/client";

export async function PATCH(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const authResult = await requireAuth([Role.RESTAURANT]);
  if (authResult.error) return authResult.error;
  const { id } = await params;

  const order = await getOrderById(id);
  if (!order || order.restaurant.ownerId !== authResult.session!.user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updated = await offerNextSlot(id, authResult.session!.user.id);
  return NextResponse.json(updated);
}
