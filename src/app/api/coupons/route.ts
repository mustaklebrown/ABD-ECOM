import { NextResponse } from "next/server";
import { CouponDiscountType } from "@/generated/prisma/client";
import Decimal from "decimal.js";
import { z } from "zod";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/permissions";

const createCouponSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, "Le code doit contenir au moins 3 caractères.")
    .max(32)
    .transform((v) => v.toUpperCase().replace(/\s+/g, "")),
  description: z.string().trim().max(200).optional().nullable(),
  discountType: z.nativeEnum(CouponDiscountType).default(CouponDiscountType.PERCENTAGE),
  discountValue: z.union([z.string(), z.number()]).refine((v) => Number(v) > 0, {
    message: "La valeur de réduction doit être positive.",
  }),
  minOrderKmf: z.union([z.string(), z.number()]).default("0"),
  maxUses: z.coerce.number().int().positive().nullable().optional(),
  expiresAt: z.string().optional().nullable(),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "STAFF")) {
      return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
    }

    const coupons = await prisma.coupon.findMany({
      where: { tenantId: user.tenantId || DEFAULT_TENANT_ID },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ data: coupons });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "STAFF")) {
      return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
    }

    const body = await request.json();
    const parsed = createCouponSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Données coupon invalides." },
        { status: 400 }
      );
    }

    const tenantId = user.tenantId || DEFAULT_TENANT_ID;
    const d = parsed.data;

    if (
      d.discountType === CouponDiscountType.PERCENTAGE &&
      Number(d.discountValue) > 90
    ) {
      return NextResponse.json(
        { error: "Une remise en pourcentage ne peut pas dépasser 90 %." },
        { status: 400 }
      );
    }

    const coupon = await prisma.coupon.create({
      data: {
        tenantId,
        code: d.code,
        description: d.description || null,
        discountType: d.discountType,
        discountValue: new Decimal(d.discountValue).toFixed(2),
        minOrderKmf: new Decimal(d.minOrderKmf || 0).toFixed(2),
        maxUses: d.maxUses ?? null,
        expiresAt: d.expiresAt ? new Date(d.expiresAt) : null,
        isActive: true,
      },
    });

    return NextResponse.json(
      {
        data: coupon,
        message: `Code promo ${coupon.code} créé avec succès !`,
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error && error.message.includes("Unique")
            ? "Ce code promo existe déjà."
            : error instanceof Error
            ? error.message
            : "Impossible de créer le coupon.",
      },
      { status: 500 }
    );
  }
}
