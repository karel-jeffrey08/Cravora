import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/api-auth";
import { acceptOrder, getOrderById } from "@/lib/order-engine/service";
import { Role } from "@prisma/client";

const schema = z.object({ prepTimeMinutes: z.number().int().min(5).max(60) });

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

  const updated = await acceptOrder(id, parsed.data.prepTimeMinutes, authResult.session!.user.id);
  return NextResponse.json(updated);
}
