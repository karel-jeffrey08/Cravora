import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isSlotClosed } from "@/lib/order-engine";

export async function GET() {
  const slots = await prisma.deliverySlot.findMany({ orderBy: { sortOrder: "asc" } });
  const now = new Date();
  return NextResponse.json(
    slots.map((slot) => ({
      ...slot,
      closed: isSlotClosed(slot.deliveryTime, now),
    })),
  );
}
