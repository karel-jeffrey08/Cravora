"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card } from "@/components/ui";
import { useCart } from "@/components/cart-context";
import { formatPrice } from "@/lib/utils";

type Gate = { id: string; name: string };
type Slot = { id: string; label: string; deliveryTime: string; closed: boolean };

export default function CheckoutPage() {
  const router = useRouter();
  const { items, restaurantId, clear, totalPaise } = useCart();
  const [gates, setGates] = useState<Gate[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [gateId, setGateId] = useState("");
  const [slotId, setSlotId] = useState("");
  const [roomNote, setRoomNote] = useState("");
  const [allowRollforward, setAllowRollforward] = useState(false);
  const [otp, setOtp] = useState("");
  const [generatedOtp, setGeneratedOtp] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/delivery-points").then((r) => r.json()),
      fetch("/api/delivery-slots").then((r) => r.json()),
    ]).then(([g, s]) => {
      setGates(g);
      setSlots(s);
      setGateId(g[0]?.id ?? "");
      const open = s.find((x: Slot) => !x.closed);
      setSlotId(open?.id ?? s[0]?.id ?? "");
    });
  }, []);

  async function requestOtp() {
    const res = await fetch("/api/orders/request-otp", { method: "POST" });
    const data = await res.json();
    setGeneratedOtp(data.otp);
  }

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!restaurantId || items.length === 0) return;
    setLoading(true);
    setError("");
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        restaurantId,
        deliveryPointId: gateId,
        deliverySlotId: slotId,
        allowSlotRollforward: allowRollforward,
        roomNote,
        otp,
        items: items.map((i) => ({ menuItemId: i.menuItemId, quantity: i.quantity })),
      }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Order failed");
      return;
    }
    const order = await res.json();
    clear();
    router.push(`/orders/${order.id}`);
  }

  if (!items.length) {
    return <Card><p>Your cart is empty.</p></Card>;
  }

  return (
    <div className="mx-auto max-w-lg">
      <Card>
        <h1 className="mb-4 text-2xl font-bold">Checkout</h1>
        <ul className="mb-4 space-y-1 text-sm">
          {items.map((i) => (
            <li key={i.menuItemId} className="flex justify-between">
              <span>{i.quantity}× {i.name}</span>
              <span>{formatPrice(i.pricePaise * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <p className="mb-4 font-semibold">Total: {formatPrice(totalPaise)} · COD</p>
        <form onSubmit={placeOrder} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Delivery gate</label>
            <select className="w-full rounded-lg border px-3 py-2" value={gateId} onChange={(e) => setGateId(e.target.value)}>
              {gates.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Fixed delivery time</label>
            <select className="w-full rounded-lg border px-3 py-2" value={slotId} onChange={(e) => setSlotId(e.target.value)}>
              {slots.map((s) => (
                <option key={s.id} value={s.id} disabled={s.closed}>
                  {s.label}{s.closed ? " (closed)" : ""}
                </option>
              ))}
            </select>
          </div>
          <input className="w-full rounded-lg border px-3 py-2" placeholder="Room / block note (optional)"
            value={roomNote} onChange={(e) => setRoomNote(e.target.value)} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={allowRollforward} onChange={(e) => setAllowRollforward(e.target.checked)} />
            If my time is full, I&apos;m OK with the next delivery time (+30 min)
          </label>
          <div className="rounded-lg bg-orange-50 p-3">
            <p className="mb-2 text-sm">Order confirmation OTP</p>
            <Button type="button" variant="secondary" onClick={requestOtp}>Generate OTP</Button>
            {generatedOtp && <p className="mt-2 text-lg font-bold tracking-widest">{generatedOtp}</p>}
            <input className="mt-2 w-full rounded-lg border px-3 py-2" placeholder="Enter OTP" value={otp}
              onChange={(e) => setOtp(e.target.value)} maxLength={4} required />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Placing order..." : "Place order"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
