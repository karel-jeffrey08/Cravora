import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { RestaurantStatus, Role } from "@prisma/client";

export async function GET() {
  const authResult = await requireAuth([Role.ADMIN]);
  if (authResult.error) return authResult.error;

  const restaurants = await prisma.restaurant.findMany({
    include: { owner: { select: { email: true, name: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(restaurants);
}

export async function PATCH(req: Request) {
  const authResult = await requireAuth([Role.ADMIN]);
  if (authResult.error) return authResult.error;

  const body = await req.json();
  const { id, status } = body;
  if (!id || !status) {
    return NextResponse.json({ error: "id and status required" }, { status: 400 });
  }

  const updated = await prisma.restaurant.update({
    where: { id },
    data: { status: status as RestaurantStatus },
  });
  return NextResponse.json(updated);
}
