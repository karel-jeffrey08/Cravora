import { describe, it, expect } from "vitest";
import {
  canTransition,
  isSlotClosed,
  shortCodeFromId,
  deliveryTimeToDate,
} from "@/lib/order-engine";
import { OrderStatus } from "@prisma/client";
import { computeEstimatedDeliveryAt } from "@/lib/eta-engine";

describe("order-engine", () => {
  it("allows PLACED to RESTAURANT_ACCEPTED", () => {
    expect(canTransition(OrderStatus.PLACED, OrderStatus.RESTAURANT_ACCEPTED)).toBe(true);
  });

  it("blocks invalid transitions", () => {
    expect(canTransition(OrderStatus.PLACED, OrderStatus.DELIVERED)).toBe(false);
  });

  it("generates short code from id", () => {
    expect(shortCodeFromId("clxyz1234abcd")).toBe("ABCD");
  });

  it("detects slot closed within 15 min cutoff", () => {
    const now = new Date("2026-07-13T12:20:00");
    expect(isSlotClosed("12:45", now)).toBe(false);
    const late = new Date("2026-07-13T12:31:00");
    expect(isSlotClosed("12:45", late)).toBe(true);
  });

  it("computes delivery time date", () => {
    const d = deliveryTimeToDate("13:15", new Date("2026-07-13T10:00:00"));
    expect(d.getHours()).toBe(13);
    expect(d.getMinutes()).toBe(15);
  });
});

describe("eta-engine", () => {
  it("computes estimated delivery at slot time", () => {
    const eta = computeEstimatedDeliveryAt("12:45", new Date("2026-07-13T08:00:00"));
    expect(eta.getHours()).toBe(12);
    expect(eta.getMinutes()).toBe(45);
  });
});
