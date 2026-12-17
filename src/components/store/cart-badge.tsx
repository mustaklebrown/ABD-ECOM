"use client";

import React from "react";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart";
import { Button } from "@/components/ui/button";

export function CartBadge() {
  const { totalItemsCount, mounted } = useCart();

  return (
    <Button asChild variant="outline" size="sm" className="relative gap-1.5">
      <Link href="/cart">
        <ShoppingBag className="h-4 w-4 text-brand-orange" />
        <span className="hidden sm:inline">Panier</span>
        {mounted && totalItemsCount > 0 && (
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-orange text-[10px] font-bold text-white shadow-xs">
            {totalItemsCount}
          </span>
        )}
      </Link>
    </Button>
  );
}