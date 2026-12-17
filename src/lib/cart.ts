"use client";

import { useEffect, useState } from "react";

export interface CartItem {
  id: string;
  name: string;
  slug: string;
  priceKmf: string;
  imageUrl: string;
  quantity: number;
  categoryName?: string | null;
}

const CART_STORAGE_KEY = "abd_ecom_cart_v1";

export function getStoredCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveStoredCart(items: CartItem[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event("cart-updated"));
  } catch {}
}

export function useCart() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setItems(getStoredCart());

    const handleUpdate = () => {
      setItems(getStoredCart());
    };

    window.addEventListener("cart-updated", handleUpdate);
    window.addEventListener("storage", handleUpdate);
    return () => {
      window.removeEventListener("cart-updated", handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, []);

  const addItem = (item: Omit<CartItem, "quantity">, quantity = 1) => {
    const current = getStoredCart();
    const existingIndex = current.findIndex((i) => i.id === item.id);
    let updated: CartItem[];

    if (existingIndex > -1) {
      updated = current.map((i, idx) =>
        idx === existingIndex ? { ...i, quantity: i.quantity + quantity } : i
      );
    } else {
      updated = [...current, { ...item, quantity }];
    }

    saveStoredCart(updated);
    setItems(updated);
  };

  const updateQuantity = (id: string, delta: number) => {
    const current = getStoredCart();
    const updated = current
      .map((item) => {
        if (item.id === id) {
          const newQty = item.quantity + delta;
          return newQty > 0 ? { ...item, quantity: newQty } : null;
        }
        return item;
      })
      .filter(Boolean) as CartItem[];

    saveStoredCart(updated);
    setItems(updated);
  };

  const removeItem = (id: string) => {
    const current = getStoredCart();
    const updated = current.filter((i) => i.id !== id);
    saveStoredCart(updated);
    setItems(updated);
  };

  const clearCart = () => {
    saveStoredCart([]);
    setItems([]);
  };

  const totalAmountKmf = items.reduce((sum, item) => {
    const price = Number(item.priceKmf) || 0;
    return sum + price * item.quantity;
  }, 0);

  const totalItemsCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    items,
    mounted,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    totalAmountKmf,
    totalItemsCount,
  };
}