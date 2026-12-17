"use client";

import React, { useState } from "react";
import { Layers } from "lucide-react";
import {
  AddToCartButton,
  BuyNowButton,
} from "@/components/store/add-to-cart-button";

export interface StoreVariantOption {
  id: string;
  name: string;
  color: string | null;
  size: string | null;
  priceOverrideKmf: string | null;
  stockQuantity: number;
}

export function ProductPurchasePanel({
  product,
  variants,
}: {
  product: {
    id: string;
    name: string;
    slug: string;
    priceKmf: string;
    imageUrl: string;
    categoryName?: string | null;
  };
  variants: StoreVariantOption[];
}) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    variants[0]?.id ?? ""
  );

  const activeVariant = variants.find((v) => v.id === selectedVariantId) ?? null;

  const purchaseItem = {
    id: activeVariant ? `${product.id}__${activeVariant.id}` : product.id,
    name: activeVariant ? `${product.name} — ${activeVariant.name}` : product.name,
    slug: product.slug,
    priceKmf: activeVariant?.priceOverrideKmf || product.priceKmf,
    imageUrl: product.imageUrl,
    categoryName: product.categoryName,
  };

  return (
    <div className="space-y-4">
      {variants.length > 0 && (
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-brand-navy flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-brand-orange" />
            Choisir une variante ({variants.length})
          </span>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => {
              const selected = v.id === selectedVariantId;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedVariantId(v.id)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
                    selected
                      ? "border-[#FF7A00] bg-orange-50 text-brand-navy ring-2 ring-[#FF7A00]/20"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                  }`}
                >
                  {v.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3 pt-1">
        <BuyNowButton product={purchaseItem} />
        <AddToCartButton product={purchaseItem} />
      </div>
    </div>
  );
}
