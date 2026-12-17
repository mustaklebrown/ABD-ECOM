import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ShieldCheck,
  Truck,
  Coins,
  ArrowLeft,
} from "lucide-react";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import { formatKmf } from "@/lib/currency";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ProductPurchasePanel,
  type StoreVariantOption,
} from "@/components/store/product-purchase-panel";
import { ProductImageGallery } from "@/components/store/product-image-gallery";
import { PRODUCT_IMAGE_PLACEHOLDER } from "@/lib/image-url";
import { SHOWCASE_PRODUCTS } from "@/lib/store-showcase";

export const dynamic = "force-dynamic";

interface ProductDetailPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateMetadata({
  params,
}: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const raw = await prisma.product.findFirst({
      where: { tenantId: DEFAULT_TENANT_ID, slug, status: "PUBLISHED" },
      include: {
        images: { orderBy: [{ isPrimary: "desc" }, { position: "asc" }], take: 1 },
      },
    });
    if (raw) {
      const price = formatKmf(
        raw.isPromoActive && raw.promoPriceKmf
          ? raw.promoPriceKmf.toString()
          : raw.sellingPriceKmf.toString()
      );
      const description =
        raw.shortDescription ||
        `${raw.name} disponible sur ABD-ECOM Store (Union des Comores) au tarif net de ${price}.`;
      const imgUrl = raw.images[0]?.url;
      return {
        title: `${raw.name} (${price})`,
        description,
        openGraph: {
          title: `${raw.name} — ${price} | ABD-ECOM`,
          description,
          images: imgUrl ? [{ url: imgUrl, alt: raw.name }] : undefined,
        },
      };
    }
  } catch {
    // Fallback metadata
  }
  return {
    title: "Fiche Produit — ABD-ECOM Store",
  };
}

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  const { slug } = await params;

  let product: {
    id: string;
    name: string;
    slug: string;
    shortDescription: string | null;
    description: string | null;
    sellingPriceKmf: string;
    promoPriceKmf: string | null;
    isPromoActive: boolean;
    stockQuantity: number;
    categoryName: string | null;
    primaryImageUrl: string;
    images: string[];
    variants: StoreVariantOption[];
    moq: number;
  } | null = null;

  try {
    const raw = await prisma.product.findFirst({
      where: {
        tenantId: DEFAULT_TENANT_ID,
        slug,
        status: "PUBLISHED",
      },
      include: {
        category: { select: { name: true } },
        images: { orderBy: [{ isPrimary: "desc" }, { position: "asc" }] },
        variants: { where: { isActive: true }, orderBy: { createdAt: "asc" } },
      },
    });

    if (raw) {
      product = {
        id: raw.id,
        name: raw.name,
        slug: raw.slug,
        shortDescription: raw.shortDescription,
        description: raw.description,
        sellingPriceKmf: raw.sellingPriceKmf.toString(),
        promoPriceKmf: raw.promoPriceKmf ? raw.promoPriceKmf.toString() : null,
        isPromoActive: raw.isPromoActive,
        stockQuantity: raw.stockQuantity,
        categoryName: raw.category?.name ?? null,
        primaryImageUrl: raw.images[0]?.url || PRODUCT_IMAGE_PLACEHOLDER,
        images: raw.images.map((img) => img.url),
        variants: raw.variants.map((v) => ({
          id: v.id,
          name: v.name,
          color: v.color,
          size: v.size,
          priceOverrideKmf: v.priceOverrideKmf ? v.priceOverrideKmf.toString() : null,
          stockQuantity: v.stockQuantity,
        })),
        moq: raw.moq,
      };
    }
  } catch {
    product = null;
  }

  // Fallback vers les showcase products si le produit recherché correspond
  if (!product) {
    const match = SHOWCASE_PRODUCTS.find((p) => p.slug === slug);
    if (match) {
      product = {
        id: match.id,
        name: match.name,
        slug: match.slug,
        shortDescription: match.shortDescription,
        description: `${match.shortDescription} Produit sourcé directement auprès des meilleurs fabricants avec contrôle qualité et conformité pour l'Union des Comores. Les taxes douanières et frais d'expédition sont 100% intégrés au prix final en Franc Comorien.`,
        sellingPriceKmf: match.sellingPriceKmf,
        promoPriceKmf: match.promoPriceKmf,
        isPromoActive: match.isPromoActive,
        stockQuantity: match.stockQuantity,
        categoryName: match.categoryName,
        primaryImageUrl: match.primaryImageUrl,
        images: [match.primaryImageUrl],
        variants: [],
        moq: 1,
      };
    }
  }

  if (!product) {
    notFound();
  }

  const effectivePrice =
    product.isPromoActive && product.promoPriceKmf
      ? product.promoPriceKmf
      : product.sellingPriceKmf;

  return (
    <div className="container mx-auto px-4 py-8 space-y-10">
      {/* Fil d'ariane & Bouton retour */}
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Button asChild variant="ghost" size="sm" className="gap-1 pl-0 text-slate-600 hover:text-brand-orange">
          <Link href="/products">
            <ArrowLeft className="h-4 w-4" />
            Retour au catalogue
          </Link>
        </Button>
        <span>/</span>
        <span className="text-slate-400">{product.categoryName || "Articles"}</span>
        <span>/</span>
        <span className="font-semibold text-slate-800 line-clamp-1">{product.name}</span>
      </div>

      {/* Grille principale : Photo + Infos d'achat */}
      <div className="grid gap-10 lg:grid-cols-12">
        {/* Colonne Gauche : Galerie Multi-Images Produit */}
        <div className="lg:col-span-6">
          <ProductImageGallery
            productName={product.name}
            images={product.images}
            isPromoActive={product.isPromoActive}
          />
        </div>

        {/* Colonne Droite : Détails, Prix KMF & Commande */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {product.categoryName && (
                <Badge variant="secondary" className="text-xs">
                  {product.categoryName}
                </Badge>
              )}
              <Badge variant="success" className="text-xs">
                En stock ({product.stockQuantity} disponibles)
              </Badge>
              <span className="text-xs text-slate-500">• MOQ: {product.moq} unité(s)</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-navy">
              {product.name}
            </h1>

            <p className="text-sm text-slate-600 leading-relaxed">
              {product.shortDescription}
            </p>
          </div>

          {/* Encadré Prix KMF */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 space-y-3">
            <div className="flex items-baseline justify-between">
              <div>
                <span className="text-xs uppercase tracking-wider text-slate-500 block font-semibold">
                  Prix Net Garanti (TTC Comores)
                </span>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-3xl sm:text-4xl font-black text-brand-navy">
                    {formatKmf(effectivePrice)}
                  </span>
                  {product.isPromoActive && product.promoPriceKmf && (
                    <span className="text-sm text-slate-400 line-through">
                      {formatKmf(product.sellingPriceKmf)}
                    </span>
                  )}
                </div>
              </div>

              <div className="text-right">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-100/80 px-2.5 py-1 rounded-full">
                  <Coins className="h-3.5 w-3.5" />
                  Devise KMF
                </span>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 border-t border-slate-200/80 pt-2.5">
              ✓ Douane comorienne et fret aérien/maritime déjà inclus dans le prix. Aucun frais additionnel lors de la réception.
            </p>
          </div>

          {/* Sélection variantes & Boutons d'Action Rapide */}
          <ProductPurchasePanel
            product={{
              id: product.id,
              name: product.name,
              slug: product.slug,
              priceKmf: effectivePrice,
              imageUrl: product.primaryImageUrl,
              categoryName: product.categoryName,
            }}
            variants={product.variants}
          />

          {/* Garanties et Livraison locale */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 grid gap-3 sm:grid-cols-3">
            <div className="flex items-start gap-2.5">
              <Truck className="h-5 w-5 text-brand-orange shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-brand-navy">3 Îles Couvertes</h4>
                <p className="text-[11px] text-slate-500">Ngazidja, Ndzuwani, Mwali</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Coins className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-brand-navy">Paiement Réception</h4>
                <p className="text-[11px] text-slate-500">Cash on Delivery en KMF</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <ShieldCheck className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-brand-navy">Contrôle Qualité</h4>
                <p className="text-[11px] text-slate-500">Vérifié avant expédition</p>
              </div>
            </div>
          </div>

          {/* Description complète */}
          {product.description && (
            <div className="space-y-2 pt-4 border-t border-slate-200">
              <h3 className="text-sm font-bold text-brand-navy uppercase tracking-wider">
                Fiche détaillée & caractéristiques
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}