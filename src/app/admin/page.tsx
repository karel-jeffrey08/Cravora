"use client";

import { useEffect, useState } from "react";
import { Button, Card, Badge } from "@/components/ui";

type Restaurant = {
  id: string;
  name: string;
  status: string;
  owner: { email: string; name: string };
};

type AdminOrders = {
  slots: { id: string; label: string }[];
  activeSlot: { id: string; label: string };
  gates: { gate: { name: string }; orders: { orderShortCode: string; status: string; student: { name: string } }[] }[];
  stats: { total: number; delivered: number };
};

export default function AdminPage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [orders, setOrders] = useState<AdminOrders | null>(null);
  const [slotId, setSlotId] = useState("");

  useEffect(() => {
    fetch("/api/admin/restaurants").then((r) => r.json()).then(setRestaurants);
  }, []);

  useEffect(() => {
    const q = slotId ? `?slotId=${slotId}` : "";
    fetch(`/api/admin/orders${q}`).then((r) => r.json()).then((data) => {
      setOrders(data);
      if (!slotId && data.activeSlot) setSlotId(data.activeSlot.id);
    });
  }, [slotId]);

  async function updateStatus(id: string, status: string) {
    await fetch("/api/admin/restaurants", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const res = await fetch("/api/admin/restaurants");
    setRestaurants(await res.json());
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="mb-4 text-2xl font-bold">Admin — SMVEC</h1>
        <h2 className="mb-2 font-semibold">Restaurants</h2>
        <div className="space-y-2">
          {restaurants.map((r) => (
            <Card key={r.id} className="flex items-center justify-between">
              <div>
                <p className="font-medium">{r.name}</p>
                <p className="text-sm text-gray-600">{r.owner.email}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge>{r.status}</Badge>
                {r.status !== "APPROVED" && (
                  <Button className="text-xs" onClick={() => updateStatus(r.id, "APPROVED")}>Approve</Button>
                )}
                {r.status === "APPROVED" && (
                  <Button variant="danger" className="text-xs" onClick={() => updateStatus(r.id, "SUSPENDED")}>Suspend</Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <h2 className="mb-2 font-semibold">Orders by time & gate</h2>
        {orders && (
          <>
            <div className="mb-3 flex flex-wrap gap-2">
              {orders.slots.map((s) => (
                <Button key={s.id} variant={slotId === s.id ? "primary" : "secondary"} onClick={() => setSlotId(s.id)}>
                  {s.label}
                </Button>
              ))}
            </div>
            <p className="mb-3 text-sm text-gray-600">
              {orders.stats.delivered}/{orders.stats.total} delivered
            </p>
            <div className="grid gap-4 lg:grid-cols-3">
              {orders.gates.map(({ gate, orders: gateOrders }) => (
                <Card key={gate.name}>
                  <h3 className="mb-2 font-medium">{gate.name} ({gateOrders.length})</h3>
                  <ul className="space-y-1 text-sm">
                    {gateOrders.map((o) => (
                      <li key={o.orderShortCode} className="flex justify-between">
                        <span>#{o.orderShortCode} {o.student.name}</span>
                        <Badge className="text-[10px]">{o.status}</Badge>
                      </li>
                    ))}
                  </ul>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>

      <Card>
        <h2 className="mb-2 font-semibold">Campus gates</h2>
        <p className="text-sm text-gray-600">Gate 1 · Gate 2 · Gate 4</p>
        <p className="text-sm text-gray-600">Delivery times: 12:45 · 1:15 · 1:45 PM</p>
      </Card>
    </div>
  );
}
