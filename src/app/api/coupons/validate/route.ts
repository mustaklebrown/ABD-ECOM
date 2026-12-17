import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { evaluateCouponDiscountKmf } from "@/modules/logistics/shipping-estimator";

const validateSchema = z.object({
  code: z.string().trim().min(2),
  subtotalKmf: z.union([z.string(), z.number()]),
});

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`coupon:validate:${ip}`, 25, 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Trop d'essais de code promo. Patientez quelques secondes." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = validateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Veuillez saisir un code promo valide." },
        { status: 400 }
      );
    }

    const normalizedCode = parsed.data.code.toUpperCase().replace(/\s+/g, "");
    const coupon = await prisma.coupon.findUnique({
      where: {
        tenantId_code: {
          tenantId: DEFAULT_TENANT_ID,
          code: normalizedCode,
        },
      },
    });

    if (!coupon) {
      return NextResponse.json(
        { error: `Code promo « ${normalizedCode} » introuvable.` },
        { status: 404 }
      );
    }

    const evaluation = evaluateCouponDiscountKmf(
      {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue.toString(),
        minOrderKmf: coupon.minOrderKmf.toString(),
        maxUses: coupon.maxUses,
        usedCount: coupon.usedCount,
        isActive: coupon.isActive,
        expiresAt: coupon.expiresAt,
      },
      parsed.data.subtotalKmf
    );

    if (!evaluation.valid) {
      return NextResponse.json(
        { error: evaluation.reason || "Code promo non applicable." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      data: {
        code: coupon.code,
        description: coupon.description,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue.toString(),
        discountKmf: evaluation.discountKmf,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur de validation coupon." },
      { status: 500 }
    );
  }
}
