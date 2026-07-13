import { NextResponse } from "next/server";
import { runSlaCheck } from "@/lib/order-engine/service";

function verifyCron(req: Request) {
  const secret = req.headers.get("x-cron-secret");
  return secret === process.env.CRON_SECRET;
}

export async function POST(req: Request) {
  if (!verifyCron(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const count = await runSlaCheck();
  return NextResponse.json({ cancelled: count });
}
