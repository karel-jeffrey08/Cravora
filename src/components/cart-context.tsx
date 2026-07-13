"use client";

import { createContext, useContext, useEffect, useState } from "react";

export type CartItem = {
  menuItemId: string;
  name: string;
  pricePaise: number;
  quantity: number;
};

type CartContextType = {
  items: CartItem[];
  restaurantId: string | null;
  restaurantName: string | null;
  addItem: (restaurantId: string, restaurantName: string, item: Omit<CartItem, "quantity">) => void;
  updateQty: (menuItemId: string, quantity: number) => void;
  clear: () => void;
  totalPaise: number;
};

const CartContext = createContext<CartContextType | null>(null);

function readStoredCart() {
  if (typeof window === "undefined") {
    return { items: [] as CartItem[], restaurantId: null, restaurantName: null };
  }
  const raw = localStorage.getItem("cravora-cart");
  if (!raw) return { items: [], restaurantId: null, restaurantName: null };
  const parsed = JSON.parse(raw);
  return {
    items: parsed.items ?? [],
    restaurantId: parsed.restaurantId ?? null,
    restaurantName: parsed.restaurantName ?? null,
  };
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [restaurantId, setRestaurantId] = useState<string | null>(null);
  const [restaurantName, setRestaurantName] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      const stored = readStoredCart();
      setItems(stored.items);
      setRestaurantId(stored.restaurantId);
      setRestaurantName(stored.restaurantName);
      setHydrated(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(
      "cravora-cart",
      JSON.stringify({ items, restaurantId, restaurantName }),
    );
  }, [items, restaurantId, restaurantName, hydrated]);

  function addItem(rid: string, rname: string, item: Omit<CartItem, "quantity">) {
    if (restaurantId && restaurantId !== rid) {
      if (!confirm("Clear cart and add from new restaurant?")) return;
      setItems([]);
    }
    setRestaurantId(rid);
    setRestaurantName(rname);
    setItems((prev) => {
      const existing = prev.find((i) => i.menuItemId === item.menuItemId);
      if (existing) {
        return prev.map((i) =>
          i.menuItemId === item.menuItemId ? { ...i, quantity: i.quantity + 1 } : i,
        );
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  }

  function updateQty(menuItemId: string, quantity: number) {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.menuItemId !== menuItemId));
      return;
    }
    setItems((prev) => prev.map((i) => (i.menuItemId === menuItemId ? { ...i, quantity } : i)));
  }

  function clear() {
    setItems([]);
    setRestaurantId(null);
    setRestaurantName(null);
  }

  const totalPaise = items.reduce((s, i) => s + i.pricePaise * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{ items, restaurantId, restaurantName, addItem, updateQty, clear, totalPaise }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
