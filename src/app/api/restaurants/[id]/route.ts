import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { RestaurantStatus } from "@prisma/client";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const restaurant = await prisma.restaurant.findFirst({
    where: { id, status: RestaurantStatus.APPROVED },
    include: { menuItems: { where: { isAvailable: true }, orderBy: { category: "asc" } } },
  });
  if (!restaurant) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(restaurant);
}
