import { OrderStatus, Role } from "@prisma/client";

export const SLA_MINUTES = 3;
export const SLOT_CHANGE_TIMEOUT_MINUTES = 10;
export const SLOT_CUTOFF_MINUTES = 15;

export const TRACKER_STEPS: { status: OrderStatus; label: string }[] = [
  { status: OrderStatus.PLACED, label: "Waiting for restaurant confirmation" },
  { status: OrderStatus.SLOT_CHANGE_PENDING, label: "Slot change offered — please confirm" },
  { status: OrderStatus.RESTAURANT_ACCEPTED, label: "Order confirmed" },
  { status: OrderStatus.PREPARING, label: "Food is being prepared" },
  { status: OrderStatus.OUT_FOR_DELIVERY, label: "Handed to delivery — leaving hotel" },
  { status: OrderStatus.EN_ROUTE, label: "On the way to campus" },
  { status: OrderStatus.ARRIVED_AT_GATE, label: "Arrived at your gate" },
  { status: OrderStatus.DELIVERED, label: "Delivered" },
];

const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PLACED: [
    OrderStatus.RESTAURANT_ACCEPTED,
    OrderStatus.SLOT_CHANGE_PENDING,
    OrderStatus.RESTAURANT_REJECTED,
    OrderStatus.CANCELLED,
  ],
  SLOT_CHANGE_PENDING: [OrderStatus.PLACED, OrderStatus.CANCELLED],
  RESTAURANT_ACCEPTED: [OrderStatus.PREPARING, OrderStatus.CANCELLED],
  RESTAURANT_REJECTED: [],
  PREPARING: [OrderStatus.OUT_FOR_DELIVERY],
  OUT_FOR_DELIVERY: [OrderStatus.EN_ROUTE],
  EN_ROUTE: [OrderStatus.ARRIVED_AT_GATE],
  ARRIVED_AT_GATE: [OrderStatus.DELIVERED],
  DELIVERED: [],
  CANCELLED: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from]?.includes(to) ?? false;
}

export function assertTransition(from: OrderStatus, to: OrderStatus): void {
  if (!canTransition(from, to)) {
    throw new Error(`Invalid transition from ${from} to ${to}`);
  }
}

export function shortCodeFromId(id: string): string {
  return id.slice(-4).toUpperCase();
}

export type TransitionContext = {
  actorRole: Role;
  actorId?: string;
  message?: string;
};

export function deliveryTimeToDate(deliveryTime: string, base = new Date()): Date {
  const [hours, minutes] = deliveryTime.split(":").map(Number);
  const d = new Date(base);
  d.setHours(hours, minutes, 0, 0);
  return d;
}

export function formatDeliveryTime(deliveryTime: string): string {
  const [h, m] = deliveryTime.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 || 12;
  return `${hour12}:${m.toString().padStart(2, "0")} ${period}`;
}

export function isSlotClosed(deliveryTime: string, now = new Date()): boolean {
  const slotDate = deliveryTimeToDate(deliveryTime, now);
  const cutoff = new Date(slotDate.getTime() - SLOT_CUTOFF_MINUTES * 60 * 1000);
  return now >= cutoff;
}

export function getNextSlotSortOrder(currentSortOrder: number): number | null {
  if (currentSortOrder >= 3) return null;
  return currentSortOrder + 1;
}
