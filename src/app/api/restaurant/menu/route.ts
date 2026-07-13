import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { Role } from "@prisma/client";

const menuSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  pricePaise: z.number().int().positive(),
  category: z.string().default("Main"),
  isAvailable: z.boolean().default(true),
});

export async function GET() {
  const authResult = await requireAuth([Role.RESTAURANT]);
  if (authResult.error) return authResult.error;

  const restaurant = await prisma.restaurant.findUnique({
    where: { ownerId: authResult.session!.user.id },
    include: { menuItems: { orderBy: { category: "asc" } } },
  });
  if (!restaurant) return NextResponse.json({ error: "No restaurant" }, { status: 404 });
  return NextResponse.json(restaurant.menuItems);
}

export async function POST(req: Request) {
  const authResult = await requireAuth([Role.RESTAURANT]);
  if (authResult.error) return authResult.error;

  const restaurant = await prisma.restaurant.findUnique({
    where: { ownerId: authResult.session!.user.id },
  });
  if (!restaurant) return NextResponse.json({ error: "No restaurant" }, { status: 404 });

  const body = await req.json();
  const parsed = menuSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const item = await prisma.menuItem.create({
    data: { ...parsed.data, restaurantId: restaurant.id },
  });
  return NextResponse.json(item, { status: 201 });
}

export async function PATCH(req: Request) {
  const authResult = await requireAuth([Role.RESTAURANT]);
  if (authResult.error) return authResult.error;

  const restaurant = await prisma.restaurant.findUnique({
    where: { ownerId: authResult.session!.user.id },
  });
  if (!restaurant) return NextResponse.json({ error: "No restaurant" }, { status: 404 });

  const body = await req.json();
  const { id, ...data } = body;
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  const item = await prisma.menuItem.updateMany({
    where: { id, restaurantId: restaurant.id },
    data,
  });
  return NextResponse.json(item);
}
