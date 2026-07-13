import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import { getOrderById } from "@/lib/order-engine/service";
import { TRACKER_STEPS } from "@/lib/order-engine";
import { Role, OrderStatus } from "@prisma/client";
import { formatCollectMessage } from "@/lib/eta-engine";

const STATUS_ORDER = [
  OrderStatus.PLACED,
  OrderStatus.SLOT_CHANGE_PENDING,
  OrderStatus.RESTAURANT_ACCEPTED,
  OrderStatus.PREPARING,
  OrderStatus.OUT_FOR_DELIVERY,
  OrderStatus.EN_ROUTE,
  OrderStatus.ARRIVED_AT_GATE,
  OrderStatus.DELIVERED,
];

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const authResult = await requireAuth();
  if (authResult.error) return authResult.error;
  const { id } = await params;

  const order = await getOrderById(id);
  if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { user } = authResult.session!;
  const allowed =
    user.role === Role.ADMIN ||
    (user.role === Role.STUDENT && order.studentId === user.id) ||
    (user.role === Role.RESTAURANT && order.restaurant.ownerId === user.id);

  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const statusOrder = STATUS_ORDER as readonly OrderStatus[];
  const currentIndex = statusOrder.indexOf(order.status);
  const steps = TRACKER_STEPS.filter((s) => statusOrder.includes(s.status)).map((step) => {
    const idx = statusOrder.indexOf(step.status);
    return {
      ...step,
      completed: idx <= currentIndex && order.status !== OrderStatus.CANCELLED && order.status !== OrderStatus.RESTAURANT_REJECTED,
      active: step.status === order.status,
    };
  });

  return NextResponse.json({
    orderId: order.id,
    status: order.status,
    orderShortCode: order.orderShortCode,
    gate: order.deliveryPoint.name,
    slot: order.deliverySlot.label,
    proposedSlot: order.proposedSlot?.label ?? null,
    collectMessage: formatCollectMessage(order.deliveryPoint.name, order.deliverySlot.deliveryTime),
    estimatedDeliveryAt: order.estimatedDeliveryAt,
    steps,
    events: order.events,
    canConfirmReceipt: order.status === OrderStatus.ARRIVED_AT_GATE && user.role === Role.STUDENT,
    canApproveSlotChange: order.status === OrderStatus.SLOT_CHANGE_PENDING && user.role === Role.STUDENT,
  });
}
