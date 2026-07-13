import { NextResponse } from "next/server";
import { runAutoComplete } from "@/lib/order-engine/service";

function verifyCron(req: Request) {
  const secret = req.headers.get("x-cron-secret");
  return secret === process.env.CRON_SECRET;
}

export async function POST(req: Request) {
  if (!verifyCron(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const count = await runAutoComplete();
  return NextResponse.json({ completed: count });
}
