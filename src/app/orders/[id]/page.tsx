"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Button, Card, Badge } from "@/components/ui";

type OrderEvent = {
  id: string;
  fromStatus: string | null;
  toStatus: string;
  actorRole: string;
  message: string | null;
  createdAt: string;
};

type TrackerData = {
  orderId: string;
  status: string;
  orderShortCode: string;
  gate: string;
  slot: string;
  proposedSlot: string | null;
  collectMessage: string;
  steps: { label: string; completed: boolean; active: boolean }[];
  events: OrderEvent[];
  canConfirmReceipt: boolean;
  canApproveSlotChange: boolean;
};

export default function OrderTrackerPage() {
  const { id: orderId } = useParams<{ id: string }>();
  const [data, setData] = useState<TrackerData | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/orders/${orderId}/tracker`);
    if (res.ok) setData(await res.json());
  }, [orderId]);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    const interval = setInterval(() => void load(), 5000);
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, [load]);

  async function approveSlot() {
    await fetch(`/api/orders/${orderId}/approve-slot-change`, { method: "POST" });
    load();
  }

  async function declineSlot() {
    await fetch(`/api/orders/${orderId}/decline-slot-change`, { method: "POST" });
    load();
  }

  async function confirmReceipt() {
    await fetch(`/api/orders/${orderId}/confirm-receipt`, { method: "POST" });
    load();
  }

  if (!data) return <p>Loading tracker...</p>;

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <Card>
        <div className="mb-2 flex items-center justify-between">
          <h1 className="text-xl font-bold">Order #{data.orderShortCode}</h1>
          <Badge>{data.status}</Badge>
        </div>
        <p className="text-sm text-gray-600">{data.collectMessage}</p>
        <p className="text-sm">{data.gate} · {data.slot}</p>
        <p className="mt-2 text-xs text-gray-500">Show order #{data.orderShortCode} to delivery person</p>
      </Card>

      {data.canApproveSlotChange && (
        <Card className="border-orange-300 bg-orange-50">
          <p className="mb-2 font-medium">Slot change offered</p>
          {data.proposedSlot && <p className="mb-3 text-sm">New time: {data.proposedSlot}</p>}
          <div className="flex gap-2">
            <Button onClick={approveSlot}>Yes, OK</Button>
            <Button variant="danger" onClick={declineSlot}>No, cancel</Button>
          </div>
        </Card>
      )}

      <Card>
        <h2 className="mb-3 font-semibold">Live tracker</h2>
        <ol className="space-y-3">
          {data.steps.map((step) => (
            <li key={step.label} className="flex items-start gap-3">
              <span className={`mt-1 h-3 w-3 rounded-full ${step.completed ? "bg-green-500" : step.active ? "bg-orange-500 animate-pulse" : "bg-gray-300"}`} />
              <span className={step.active ? "font-medium text-orange-700" : step.completed ? "text-gray-700" : "text-gray-400"}>
                {step.label}
              </span>
            </li>
          ))}
        </ol>
      </Card>

      {data.events && data.events.length > 0 && (
        <Card>
          <h2 className="mb-3 font-semibold">Order updates</h2>
          <ul className="space-y-3">
            {data.events.map((event) => (
              <li key={event.id} className="border-l-2 border-orange-200 pl-3 text-sm">
                <p className="font-medium text-gray-900">
                  {event.message ?? `${event.fromStatus ?? "NEW"} → ${event.toStatus}`}
                </p>
                <p className="text-xs text-gray-500">
                  {event.actorRole} · {new Date(event.createdAt).toLocaleString()}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {data.canConfirmReceipt && (
        <Button className="w-full" onClick={confirmReceipt}>I received my order</Button>
      )}

      <Link href="/orders" className="text-sm text-orange-600 hover:underline">← All orders</Link>
    </div>
  );
}
