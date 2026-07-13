import { NextResponse } from "next/server";
import { addMinutes } from "date-fns";
import { requireAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { Role } from "@prisma/client";

function generateOtp(): string {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

export async function POST() {
  const authResult = await requireAuth([Role.STUDENT]);
  if (authResult.error) return authResult.error;

  const otp = generateOtp();
  await prisma.placementOtp.create({
    data: {
      userId: authResult.session!.user.id,
      otp,
      expiresAt: addMinutes(new Date(), 10),
    },
  });

  return NextResponse.json({ otp, message: "Use this OTP to confirm your order" });
}
