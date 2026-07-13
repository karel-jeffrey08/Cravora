import {
  OrderStatus,
  Role,
  type Order,
  type Prisma,
} from "@prisma/client";
import { addMinutes } from "date-fns";
import { prisma } from "@/lib/db";
import {
  SLA_MINUTES,
  SLOT_CHANGE_TIMEOUT_MINUTES,
  assertTransition,
  deliveryTimeToDate,
  shortCodeFromId,
} from "@/lib/order-engine";
import { computeEstimatedDeliveryAt } from "@/lib/eta-engine";

const orderInclude = {
  student: { select: { id: true, name: true, email: true } },
  restaurant: { select: { id: true, name: true, ownerId: true } },
  deliveryPoint: true,
  deliverySlot: true,
  proposedSlot: true,
  requestedSlot: true,
  items: true,
  events: { orderBy: { createdAt: "asc" as const } },
};

export async function logOrderEvent(
  orderId: string,
  fromStatus: OrderStatus | null,
  toStatus: OrderStatus,
  actorRole: Role,
  actorId?: string,
  message?: string,
) {
  return prisma.orderEvent.create({
    data: { orderId, fromStatus, toStatus, actorRole, actorId, message },
  });
}

export async function getOrderById(id: string) {
  return prisma.order.findUnique({ where: { id }, include: orderInclude });
}

async function transitionOrder(
  order: Order,
  toStatus: OrderStatus,
  ctx: { actorRole: Role; actorId?: string; message?: string },
  data: Prisma.OrderUncheckedUpdateInput = {},
) {
  assertTransition(order.status, toStatus);
  const updated = await prisma.order.update({
    where: { id: order.id },
    data: { status: toStatus, ...data },
    include: orderInclude,
  });
  await logOrderEvent(order.id, order.status, toStatus, ctx.actorRole, ctx.actorId, ctx.message);
  return updated;
}

export async function acceptOrder(orderId: string, prepTimeMinutes: number, actorId: string) {
  const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
  return transitionOrder(
    order,
    OrderStatus.RESTAURANT_ACCEPTED,
    { actorRole: Role.RESTAURANT, actorId, message: `Accepted with ${prepTimeMinutes} min prep` },
    { prepTimeMinutes, slaDeadlineAt: null },
  );
}

export async function rejectOrder(orderId: string, actorId: string, reason?: string) {
  const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
  return transitionOrder(
    order,
    OrderStatus.RESTAURANT_REJECTED,
    { actorRole: Role.RESTAURANT, actorId, message: reason ?? "Rejected by restaurant" },
    { cancelReason: reason ?? "RESTAURANT_REJECTED" },
  );
}

export async function offerNextSlot(orderId: string, actorId: string) {
  const order = await prisma.order.findUniqueOrThrow({
    where: { id: orderId },
    include: { deliverySlot: true },
  });

  const nextSlot = await prisma.deliverySlot.findFirst({
    where: { sortOrder: order.deliverySlot.sortOrder + 1 },
  });

  if (!nextSlot) {
    return transitionOrder(
      order,
      OrderStatus.CANCELLED,
      { actorRole: Role.RESTAURANT, actorId, message: "No later slot available" },
      { cancelReason: "NO_LATER_SLOT", proposedSlotId: null },
    );
  }

  if (order.allowSlotRollforward) {
    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        deliverySlotId: nextSlot.id,
        proposedSlotId: null,
        slotChangeDeadlineAt: null,
        estimatedDeliveryAt: computeEstimatedDeliveryAt(nextSlot.deliveryTime),
        deliveryTimeAt: deliveryTimeToDate(nextSlot.deliveryTime),
        slaDeadlineAt: addMinutes(new Date(), SLA_MINUTES),
      },
      include: orderInclude,
    });
    await logOrderEvent(
      order.id,
      order.status,
      OrderStatus.PLACED,
      Role.RESTAURANT,
      actorId,
      `Auto-approved rollforward to ${nextSlot.label}`,
    );
    return updated;
  }

  return transitionOrder(
    order,
    OrderStatus.SLOT_CHANGE_PENDING,
    { actorRole: Role.RESTAURANT, actorId, message: `Proposed ${nextSlot.label}` },
    {
      proposedSlotId: nextSlot.id,
      slotChangeDeadlineAt: addMinutes(new Date(), SLOT_CHANGE_TIMEOUT_MINUTES),
    },
  );
}

export async function approveSlotChange(orderId: string, studentId: string) {
  const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
  if (order.studentId !== studentId) throw new Error("Forbidden");
  if (order.status !== OrderStatus.SLOT_CHANGE_PENDING || !order.proposedSlotId) {
    throw new Error("No pending slot change");
  }

  const proposed = await prisma.deliverySlot.findUniqueOrThrow({
    where: { id: order.proposedSlotId },
  });

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: {
      status: OrderStatus.PLACED,
      deliverySlotId: proposed.id,
      proposedSlotId: null,
      slotChangeDeadlineAt: null,
      estimatedDeliveryAt: computeEstimatedDeliveryAt(proposed.deliveryTime),
      deliveryTimeAt: deliveryTimeToDate(proposed.deliveryTime),
      slaDeadlineAt: addMinutes(new Date(), SLA_MINUTES),
    },
    include: orderInclude,
  });

  await logOrderEvent(
    orderId,
    OrderStatus.SLOT_CHANGE_PENDING,
    OrderStatus.PLACED,
    Role.STUDENT,
    studentId,
    `Approved slot change to ${proposed.label}`,
  );
  return updated;
}

export async function declineSlotChange(orderId: string, studentId: string) {
  const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
  if (order.studentId !== studentId) throw new Error("Forbidden");
  return transitionOrder(
    order,
    OrderStatus.CANCELLED,
    { actorRole: Role.STUDENT, actorId: studentId, message: "Declined slot change" },
    { cancelReason: "SLOT_CHANGE_DECLINED", proposedSlotId: null, slotChangeDeadlineAt: null },
  );
}

export async function advanceOrderStatus(
  orderId: string,
  toStatus: OrderStatus,
  actorId: string,
  extra: Prisma.OrderUncheckedUpdateInput = {},
) {
  const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
  const data: Prisma.OrderUncheckedUpdateInput = { ...extra };
  if (toStatus === OrderStatus.ARRIVED_AT_GATE) {
    data.arrivedAtGateAt = new Date();
  }
  if (toStatus === OrderStatus.DELIVERED) {
    data.restaurantDeliveredAt = new Date();
  }
  return transitionOrder(order, toStatus, { actorRole: Role.RESTAURANT, actorId }, data);
}

export async function confirmReceipt(orderId: string, studentId: string) {
  const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
  if (order.studentId !== studentId) throw new Error("Forbidden");
  if (order.status !== OrderStatus.ARRIVED_AT_GATE) {
    throw new Error("Order not ready for receipt confirmation");
  }
  return transitionOrder(
    order,
    OrderStatus.DELIVERED,
    { actorRole: Role.STUDENT, actorId: studentId, message: "Student confirmed receipt" },
    { studentConfirmedAt: new Date() },
  );
}

export async function createOrder(input: {
  studentId: string;
  restaurantId: string;
  deliveryPointId: string;
  deliverySlotId: string;
  allowSlotRollforward: boolean;
  roomNote?: string;
  items: { menuItemId: string; quantity: number }[];
}) {
  const menuItems = await prisma.menuItem.findMany({
    where: {
      id: { in: input.items.map((i) => i.menuItemId) },
      restaurantId: input.restaurantId,
      isAvailable: true,
    },
  });

  if (menuItems.length !== input.items.length) {
    throw new Error("Invalid menu items");
  }

  const slot = await prisma.deliverySlot.findUniqueOrThrow({
    where: { id: input.deliverySlotId },
  });

  const totalPaise = input.items.reduce((sum, item) => {
    const menu = menuItems.find((m) => m.id === item.menuItemId)!;
    return sum + menu.pricePaise * item.quantity;
  }, 0);

  const order = await prisma.order.create({
    data: {
      studentId: input.studentId,
      restaurantId: input.restaurantId,
      deliveryPointId: input.deliveryPointId,
      deliverySlotId: slot.id,
      requestedSlotId: slot.id,
      allowSlotRollforward: input.allowSlotRollforward,
      roomNote: input.roomNote,
      totalPaise,
      orderShortCode: "",
      estimatedDeliveryAt: computeEstimatedDeliveryAt(slot.deliveryTime),
      deliveryTimeAt: deliveryTimeToDate(slot.deliveryTime),
      slaDeadlineAt: addMinutes(new Date(), SLA_MINUTES),
      items: {
        create: input.items.map((item) => {
          const menu = menuItems.find((m) => m.id === item.menuItemId)!;
          return {
            menuItemId: menu.id,
            name: menu.name,
            pricePaise: menu.pricePaise,
            quantity: item.quantity,
          };
        }),
      },
    },
    include: orderInclude,
  });

  const withCode = await prisma.order.update({
    where: { id: order.id },
    data: { orderShortCode: shortCodeFromId(order.id) },
    include: orderInclude,
  });

  await logOrderEvent(
    order.id,
    null,
    OrderStatus.PLACED,
    Role.STUDENT,
    input.studentId,
    "Order placed",
  );

  return withCode;
}

export async function runSlaCheck() {
  const now = new Date();
  const expired = await prisma.order.findMany({
    where: {
      status: OrderStatus.PLACED,
      slaDeadlineAt: { lt: now },
    },
  });

  for (const order of expired) {
    await transitionOrder(
      order,
      OrderStatus.CANCELLED,
      { actorRole: Role.ADMIN, message: "Restaurant SLA timeout" },
      { cancelReason: "RESTAURANT_SLA_TIMEOUT" },
    );
  }
  return expired.length;
}

export async function runSlotRollforward() {
  const now = new Date();
  const orders = await prisma.order.findMany({
    where: { status: OrderStatus.PLACED },
    include: { deliverySlot: true, restaurant: { select: { ownerId: true } } },
  });

  let count = 0;
  for (const order of orders) {
    const slotTime = deliveryTimeToDate(order.deliverySlot.deliveryTime, now);
    if (now > slotTime) {
      await offerNextSlot(order.id, order.restaurant.ownerId);
      count++;
    }
  }
  return count;
}

export async function runSlotChangeTimeout() {
  const now = new Date();
  const pending = await prisma.order.findMany({
    where: {
      status: OrderStatus.SLOT_CHANGE_PENDING,
      slotChangeDeadlineAt: { lt: now },
    },
  });

  for (const order of pending) {
    await transitionOrder(
      order,
      OrderStatus.CANCELLED,
      { actorRole: Role.ADMIN, message: "Slot change timeout" },
      { cancelReason: "SLOT_CHANGE_TIMEOUT" },
    );
  }
  return pending.length;
}

export async function runAutoComplete() {
  const cutoff = addMinutes(new Date(), -24 * 60);
  const orders = await prisma.order.findMany({
    where: {
      status: OrderStatus.ARRIVED_AT_GATE,
      arrivedAtGateAt: { lt: cutoff },
    },
  });

  for (const order of orders) {
    await transitionOrder(
      order,
      OrderStatus.DELIVERED,
      { actorRole: Role.ADMIN, message: "Auto-completed after 24h" },
      { restaurantDeliveredAt: new Date() },
    );
  }
  return orders.length;
}

export { orderInclude };
