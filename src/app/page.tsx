import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { Card, Badge } from "@/components/ui";
import { Role } from "@prisma/client";

export default async function HomePage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.role === Role.RESTAURANT) redirect("/dashboard");
  if (session.user.role === Role.ADMIN) redirect("/admin");

  const restaurants = await prisma.restaurant.findMany({
    where: { status: "APPROVED" },
    include: { menuItems: { where: { isAvailable: true }, take: 2 } },
    orderBy: { distanceKm: "asc" },
  });

  const campus = await prisma.campus.findFirst();

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Lunch at {campus?.shortName ?? "SMVEC"}</h1>
        <p className="text-gray-600">
          Delivery to Gate 1, Gate 2, or Gate 4 · Fixed times 12:45, 1:15, 1:45 PM
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {restaurants.map((r) => (
          <Card key={r.id}>
            <div className="mb-2 flex items-start justify-between">
              <h2 className="text-xl font-semibold">{r.name}</h2>
              <Badge>{r.distanceKm} km</Badge>
            </div>
            <p className="mb-3 text-sm text-gray-600">{r.description}</p>
            <div className="mb-3 flex flex-wrap gap-1">
              {r.cuisineTags.map((tag) => (
                <Badge key={tag} className="bg-gray-100 text-gray-700">{tag}</Badge>
              ))}
            </div>
            <Link href={`/restaurants/${r.id}`} className="text-orange-600 font-medium hover:underline">
              View menu →
            </Link>
          </Card>
        ))}
      </div>
    </div>
  );
}
