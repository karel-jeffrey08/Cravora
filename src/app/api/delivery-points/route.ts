import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const points = await prisma.deliveryPoint.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json(points);
}
