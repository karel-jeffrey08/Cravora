import type { DeliveryPoint, DeliverySlot, Order, OrderItem, Restaurant, User } from "@prisma/client";

export type OrderWithRelations = Order & {
  student: Pick<User, "id" | "name" | "email">;
  restaurant: Pick<Restaurant, "id" | "name">;
  deliveryPoint: DeliveryPoint;
  deliverySlot: DeliverySlot;
  proposedSlot?: DeliverySlot | null;
  items: OrderItem[];
};

export type GateGroup<T extends { deliveryPointId: string }> = {
  gate: DeliveryPoint;
  orders: T[];
};

export function groupOrdersByGate<T extends { deliveryPointId: string }>(
  orders: T[],
  gates: DeliveryPoint[],
): GateGroup<T>[] {
  return gates.map((gate) => ({
    gate,
    orders: orders
      .filter((o) => o.deliveryPointId === gate.id)
      .sort((a, b) => {
        const aNote = "roomNote" in a ? String((a as { roomNote?: string }).roomNote ?? "") : "";
        const bNote = "roomNote" in b ? String((b as { roomNote?: string }).roomNote ?? "") : "";
        return aNote.localeCompare(bNote);
      }),
  }));
}

export function groupOrdersBySlot<T extends { deliverySlotId: string }>(
  orders: T[],
  slots: DeliverySlot[],
): { slot: DeliverySlot; orders: T[] }[] {
  return slots.map((slot) => ({
    slot,
    orders: orders.filter((o) => o.deliverySlotId === slot.id),
  }));
}
