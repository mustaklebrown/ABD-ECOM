"use client";

import React, { useState } from "react";
import { BadgePercent } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SmartImage } from "@/components/shared/smart-image";
import {
  normalizeDisplayImageUrl,
  PRODUCT_IMAGE_PLACEHOLDER,
} from "@/lib/image-url";

interface ProductImageGalleryProps {
  productName: string;
  images: string[];
  isPromoActive?: boolean;
}

export function ProductImageGallery({
  productName,
  images,
  isPromoActive = false,
}: ProductImageGalleryProps) {
  const validImages = Array.from(
    new Set(
      images
        .map((img) => normalizeDisplayImageUrl(img))
        .filter((img): img is string => Boolean(img))
    )
  );

  const gallery =
    validImages.length > 0 ? validImages : [PRODUCT_IMAGE_PLACEHOLDER];

  const [selectedIndex, setSelectedIndex] = useState(0);
  const activeSrc = gallery[selectedIndex] || gallery[0];

  return (
    <div className="space-y-4">
      <div className="relative aspect-square w-full overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm flex items-center justify-center p-6">
        <SmartImage
          src={activeSrc}
          alt={productName}
          priority
          className="h-full w-full object-contain hover:scale-105 transition-transform duration-300"
        />
        {isPromoActive && (
          <Badge
            variant="accent"
            className="absolute top-4 right-4 gap-1.5 px-3 py-1 text-xs shadow-md"
          >
            <BadgePercent className="h-4 w-4" />
            Offre Promotionnelle
          </Badge>
        )}
      </div>

      {gallery.length > 1 && (
        <div className="grid grid-cols-5 sm:grid-cols-6 gap-2.5">
          {gallery.map((imgUrl, idx) => {
            const isSelected = idx === selectedIndex;
            return (
              <button
                key={`${imgUrl}-${idx}`}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                className={`relative aspect-square overflow-hidden rounded-xl border-2 bg-white p-1.5 transition-all ${
                  isSelected
                    ? "border-brand-orange ring-2 ring-brand-orange/20 shadow-xs"
                    : "border-slate-200 hover:border-slate-300 opacity-80 hover:opacity-100"
                }`}
                title={`Voir l'image ${idx + 1}`}
              >
                <SmartImage
                  src={imgUrl}
                  alt={`${productName} - miniature ${idx + 1}`}
                  className="h-full w-full object-contain"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
