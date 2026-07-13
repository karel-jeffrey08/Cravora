import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import { declineSlotChange } from "@/lib/order-engine/service";
import { Role } from "@prisma/client";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const authResult = await requireAuth([Role.STUDENT]);
  if (authResult.error) return authResult.error;
  const { id } = await params;

  try {
    const updated = await declineSlotChange(id, authResult.session!.user.id);
    return NextResponse.json(updated);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
