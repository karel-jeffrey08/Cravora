import { deliveryTimeToDate } from "@/lib/order-engine";

export function computeEstimatedDeliveryAt(
  deliveryTime: string,
  baseDate = new Date(),
): Date {
  return deliveryTimeToDate(deliveryTime, baseDate);
}

export function formatCollectMessage(gateName: string, deliveryTime: string): string {
  const [h, m] = deliveryTime.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 || 12;
  return `Collect at ${gateName} · ${hour12}:${m.toString().padStart(2, "0")} ${period}`;
}
