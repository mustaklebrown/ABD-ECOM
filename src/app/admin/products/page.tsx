import React from "react";
import Link from "next/link";
import { ExternalLink, Package, Pencil, Search, AlertTriangle } from "lucide-react";
import { ProductStatus } from "@/generated/prisma/client";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import { formatCurrency, formatKmf } from "@/lib/currency";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ProductPublishToggle } from "@/components/admin/products-status-toggle";
import { ProductImageUploader } from "@/components/admin/product-image-uploader";
import { PRODUCT_IMAGE_PLACEHOLDER } from "@/lib/image-url";
import type { SupportedCurrency } from "@/types";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string; status?: string }>;
}) {
  const params = searchParams ? await searchParams : {};
  const q = params.q?.trim() || "";
  const statusFilter = params.status?.toUpperCase() || "ALL";

  let products: Array<{
    id: string;
    name: string;
    slug: string;
    sku: string | null;
    status: string;
    supplierPrice: string;
    supplierCurrency: SupportedCurrency;
    totalLandedCostKmf: string;
    sellingPriceKmf: string;
    grossMarginPercent: string;
    stockQuantity: number;
    lowStockAlert: number;
    categoryName: string | null;
    primaryImageUrl: string;
    imagesCount: number;
    hasCloudinaryImage: boolean;
  }> = [];

  try {
    const validStatus = ["DRAFT", "REVIEW", "PUBLISHED", "ARCHIVED"].includes(
      statusFilter
    )
      ? (statusFilter as ProductStatus)
      : undefined;

    const raw = await prisma.product.findMany({
      where: {
        tenantId: DEFAULT_TENANT_ID,
        ...(validStatus ? { status: validStatus } : {}),
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { sku: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: {
        category: { select: { name: true } },
        images: {
          orderBy: [{ isPrimary: "desc" }, { position: "asc" }],
          select: { url: true, cloudinaryPublicId: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    products = raw.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      status: p.status,
      supplierPrice: p.supplierPrice.toString(),
      supplierCurrency: p.supplierCurrency as SupportedCurrency,
      totalLandedCostKmf: p.totalLandedCostKmf.toString(),
      sellingPriceKmf: p.sellingPriceKmf.toString(),
      grossMarginPercent: p.grossMarginPercent.toString(),
      stockQuantity: p.stockQuantity,
      lowStockAlert: p.lowStockAlert,
      categoryName: p.category?.name ?? null,
      primaryImageUrl: p.images[0]?.url || PRODUCT_IMAGE_PLACEHOLDER,
      imagesCount: p.images.length,
      hasCloudinaryImage: p.images.some(
        (i) => Boolean(i.cloudinaryPublicId) || i.url.includes("res.cloudinary.com")
      ),
    }));
  } catch {
    products = [];
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-navy">
            Catalogue Produits ABD-ECOM
          </h1>
          <p className="text-sm text-slate-600">
            Gestion des produits (DRAFT, REVIEW, PUBLISHED, ARCHIVED), visuels Cloudinary, promos et stocks en KMF.
          </p>
        </div>
        <Button asChild variant="accent" size="sm">
          <Link href="/admin/imports">Importer un produit Alibaba</Link>
        </Button>
      </div>

      <Card>
        <CardHeader className="border-b border-slate-100 pb-4 space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5 text-brand-navy" />
                Produits enregistrés ({products.length})
              </CardTitle>
              <CardDescription>
                Cliquez sur la miniature pour envoyer une photo sur Cloudinary, ou sur « Modifier » pour éditer la fiche.
              </CardDescription>
            </div>

            <form action="/admin/products" method="GET" className="flex gap-2">
              {statusFilter !== "ALL" && (
                <input type="hidden" name="status" value={statusFilter} />
              )}
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  name="q"
                  defaultValue={q}
                  placeholder="Rechercher nom ou SKU..."
                  className="h-9 w-56 rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
                />
              </div>
              <Button type="submit" variant="default" size="sm">
                Filtrer
              </Button>
            </form>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {["ALL", "PUBLISHED", "DRAFT", "REVIEW", "ARCHIVED"].map((st) => (
              <Button
                key={st}
                asChild
                size="sm"
                variant={statusFilter === st ? "accent" : "outline"}
              >
                <Link
                  href={`/admin/products${
                    st === "ALL" && !q
                      ? ""
                      : `?${new URLSearchParams({
                          ...(st !== "ALL" ? { status: st } : {}),
                          ...(q ? { q } : {}),
                        }).toString()}`
                  }`}
                >
                  {st === "ALL" ? "Tous" : st}
                </Link>
              </Button>
            ))}
          </div>
        </CardHeader>

        <CardContent className="pt-4">
          {products.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
              Aucun produit trouvé pour ce filtre.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[68px]">Image</TableHead>
                  <TableHead>Nom</TableHead>
                  <TableHead>Catégorie</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Prix Fournisseur</TableHead>
                  <TableHead>Prix Vente (KMF)</TableHead>
                  <TableHead>Marge</TableHead>
                  <TableHead className="text-right">Stock</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((prod) => {
                  const isLowStock = prod.stockQuantity <= prod.lowStockAlert;
                  return (
                    <TableRow key={prod.id}>
                      <TableCell>
                        <ProductImageUploader
                          productId={prod.id}
                          productName={prod.name}
                          currentImageUrl={prod.primaryImageUrl}
                        />
                      </TableCell>
                      <TableCell className="font-medium">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <Link
                              href={`/admin/products/${prod.id}`}
                              className="line-clamp-1 font-semibold text-brand-navy hover:text-brand-orange"
                            >
                              {prod.name}
                            </Link>
                            {prod.status === "PUBLISHED" && (
                              <Link
                                href={`/products/${prod.slug}`}
                                target="_blank"
                                className="text-slate-400 hover:text-brand-orange"
                                title="Voir sur la boutique"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                              </Link>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                            <span>{prod.imagesCount} image(s)</span>
                            {prod.hasCloudinaryImage && (
                              <span className="rounded bg-sky-50 px-1.5 py-0.2 text-[10px] font-semibold text-sky-700 border border-sky-200">
                                Cloudinary
                              </span>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{prod.categoryName || "—"}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            prod.status === "PUBLISHED" ? "success" : "secondary"
                          }
                        >
                          {prod.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {formatCurrency(prod.supplierPrice, prod.supplierCurrency)}
                      </TableCell>
                      <TableCell className="font-mono text-xs font-bold text-brand-navy">
                        {formatKmf(prod.sellingPriceKmf)}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-emerald-700">
                        {prod.grossMarginPercent}%
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        <span
                          className={
                            isLowStock
                              ? "inline-flex items-center gap-1 text-amber-600"
                              : "text-slate-900"
                          }
                          title={isLowStock ? "Stock faible" : undefined}
                        >
                          {isLowStock && <AlertTriangle className="h-3.5 w-3.5" />}
                          {prod.stockQuantity}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button asChild variant="outline" size="sm">
                            <Link href={`/admin/products/${prod.id}`}>
                              <Pencil className="h-3.5 w-3.5" />
                              Modifier
                            </Link>
                          </Button>
                          <ProductPublishToggle
                            productId={prod.id}
                            currentStatus={prod.status}
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
