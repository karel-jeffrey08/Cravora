import { PrismaClient, Role, RestaurantStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("password", 10);

  const campus = await prisma.campus.upsert({
    where: { id: "smvec-campus" },
    update: {},
    create: {
      id: "smvec-campus",
      name: "Sri Manakula Vinayagar Engineering College",
      shortName: "SMVEC",
      deliveryPoints: {
        create: [
          { name: "Gate 1", sortOrder: 1 },
          { name: "Gate 2", sortOrder: 2 },
          { name: "Gate 4", sortOrder: 3 },
        ],
      },
      deliverySlots: {
        create: [
          { label: "Slot 1 · 12:45", deliveryTime: "12:45", sortOrder: 1 },
          { label: "Slot 2 · 1:15", deliveryTime: "13:15", sortOrder: 2 },
          { label: "Slot 3 · 1:45", deliveryTime: "13:45", sortOrder: 3 },
        ],
      },
    },
    include: { deliveryPoints: true, deliverySlots: true },
  });

  const admin = await prisma.user.upsert({
    where: { email: "admin@demo.local" },
    update: {},
    create: {
      email: "admin@demo.local",
      name: "Admin User",
      passwordHash,
      role: Role.ADMIN,
    },
  });

  const student = await prisma.user.upsert({
    where: { email: "student@demo.local" },
    update: {},
    create: {
      email: "student@demo.local",
      name: "Demo Student",
      passwordHash,
      role: Role.STUDENT,
      studentProfile: { create: { roomNote: "Block A, Room 101" } },
    },
  });

  const restaurantOwner1 = await prisma.user.upsert({
    where: { email: "restaurant@demo.local" },
    update: {},
    create: {
      email: "restaurant@demo.local",
      name: "Hotel Annapoorna Owner",
      passwordHash,
      role: Role.RESTAURANT,
      restaurant: {
        create: {
          name: "Hotel Annapoorna",
          description: "South Indian meals near SMVEC",
          cuisineTags: ["South Indian", "Meals"],
          status: RestaurantStatus.APPROVED,
          avgPrepMinutes: 15,
          distanceKm: 0.8,
          menuItems: {
            create: [
              { name: "Veg Meals", description: "Full meals with rice", pricePaise: 8000, category: "Meals" },
              { name: "Chicken Biryani", description: "Spicy biryani", pricePaise: 12000, category: "Main" },
              { name: "Curd Rice", description: "Cool curd rice", pricePaise: 6000, category: "Main" },
            ],
          },
        },
      },
    },
    include: { restaurant: true },
  });

  const restaurantOwner2 = await prisma.user.upsert({
    where: { email: "restaurant2@demo.local" },
    update: {},
    create: {
      email: "restaurant2@demo.local",
      name: "SMVEC Canteen Hotel Owner",
      passwordHash,
      role: Role.RESTAURANT,
      restaurant: {
        create: {
          name: "SMVEC Surrounding Hotel",
          description: "Quick lunch combos",
          cuisineTags: ["Combo", "Fast Food"],
          status: RestaurantStatus.APPROVED,
          avgPrepMinutes: 12,
          distanceKm: 0.5,
          menuItems: {
            create: [
              { name: "Egg Fried Rice", pricePaise: 9000, category: "Main" },
              { name: "Veg Noodles", pricePaise: 8500, category: "Main" },
              { name: "Lassi", pricePaise: 4000, category: "Drinks" },
            ],
          },
        },
      },
    },
  });

  console.log("Seed complete:", {
    campus: campus.shortName,
    gates: campus.deliveryPoints.length,
    slots: campus.deliverySlots.length,
    admin: admin.email,
    student: student.email,
    restaurants: [restaurantOwner1.email, restaurantOwner2.email],
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
