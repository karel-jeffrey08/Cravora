import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { RestaurantStatus } from "@prisma/client";

export async function GET() {
  const restaurants = await prisma.restaurant.findMany({
    where: { status: RestaurantStatus.APPROVED },
    include: {
      menuItems: { where: { isAvailable: true }, take: 3 },
    },
    orderBy: { distanceKm: "asc" },
  });
  return NextResponse.json(restaurants);
}
