import { NextResponse } from "next/server";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/permissions";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  parseOrderStatusHistory,
  type OrderStatusCode,
} from "@/modules/orders/order-status";

function sanitizePublicOrder(o: {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  island: string;
  city: string;
  deliveryAddress: string;
  deliveryNotes: string | null;
  subtotalKmf: { toString(): string };
  shippingFeeKmf: { toString(): string };
  discountKmf: { toString(): string };
  totalAmountKmf: { toString(): string };
  paymentMethod: string;
  paymentStatus: string;
  status: string;
  statusHistory: unknown;
  createdAt: Date;
  updatedAt: Date;
  items: Array<{
    id: string;
    productNameSnapshot: string;
    variantNameSnapshot: string | null;
    quantity: number;
    unitPriceKmf: { toString(): string };
    totalPriceKmf: { toString(): string };
  }>;
}) {
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    customerName: o.customerName,
    customerPhone: o.customerPhone,
    island: o.island,
    city: o.city,
    deliveryAddress: o.deliveryAddress,
    deliveryNotes: o.deliveryNotes,
    subtotalKmf: o.subtotalKmf.toString(),
    shippingFeeKmf: o.shippingFeeKmf.toString(),
    discountKmf: o.discountKmf.toString(),
    totalAmountKmf: o.totalAmountKmf.toString(),
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    status: o.status,
    statusHistory: parseOrderStatusHistory(
      o.statusHistory,
      o.status as OrderStatusCode,
      o.createdAt.toISOString()
    ),
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
    items: o.items.map((item) => ({
      id: item.id,
      productNameSnapshot: item.productNameSnapshot,
      variantNameSnapshot: item.variantNameSnapshot,
      quantity: item.quantity,
      unitPriceKmf: item.unitPriceKmf.toString(),
      totalPriceKmf: item.totalPriceKmf.toString(),
    })),
  };
}

export async function GET(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`order:lookup:${ip}`, 30, 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Trop de requêtes de suivi. Patientez quelques secondes." },
        { status: 429 }
      );
    }

    const { searchParams } = new URL(request.url);
    const rawQuery = searchParams.get("q")?.trim();
    const mine = searchParams.get("mine") === "1";

    if (mine) {
      const user = await getCurrentUser();
      if (!user) {
        return NextResponse.json({ data: [] });
      }
      const userOrders = await prisma.order.findMany({
        where: {
          tenantId: DEFAULT_TENANT_ID,
          OR: [
            { userId: user.id },
            ...(user.email ? [{ customerEmail: user.email }] : []),
          ],
        },
        include: { items: true },
        orderBy: { createdAt: "desc" },
        take: 20,
      });

      return NextResponse.json({
        data: userOrders.map(sanitizePublicOrder),
      });
    }

    if (!rawQuery) {
      return NextResponse.json(
        {
          error:
            "Veuillez fournir un numéro de commande ou un numéro de téléphone.",
        },
        { status: 400 }
      );
    }

    const cleanedOrderNum = rawQuery.replace(/^#+/, "").trim();
    const phoneDigits = rawQuery.replace(/[^\d+]/g, "");

    const orders = await prisma.order.findMany({
      where: {
        tenantId: DEFAULT_TENANT_ID,
        OR: [
          { orderNumber: { equals: cleanedOrderNum, mode: "insensitive" } },
          { orderNumber: { contains: cleanedOrderNum, mode: "insensitive" } },
          { customerPhone: { contains: rawQuery } },
          ...(phoneDigits.length >= 6
            ? [{ customerPhone: { contains: phoneDigits } }]
            : []),
        ],
      },
      include: {
        items: true,
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    return NextResponse.json({
      data: orders.map(sanitizePublicOrder),
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Impossible de rechercher la commande.",
      },
      { status: 500 }
    );
  }
}
