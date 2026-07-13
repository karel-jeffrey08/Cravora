"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Card, Badge } from "@/components/ui";
import { formatPrice } from "@/lib/utils";

type Slot = { id: string; label: string };
type Gate = { id: string; name: string };
type Order = {
  id: string;
  orderShortCode: string;
  status: string;
  roomNote: string | null;
  totalPaise: number;
  student: { name: string };
  items: { name: string; quantity: number }[];
  slaDeadlineAt: string | null;
};

type GateGroup = { gate: Gate; orders: Order[] };

const INCOMING = ["PLACED", "SLOT_CHANGE_PENDING"];
const KITCHEN = ["RESTAURANT_ACCEPTED", "PREPARING"];
const DELIVERY = ["OUT_FOR_DELIVERY", "EN_ROUTE", "ARRIVED_AT_GATE"];

export default function DashboardPage() {
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotId, setSlotId] = useState("");
  const [stage, setStage] = useState<"incoming" | "kitchen" | "delivery">("incoming");
  const [data, setData] = useState<{ slot: Slot; gates: GateGroup[] } | null>(null);

  const statusFilter =
    stage === "incoming" ? INCOMING : stage === "kitchen" ? KITCHEN : DELIVERY;

  const loadSlots = useCallback(async () => {
    const res = await fetch("/api/delivery-slots");
    const s = await res.json();
    setSlots(s);
    if (!slotId && s[0]) setSlotId(s[0].id);
  }, [slotId]);

  const loadOrders = useCallback(async () => {
    if (!slotId) return;
    const res = await fetch(
      `/api/restaurant/orders?slotId=${slotId}&status=${statusFilter.join(",")}`,
    );
    if (res.ok) setData(await res.json());
  }, [slotId, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => void loadSlots(), 0);
    return () => clearTimeout(timer);
  }, [loadSlots]);

  useEffect(() => {
    const timer = setTimeout(() => void loadOrders(), 0);
    const i = setInterval(() => void loadOrders(), 5000);
    return () => {
      clearTimeout(timer);
      clearInterval(i);
    };
  }, [loadOrders]);

  async function acceptOrder(id: string) {
    await fetch(`/api/orders/${id}/accept`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prepTimeMinutes: 15 }),
    });
    loadOrders();
  }

  async function offerNext(id: string) {
    await fetch(`/api/orders/${id}/offer-next-slot`, { method: "PATCH" });
    loadOrders();
  }

  async function rejectOrder(id: string) {
    await fetch(`/api/orders/${id}/reject`, { method: "PATCH", body: JSON.stringify({}) });
    loadOrders();
  }

  async function advance(id: string, status: string) {
    await fetch(`/api/orders/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    loadOrders();
  }

  async function bulkGate(gateId: string, action: "dispatch" | "arrived" | "complete") {
    await fetch(`/api/restaurant/gates/${gateId}/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slotId }),
    });
    loadOrders();
  }

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Restaurant Dashboard</h1>

      <div className="mb-4 flex flex-wrap gap-2">
        {slots.map((s) => (
          <Button
            key={s.id}
            variant={slotId === s.id ? "primary" : "secondary"}
            onClick={() => setSlotId(s.id)}
          >
            {s.label}
          </Button>
        ))}
      </div>

      <div className="mb-4 flex gap-2">
        {(["incoming", "kitchen", "delivery"] as const).map((s) => (
          <Button key={s} variant={stage === s ? "primary" : "secondary"} onClick={() => setStage(s)}>
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </Button>
        ))}
      </div>

      {!data ? (
        <p>Loading...</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {data.gates.map(({ gate, orders }) => (
            <div key={gate.id}>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-semibold">{data.slot.label} · {gate.name}</h2>
                <Badge>{orders.length} orders</Badge>
              </div>
              {stage === "delivery" && orders.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-1">
                  <Button variant="secondary" className="text-xs" onClick={() => bulkGate(gate.id, "dispatch")}>Dispatch batch</Button>
                  <Button variant="secondary" className="text-xs" onClick={() => bulkGate(gate.id, "arrived")}>Arrived at gate</Button>
                  <Button variant="secondary" className="text-xs" onClick={() => bulkGate(gate.id, "complete")}>Mark delivered</Button>
                </div>
              )}
              <div className="space-y-2">
                {orders.map((o) => (
                  <Card key={o.id} className="text-sm">
                    <div className="mb-1 flex justify-between">
                      <span className="font-medium">#{o.orderShortCode}</span>
                      <Badge className="text-[10px]">{o.status}</Badge>
                    </div>
                    <p>{o.student.name}</p>
                    {o.roomNote && <p className="text-gray-600">{o.roomNote}</p>}
                    <p className="text-gray-600">{o.items.map((i) => `${i.quantity}×${i.name}`).join(", ")}</p>
                    <p className="font-medium">{formatPrice(o.totalPaise)} COD</p>
                    {stage === "incoming" && o.status === "PLACED" && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        <Button className="text-xs" onClick={() => acceptOrder(o.id)}>Accept</Button>
                        <Button variant="secondary" className="text-xs" onClick={() => offerNext(o.id)}>Offer next</Button>
                        <Button variant="danger" className="text-xs" onClick={() => rejectOrder(o.id)}>Reject</Button>
                      </div>
                    )}
                    {stage === "incoming" && o.status === "SLOT_CHANGE_PENDING" && (
                      <p className="mt-1 text-xs text-orange-600">Waiting for student slot approval</p>
                    )}
                    {stage === "kitchen" && o.status === "RESTAURANT_ACCEPTED" && (
                      <Button className="mt-2 text-xs" onClick={() => advance(o.id, "PREPARING")}>Start preparing</Button>
                    )}
                    {stage === "kitchen" && o.status === "PREPARING" && (
                      <p className="mt-1 text-xs text-green-600">Ready for dispatch batch</p>
                    )}
                    {stage === "delivery" && o.status === "OUT_FOR_DELIVERY" && (
                      <Button className="mt-2 text-xs" onClick={() => advance(o.id, "EN_ROUTE")}>En route</Button>
                    )}
                    {stage === "delivery" && o.status === "EN_ROUTE" && (
                      <Button className="mt-2 text-xs" onClick={() => advance(o.id, "ARRIVED_AT_GATE")}>Arrived</Button>
                    )}
                    {stage === "delivery" && o.status === "ARRIVED_AT_GATE" && (
                      <Button className="mt-2 text-xs" onClick={() => advance(o.id, "DELIVERED")}>Delivered</Button>
                    )}
                  </Card>
                ))}
                {orders.length === 0 && <Card className="text-gray-500">No orders</Card>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
