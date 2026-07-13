import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { Card, Badge } from "@/components/ui";
import { Role } from "@prisma/client";

export default async function OrdersPage() {
  const session = await auth();
  if (!session || session.user.role !== Role.STUDENT) redirect("/login");

  const orders = await prisma.order.findMany({
    where: { studentId: session.user.id },
    include: { deliveryPoint: true, deliverySlot: true, restaurant: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">My Orders</h1>
      <div className="space-y-3">
        {orders.map((o) => (
          <Link key={o.id} href={`/orders/${o.id}`}>
            <Card className="hover:border-orange-300">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold">#{o.orderShortCode} · {o.restaurant.name}</p>
                  <p className="text-sm text-gray-600">{o.deliveryPoint.name} · {o.deliverySlot.label}</p>
                </div>
                <Badge>{o.status}</Badge>
              </div>
            </Card>
          </Link>
        ))}
        {orders.length === 0 && <Card><p className="text-gray-600">No orders yet.</p></Card>}
      </div>
    </div>
  );
}
