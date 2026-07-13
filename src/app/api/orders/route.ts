import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { Role } from "@prisma/client";
import { createOrder } from "@/lib/order-engine/service";
import { isSlotClosed } from "@/lib/order-engine";

const schema = z.object({
  restaurantId: z.string(),
  deliveryPointId: z.string(),
  deliverySlotId: z.string(),
  allowSlotRollforward: z.boolean().default(false),
  roomNote: z.string().optional(),
  otp: z.string().length(4),
  items: z.array(
    z.object({
      menuItemId: z.string(),
      quantity: z.number().int().min(1).max(20),
    }),
  ).min(1),
});

export async function POST(req: Request) {
  const authResult = await requireAuth([Role.STUDENT]);
  if (authResult.error) return authResult.error;

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { otp, ...orderData } = parsed.data;
  const validOtp = await prisma.placementOtp.findFirst({
    where: {
      userId: authResult.session!.user.id,
      otp,
      used: false,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!validOtp) {
    return NextResponse.json({ error: "Invalid or expired OTP" }, { status: 400 });
  }

  const slot = await prisma.deliverySlot.findUnique({ where: { id: orderData.deliverySlotId } });
  if (!slot || isSlotClosed(slot.deliveryTime)) {
    return NextResponse.json({ error: "Selected slot is closed" }, { status: 400 });
  }

  await prisma.placementOtp.update({ where: { id: validOtp.id }, data: { used: true } });

  const order = await createOrder({
    studentId: authResult.session!.user.id,
    ...orderData,
  });

  return NextResponse.json(order, { status: 201 });
}

export async function GET() {
  const authResult = await requireAuth([Role.STUDENT, Role.ADMIN, Role.RESTAURANT]);
  if (authResult.error) return authResult.error;

  const where =
    authResult.session!.user.role === Role.STUDENT
      ? { studentId: authResult.session!.user.id }
      : authResult.session!.user.role === Role.RESTAURANT
        ? { restaurant: { ownerId: authResult.session!.user.id } }
        : {};

  const orders = await prisma.order.findMany({
    where,
    include: {
      deliveryPoint: true,
      deliverySlot: true,
      restaurant: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return NextResponse.json(orders);
}
