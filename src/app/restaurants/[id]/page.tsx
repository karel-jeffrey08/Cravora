"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Button, Card, Badge } from "@/components/ui";
import { useCart } from "@/components/cart-context";
import { formatPrice } from "@/lib/utils";

type MenuItem = {
  id: string;
  name: string;
  description: string | null;
  pricePaise: number;
  category: string;
};

type Restaurant = {
  id: string;
  name: string;
  description: string | null;
  menuItems: MenuItem[];
};

export default function RestaurantPage() {
  const { id } = useParams<{ id: string }>();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const { addItem, items, totalPaise } = useCart();

  useEffect(() => {
    fetch(`/api/restaurants/${id}`).then((r) => r.json()).then(setRestaurant);
  }, [id]);

  if (!restaurant) return <p>Loading...</p>;

  const cartCount = items.reduce((s, i) => s + i.quantity, 0);

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{restaurant.name}</h1>
          <p className="text-gray-600">{restaurant.description}</p>
        </div>
        {cartCount > 0 && (
          <Link href="/checkout">
            <Button>Cart ({cartCount}) · {formatPrice(totalPaise)}</Button>
          </Link>
        )}
      </div>
      <div className="grid gap-3">
        {restaurant.menuItems.map((item) => (
          <Card key={item.id} className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold">{item.name}</h3>
                <Badge className="bg-gray-100 text-gray-600">{item.category}</Badge>
              </div>
              {item.description && <p className="text-sm text-gray-600">{item.description}</p>}
              <p className="mt-1 font-medium">{formatPrice(item.pricePaise)}</p>
            </div>
            <Button
              onClick={() =>
                addItem(restaurant.id, restaurant.name, {
                  menuItemId: item.id,
                  name: item.name,
                  pricePaise: item.pricePaise,
                })
              }
            >
              Add
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
