import { NextResponse } from "next/server";
import { z } from "zod";
import { OrderStatus } from "@prisma/client";
import { requireAuth } from "@/lib/api-auth";
import { advanceOrderStatus, getOrderById } from "@/lib/order-engine/service";
import { Role } from "@prisma/client";

const schema = z.object({
  status: z.nativeEnum(OrderStatus),
  deliveryStaffName: z.string().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const authResult = await requireAuth([Role.RESTAURANT]);
  if (authResult.error) return authResult.error;
  const { id } = await params;

  const order = await getOrderById(id);
  if (!order || order.restaurant.ownerId !== authResult.session!.user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const updated = await advanceOrderStatus(
      id,
      parsed.data.status,
      authResult.session!.user.id,
      parsed.data.deliveryStaffName ? { deliveryStaffName: parsed.data.deliveryStaffName } : {},
    );
    return NextResponse.json(updated);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
