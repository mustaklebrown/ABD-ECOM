"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShoppingBag, Check } from "lucide-react";
import { useCart } from "@/lib/cart";
import { Button } from "@/components/ui/button";

interface ProductPurchaseItem {
  id: string;
  name: string;
  slug: string;
  priceKmf: string;
  imageUrl: string;
  categoryName?: string | null;
}

export function AddToCartButton({ product }: { product: ProductPurchaseItem }) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    addItem({
      id: product.id,
      name: product.name,
      slug: product.slug,
      priceKmf: product.priceKmf,
      imageUrl: product.imageUrl,
      categoryName: product.categoryName,
    });

    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      onClick={handleAdd}
      className={`border-slate-300 hover:border-brand-navy font-semibold transition-all ${
        added ? "bg-emerald-50 text-emerald-700 border-emerald-300" : ""
      }`}
    >
      {added ? (
        <>
          <Check className="h-5 w-5 mr-1.5 text-emerald-600" />
          Ajouté au panier !
        </>
      ) : (
        <>
          <ShoppingBag className="h-5 w-5 mr-1.5 text-brand-orange" />
          Ajouter au panier
        </>
      )}
    </Button>
  );
}

export function BuyNowButton({ product }: { product: ProductPurchaseItem }) {
  const router = useRouter();
  const { items, addItem } = useCart();

  const handleBuyNow = () => {
    const alreadyInCart = items.some((i) => i.id === product.id);
    if (!alreadyInCart) {
      addItem({
        id: product.id,
        name: product.name,
        slug: product.slug,
        priceKmf: product.priceKmf,
        imageUrl: product.imageUrl,
        categoryName: product.categoryName,
      });
    }
    router.push("/checkout");
  };

  return (
    <Button
      type="button"
      variant="accent"
      size="lg"
      onClick={handleBuyNow}
      className="flex-1 shadow-lg shadow-orange-500/25 text-base font-bold"
    >
      <ShoppingBag className="h-5 w-5 mr-2" />
      Commander maintenant
    </Button>
  );
}
