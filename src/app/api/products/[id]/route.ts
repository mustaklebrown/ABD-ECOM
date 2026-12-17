import { NextResponse } from "next/server";
import { ProductStatus } from "@/generated/prisma/client";
import Decimal from "decimal.js";
import { z } from "zod";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import { getCurrentUser, hasPermission } from "@/lib/permissions";
import { normalizeDisplayImageUrl } from "@/lib/image-url";
import { deleteProductImage } from "@/lib/cloudinary";

const updateProductSchema = z.object({
  status: z.enum(["DRAFT", "REVIEW", "PUBLISHED", "ARCHIVED"]).optional(),
  primaryImageUrl: z.string().trim().optional(),
  cloudinaryPublicId: z.string().trim().nullable().optional(),
  name: z.string().trim().min(2).max(250).optional(),
  shortDescription: z.string().trim().max(500).nullable().optional(),
  description: z.string().trim().nullable().optional(),
  categoryId: z.string().trim().nullable().optional(),
  sellingPriceKmf: z.union([z.string(), z.number()]).optional(),
  promoPriceKmf: z.union([z.string(), z.number()]).nullable().optional(),
  isPromoActive: z.boolean().optional(),
  stockQuantity: z.coerce.number().int().min(0).optional(),
  lowStockAlert: z.coerce.number().int().min(0).optional(),
  isFeatured: z.boolean().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || !hasPermission(user.role, "products:view")) {
      return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
    }

    const { id } = await context.params;
    const tenantId = user.tenantId || DEFAULT_TENANT_ID;

    const product = await prisma.product.findFirst({
      where: { id, tenantId },
      include: {
        category: true,
        supplier: true,
        images: { orderBy: [{ isPrimary: "desc" }, { position: "asc" }] },
        variants: { orderBy: { createdAt: "asc" } },
      },
    });

    if (!product) {
      return NextResponse.json({ error: "Produit introuvable." }, { status: 404 });
    }

    return NextResponse.json({ data: product });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (
      !user ||
      (!hasPermission(user.role, "products:publish") &&
        !hasPermission(user.role, "products:write"))
    ) {
      return NextResponse.json(
        { error: "Permission insuffisante pour modifier ce produit." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateProductSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Données de mise à jour produit invalides." },
        { status: 400 }
      );
    }

    const tenantId = user.tenantId || DEFAULT_TENANT_ID;
    const existing = await prisma.product.findFirst({
      where: { id, tenantId },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Produit introuvable." },
        { status: 404 }
      );
    }

    // 1. Mise à jour optionnelle de l'image principale (ex: upload Cloudinary)
    if (parsed.data.primaryImageUrl !== undefined) {
      const cleanUrl = normalizeDisplayImageUrl(parsed.data.primaryImageUrl);
      if (!cleanUrl) {
        return NextResponse.json(
          {
            error:
              "URL d'image invalide (les pages .html ne sont pas des images).",
          },
          { status: 400 }
        );
      }

      await prisma.$transaction(async (tx) => {
        await tx.productImage.updateMany({
          where: { productId: existing.id },
          data: { isPrimary: false },
        });

        await tx.productImage.create({
          data: {
            productId: existing.id,
            url: cleanUrl,
            cloudinaryPublicId: parsed.data.cloudinaryPublicId ?? null,
            altText: existing.name,
            position: 0,
            isPrimary: true,
          },
        });
      });

      if (Object.keys(parsed.data).every((k) => k === "primaryImageUrl" || k === "cloudinaryPublicId")) {
        return NextResponse.json({
          data: { id: existing.id, primaryImageUrl: cleanUrl },
          message: "Image principale du produit mise à jour !",
        });
      }
    }

    // 2. Préparation des champs métier à mettre à jour
    const updateData: Record<string, unknown> = {};

    if (parsed.data.name !== undefined) updateData.name = parsed.data.name;
    if (parsed.data.shortDescription !== undefined) {
      updateData.shortDescription = parsed.data.shortDescription || null;
    }
    if (parsed.data.description !== undefined) {
      updateData.description = parsed.data.description || null;
    }
    if (parsed.data.categoryId !== undefined) {
      updateData.categoryId = parsed.data.categoryId || null;
    }
    if (parsed.data.stockQuantity !== undefined) {
      updateData.stockQuantity = parsed.data.stockQuantity;
    }
    if (parsed.data.lowStockAlert !== undefined) {
      updateData.lowStockAlert = parsed.data.lowStockAlert;
    }
    if (parsed.data.isFeatured !== undefined) {
      updateData.isFeatured = parsed.data.isFeatured;
    }
    if (parsed.data.isPromoActive !== undefined) {
      updateData.isPromoActive = parsed.data.isPromoActive;
    }
    if (parsed.data.promoPriceKmf !== undefined) {
      if (parsed.data.promoPriceKmf === null || parsed.data.promoPriceKmf === "") {
        updateData.promoPriceKmf = null;
      } else {
        const promoDec = new Decimal(parsed.data.promoPriceKmf);
        if (promoDec.gt(0)) {
          updateData.promoPriceKmf = promoDec.toFixed(2);
        } else {
          updateData.promoPriceKmf = null;
        }
      }
    }

    // Recalcul précis de la marge brute si le prix de vente change (Decimal.js)
    if (parsed.data.sellingPriceKmf !== undefined) {
      const sellingDec = new Decimal(parsed.data.sellingPriceKmf);
      const costDec = new Decimal(existing.totalLandedCostKmf.toString());
      const grossMargin = sellingDec.minus(costDec);
      const grossMarginPercent = costDec.gt(0)
        ? grossMargin.div(costDec).times(100)
        : new Decimal(0);

      updateData.sellingPriceKmf = sellingDec.toFixed(2);
      updateData.grossMarginKmf = grossMargin.toFixed(2);
      updateData.grossMarginPercent = grossMarginPercent.toFixed(2);
    }

    if (parsed.data.status !== undefined) {
      if (!hasPermission(user.role, "products:publish")) {
        return NextResponse.json(
          { error: "Permission products:publish requise." },
          { status: 403 }
        );
      }
      const nextStatus = parsed.data.status as ProductStatus;
      updateData.status = nextStatus;
      if (nextStatus === ProductStatus.PUBLISHED) {
        updateData.publishedAt = existing.publishedAt ?? new Date();
      }
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: "Aucune modification fournie." },
        { status: 400 }
      );
    }

    const updated = await prisma.product.update({
      where: { id: existing.id },
      data: updateData,
    });

    await prisma.auditLog.create({
      data: {
        tenantId,
        actorId: user.id,
        actorEmail: user.email,
        action: "UPDATE_PRODUCT",
        entityType: "Product",
        entityId: updated.id,
        metadata: {
          previousStatus: existing.status,
          newStatus: updated.status,
          updatedFields: Object.keys(updateData),
        },
      },
    });

    return NextResponse.json({
      data: {
        id: updated.id,
        name: updated.name,
        status: updated.status,
        sellingPriceKmf: updated.sellingPriceKmf.toString(),
      },
      message:
        parsed.data.status === "PUBLISHED" && Object.keys(updateData).length <= 2
          ? "Produit publié sur ABD-ECOM Store !"
          : "Produit mis à jour avec succès !",
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors de la mise à jour du produit.",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || !hasPermission(user.role, "products:write")) {
      return NextResponse.json(
        { error: "Permission products:write requise." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const tenantId = user.tenantId || DEFAULT_TENANT_ID;

    const existing = await prisma.product.findFirst({
      where: { id, tenantId },
      include: { images: { select: { cloudinaryPublicId: true } } },
    });

    if (!existing) {
      return NextResponse.json({ error: "Produit introuvable." }, { status: 404 });
    }

    await prisma.product.delete({ where: { id: existing.id } });

    // Nettoyage asynchrone des images Cloudinary associées
    await Promise.all(
      existing.images
        .filter((i) => i.cloudinaryPublicId)
        .map((i) => deleteProductImage(i.cloudinaryPublicId as string).catch(() => false))
    );

    await prisma.auditLog.create({
      data: {
        tenantId,
        actorId: user.id,
        actorEmail: user.email,
        action: "DELETE_PRODUCT",
        entityType: "Product",
        entityId: existing.id,
        metadata: { name: existing.name, slug: existing.slug },
      },
    });

    return NextResponse.json({
      data: { deleted: true, id: existing.id },
      message: `Produit « ${existing.name} » supprimé.`,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Impossible de supprimer le produit." },
      { status: 500 }
    );
  }
}
