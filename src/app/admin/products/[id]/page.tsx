import React from "react";
import { notFound } from "next/navigation";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import { ProductEditor } from "@/components/admin/product-editor";

export const dynamic = "force-dynamic";

export default async function AdminProductEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [product, categories] = await Promise.all([
    prisma.product.findFirst({
      where: { id, tenantId: DEFAULT_TENANT_ID },
      include: {
        images: { orderBy: [{ isPrimary: "desc" }, { position: "asc" }] },
      },
    }),
    prisma.category.findMany({
      where: { tenantId: DEFAULT_TENANT_ID },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  if (!product) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-brand-navy">
          Modifier le produit
        </h1>
        <p className="text-sm text-slate-600">
          SKU : <code className="font-mono">{product.sku || "—"}</code> • Slug :{" "}
          <code className="font-mono">{product.slug}</code>
        </p>
      </div>

      <ProductEditor
        product={{
          id: product.id,
          name: product.name,
          slug: product.slug,
          shortDescription: product.shortDescription || "",
          description: product.description || "",
          status: product.status as "DRAFT" | "REVIEW" | "PUBLISHED" | "ARCHIVED",
          categoryId: product.categoryId || "",
          totalLandedCostKmf: product.totalLandedCostKmf.toString(),
          sellingPriceKmf: product.sellingPriceKmf.toString(),
          promoPriceKmf: product.promoPriceKmf ? product.promoPriceKmf.toString() : "",
          isPromoActive: product.isPromoActive,
          stockQuantity: product.stockQuantity,
          lowStockAlert: product.lowStockAlert,
          isFeatured: product.isFeatured,
          images: product.images.map((img) => ({
            id: img.id,
            url: img.url,
            isPrimary: img.isPrimary,
            cloudinaryPublicId: img.cloudinaryPublicId,
          })),
        }}
        categories={categories}
      />
    </div>
  );
}
