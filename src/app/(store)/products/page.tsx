import React from "react";
import Link from "next/link";
import { Package, Search, BadgePercent, ArrowUpDown } from "lucide-react";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import { formatKmf } from "@/lib/currency";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SmartImage } from "@/components/shared/smart-image";
import { PRODUCT_IMAGE_PLACEHOLDER } from "@/lib/image-url";
import {
  SHOWCASE_PRODUCTS,
  DEFAULT_CATEGORIES,
  getCategoryVisual,
  type ProductCardData,
} from "@/lib/store-showcase";

export const dynamic = "force-dynamic";

interface StoreProductsPageProps {
  searchParams?: Promise<{
    category?: string;
    q?: string;
    sort?: string;
  }>;
}

export default async function StoreProductsPage({ searchParams }: StoreProductsPageProps) {
  const resolvedParams = searchParams ? await searchParams : {};
  const categoryFilter = resolvedParams.category?.toLowerCase() || "";
  const searchQuery = resolvedParams.q?.trim() || "";
  const sortMode = resolvedParams.sort || "newest";

  let products: ProductCardData[] = [];
  let availableCategories = DEFAULT_CATEGORIES;

  try {
    const orderBy =
      sortMode === "price_asc"
        ? { sellingPriceKmf: "asc" as const }
        : sortMode === "price_desc"
        ? { sellingPriceKmf: "desc" as const }
        : { publishedAt: "desc" as const };

    const [raw, catsRaw] = await Promise.all([
      prisma.product.findMany({
        where: {
          tenantId: DEFAULT_TENANT_ID,
          status: "PUBLISHED",
          ...(sortMode === "promo" ? { isPromoActive: true } : {}),
          ...(categoryFilter
            ? {
                category: {
                  slug: categoryFilter,
                },
              }
            : {}),
          ...(searchQuery
            ? {
                OR: [
                  { name: { contains: searchQuery, mode: "insensitive" } },
                  {
                    shortDescription: {
                      contains: searchQuery,
                      mode: "insensitive",
                    },
                  },
                ],
              }
            : {}),
        },
        include: {
          category: { select: { name: true, slug: true } },
          images: {
            orderBy: [{ isPrimary: "desc" }, { position: "asc" }],
            take: 1,
          },
        },
        orderBy,
      }),
      prisma.category.findMany({
        where: { tenantId: DEFAULT_TENANT_ID, isActive: true },
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          imageUrl: true,
          defaultMarginPercent: true,
        },
        orderBy: { name: "asc" },
      }),
    ]);

    if (catsRaw.length > 0) {
      availableCategories = catsRaw.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        imageUrl: c.imageUrl || getCategoryVisual(c.slug).image,
        defaultMarginPercent: c.defaultMarginPercent.toString(),
      }));
    }

    if (raw.length > 0 || searchQuery || categoryFilter || sortMode === "promo") {
      products = raw.map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        shortDescription: p.shortDescription,
        sellingPriceKmf: p.sellingPriceKmf.toString(),
        promoPriceKmf: p.promoPriceKmf ? p.promoPriceKmf.toString() : null,
        isPromoActive: p.isPromoActive,
        stockQuantity: p.stockQuantity,
        categoryName: p.category?.name ?? null,
        primaryImageUrl: p.images[0]?.url || PRODUCT_IMAGE_PLACEHOLDER,
      }));
    } else {
      products = SHOWCASE_PRODUCTS;
    }
  } catch {
    products = SHOWCASE_PRODUCTS;
  }

  function buildFilterUrl(next: { category?: string; sort?: string; q?: string }) {
    const sp = new URLSearchParams();
    const cat = next.category !== undefined ? next.category : categoryFilter;
    const srt = next.sort !== undefined ? next.sort : sortMode;
    const qry = next.q !== undefined ? next.q : searchQuery;
    if (cat) sp.set("category", cat);
    if (srt && srt !== "newest") sp.set("sort", srt);
    if (qry) sp.set("q", qry);
    const qs = sp.toString();
    return qs ? `/products?${qs}` : "/products";
  }

  return (
    <div className="container mx-auto px-4 py-10 space-y-8">
      {/* Entête + Recherche & Tri */}
      <div className="flex flex-col gap-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-brand-orange">
              Boutique En Ligne • Union des Comores
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-brand-navy mt-1">
              Catalogue Produits ABD-ECOM
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Tous les prix affichés sont en <strong>Franc Comorien (KMF)</strong>, fret et douane inclus.
            </p>
          </div>

          {/* Formulaire recherche + tri */}
          <form
            action="/products"
            method="GET"
            className="flex flex-wrap items-center gap-2"
          >
            {categoryFilter && (
              <input type="hidden" name="category" value={categoryFilter} />
            )}
            <div className="relative flex-1 min-w-[200px] sm:w-64">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                name="q"
                defaultValue={searchQuery}
                placeholder="Rechercher un produit..."
                className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
              />
            </div>

            <div className="relative">
              <ArrowUpDown className="pointer-events-none absolute left-2.5 top-3 h-3.5 w-3.5 text-slate-400" />
              <select
                name="sort"
                defaultValue={sortMode}
                className="h-10 rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs font-semibold text-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-orange"
              >
                <option value="newest">Nouveautés</option>
                <option value="price_asc">Prix croissant (KMF)</option>
                <option value="price_desc">Prix décroissant (KMF)</option>
                <option value="promo">Promotions uniquement</option>
              </select>
            </div>

            <Button type="submit" variant="accent" size="default">
              Rechercher
            </Button>
          </form>
        </div>

        {/* Filtres par rayon */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            asChild
            variant={!categoryFilter ? "accent" : "outline"}
            size="sm"
          >
            <Link href={buildFilterUrl({ category: "" })}>Tous les rayons</Link>
          </Button>
          {availableCategories.map((cat) => (
            <Button
              key={cat.id}
              asChild
              variant={categoryFilter === cat.slug ? "accent" : "outline"}
              size="sm"
            >
              <Link href={buildFilterUrl({ category: cat.slug })}>
                {cat.name}
              </Link>
            </Button>
          ))}
        </div>
      </div>

      {products.length === 0 ? (
        <Card className="border-dashed bg-white">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <Package className="h-12 w-12 text-slate-300 mb-3" />
            <p className="text-lg font-bold text-slate-800">
              Aucun produit trouvé dans cette sélection
            </p>
            <p className="text-xs text-slate-500 max-w-md mt-1 mb-6">
              Essayez un autre mot-clé ou réinitialisez vos filtres pour voir tout le catalogue.
            </p>
            <Button asChild variant="accent">
              <Link href="/products">Voir tous les produits</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((prod) => (
            <Card
              key={prod.id}
              className="group overflow-hidden flex flex-col justify-between hover:border-brand-orange hover:shadow-lg transition-all"
            >
              <div>
                <Link
                  href={`/products/${prod.slug}`}
                  className="relative aspect-square w-full bg-white flex items-center justify-center overflow-hidden border-b border-slate-100 block"
                >
                  <SmartImage
                    src={prod.primaryImageUrl}
                    alt={prod.name}
                    className="h-full w-full object-contain p-2 group-hover:scale-105 transition-transform duration-300"
                  />
                  {prod.isPromoActive && (
                    <Badge
                      variant="accent"
                      className="absolute top-3 right-3 gap-1 shadow-sm"
                    >
                      <BadgePercent className="h-3 w-3" />
                      Promo
                    </Badge>
                  )}
                  {prod.categoryName && (
                    <span className="absolute bottom-2.5 left-2.5 rounded-md bg-brand-navy/85 backdrop-blur-xs px-2 py-0.5 text-[10px] font-medium text-white">
                      {prod.categoryName}
                    </span>
                  )}
                </Link>

                <CardHeader className="pb-2 pt-3">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <Badge
                      variant={prod.stockQuantity > 0 ? "success" : "warning"}
                      className="w-fit text-[10px]"
                    >
                      {prod.stockQuantity > 0
                        ? `En stock (${prod.stockQuantity})`
                        : "Sur commande"}
                    </Badge>
                    <span className="text-[10px] text-slate-400">
                      Paiement à la livraison
                    </span>
                  </div>
                  <Link href={`/products/${prod.slug}`}>
                    <CardTitle className="text-base line-clamp-2 group-hover:text-brand-orange transition-colors">
                      {prod.name}
                    </CardTitle>
                  </Link>
                </CardHeader>

                <CardContent>
                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                    {prod.shortDescription ||
                      "Produit importé et certifié conforme pour les Comores."}
                  </p>
                </CardContent>
              </div>

              <CardFooter className="flex items-center justify-between border-t border-slate-100 pt-3 pb-3">
                <div>
                  <span className="text-[10px] uppercase text-slate-400 block font-semibold">
                    Prix TTC Comores
                  </span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-lg font-extrabold text-brand-navy">
                      {formatKmf(
                        prod.isPromoActive && prod.promoPriceKmf
                          ? prod.promoPriceKmf
                          : prod.sellingPriceKmf
                      )}
                    </span>
                    {prod.isPromoActive && prod.promoPriceKmf && (
                      <span className="text-xs text-slate-400 line-through">
                        {formatKmf(prod.sellingPriceKmf)}
                      </span>
                    )}
                  </div>
                </div>
                <Button asChild size="sm" variant="accent">
                  <Link href={`/products/${prod.slug}`}>Commander</Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
