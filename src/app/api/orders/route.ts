import { NextResponse } from "next/server";
import { z } from "zod";
import Decimal from "decimal.js";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import { getCurrentUser, hasPermission } from "@/lib/permissions";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  VAS_CATALOG,
  evaluateCouponDiscountKmf,
} from "@/modules/logistics/shipping-estimator";
import { PaymentMethod, PaymentStatus, OrderStatus } from "@/generated/prisma/client";

const createOrderSchema = z.object({
  customerName: z.string().min(2, "Nom complet requis"),
  customerEmail: z.string().email().optional().or(z.literal("")),
  customerPhone: z.string().min(6, "Numéro de téléphone requis"),
  island: z.string().default("Grande Comore (Ngazidja)"),
  city: z.string().min(2, "Ville ou village requis"),
  deliveryAddress: z.string().min(3, "Adresse précise requise"),
  deliveryNotes: z.string().optional(),
  paymentMethod: z.nativeEnum(PaymentMethod).default(PaymentMethod.CASH_ON_DELIVERY),
  couponCode: z.string().trim().max(32).optional(),
  vasIds: z.array(z.string().trim()).max(10).default([]),
  contactConfirmed: z.literal(true, {
    errorMap: () => ({
      message:
        "Vous devez impérativement contacter l'équipe ABD-ECOM (WhatsApp ou téléphone) avant de confirmer votre commande.",
    }),
  }),
  items: z
    .array(
      z.object({
        productId: z.string().optional(),
        productName: z.string().min(1),
        quantity: z.number().int().positive(),
        unitPriceKmf: z.string(),
        unitCostKmf: z.string().optional(),
      })
    )
    .min(1, "Au moins un article est requis"),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || !hasPermission(user.role, "orders:view")) {
      return NextResponse.json(
        { error: "Accès non autorisé." },
        { status: 403 }
      );
    }

    const orders = await prisma.order.findMany({
      where: { tenantId: DEFAULT_TENANT_ID },
      include: { items: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return NextResponse.json({ data: orders });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Impossible de charger les commandes.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`order:create:${ip}`, 10, 10 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Trop de tentatives de commande. Veuillez réessayer dans ${rate.retryAfterSeconds}s.`,
        },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = createOrderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Données de commande invalides", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const user = await getCurrentUser();

    // Calcul précis des montants avec Decimal.js
    let subtotal = new Decimal(0);
    let totalCost = new Decimal(0);

    const orderItemsData = data.items.map((item) => {
      const price = new Decimal(item.unitPriceKmf);
      const cost = new Decimal(item.unitCostKmf || (price.times(0.65).toFixed(2))); // ~35% de marge par défaut
      const itemTotal = price.times(item.quantity);
      const itemMargin = itemTotal.minus(cost.times(item.quantity));

      subtotal = subtotal.plus(itemTotal);
      totalCost = totalCost.plus(cost.times(item.quantity));

      return {
        productId: item.productId?.startsWith("prod-") ? undefined : item.productId,
        productNameSnapshot: item.productName,
        quantity: item.quantity,
        unitPriceKmf: price.toFixed(2),
        unitCostKmf: cost.toFixed(2),
        totalPriceKmf: itemTotal.toFixed(2),
        grossMarginKmf: itemMargin.toFixed(2),
      };
    });

    // Calcul serveur des Services à Valeur Ajoutée (VAS)
    const selectedVas = VAS_CATALOG.filter((v) => data.vasIds.includes(v.id));
    const shippingFee = selectedVas.reduce(
      (acc, v) => acc.plus(v.feeKmf),
      new Decimal(0)
    );

    // Validation serveur du code promo (si fourni)
    let discount = new Decimal(0);
    let appliedCouponId: string | null = null;
    let appliedCouponCode: string | null = null;

    if (data.couponCode) {
      const normalizedCode = data.couponCode.toUpperCase().replace(/\s+/g, "");
      const coupon = await prisma.coupon.findUnique({
        where: {
          tenantId_code: {
            tenantId: DEFAULT_TENANT_ID,
            code: normalizedCode,
          },
        },
      });
      if (coupon) {
        const evalRes = evaluateCouponDiscountKmf(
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
          subtotal.toFixed(2)
        );
        if (evalRes.valid) {
          discount = new Decimal(evalRes.discountKmf);
          appliedCouponId = coupon.id;
          appliedCouponCode = coupon.code;
        }
      }
    }

    const totalAmount = Decimal.max(
      new Decimal(0),
      subtotal.plus(shippingFee).minus(discount)
    );
    const totalGrossMargin = totalAmount.minus(totalCost);

    const extraNotes: string[] = [];
    if (selectedVas.length > 0) {
      extraNotes.push(
        `Services VAS : ${selectedVas.map((v) => v.label).join(", ")}`
      );
    }
    if (appliedCouponCode) {
      extraNotes.push(`Code promo appliqué : ${appliedCouponCode}`);
    }
    const combinedDeliveryNotes = [data.deliveryNotes, ...extraNotes]
      .filter(Boolean)
      .join(" | ");

    const orderNumber = `AE-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    const createdOrder = await prisma.$transaction(async (tx) => {
      if (appliedCouponId) {
        await tx.coupon.update({
          where: { id: appliedCouponId },
          data: { usedCount: { increment: 1 } },
        });
      }

      return tx.order.create({
        data: {
          tenantId: DEFAULT_TENANT_ID,
          orderNumber,
          userId: user?.id,
          customerName: data.customerName,
          customerEmail: data.customerEmail || undefined,
          customerPhone: data.customerPhone,
          island: data.island,
          city: data.city,
          deliveryAddress: data.deliveryAddress,
          deliveryNotes: combinedDeliveryNotes || undefined,
          subtotalKmf: subtotal.toFixed(2),
          shippingFeeKmf: shippingFee.toFixed(2),
          discountKmf: discount.toFixed(2),
          totalAmountKmf: totalAmount.toFixed(2),
          totalCostKmf: totalCost.toFixed(2),
          totalGrossMarginKmf: totalGrossMargin.toFixed(2),
          paymentMethod: data.paymentMethod,
          paymentStatus: PaymentStatus.PENDING,
          status: OrderStatus.PENDING,
          statusHistory: [
            {
              status: OrderStatus.PENDING,
              at: new Date().toISOString(),
              note: "Commande enregistrée après prise de contact client — en attente de validation finale par l'équipe ABD-ECOM.",
            },
          ],
          items: {
            create: orderItemsData,
          },
        },
        include: {
          items: true,
        },
      });
    });

    return NextResponse.json({
      success: true,
      data: {
        id: createdOrder.id,
        orderNumber: createdOrder.orderNumber,
        totalAmountKmf: createdOrder.totalAmountKmf.toString(),
        status: createdOrder.status,
      },
      message: `Votre commande #${createdOrder.orderNumber} a été enregistrée avec succès !`,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Impossible d'enregistrer la commande.",
      },
      { status: 500 }
    );
  }
}