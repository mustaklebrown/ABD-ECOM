import React from "react";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import {
  AdminOrdersWorkspace,
  type AdminOrderDTO,
} from "@/components/admin/admin-orders-workspace";
import {
  parseOrderStatusHistory,
  type OrderStatusCode,
  type PaymentStatusCode,
} from "@/modules/orders/order-status";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  let orders: AdminOrderDTO[] = [];

  try {
    const raw = await prisma.order.findMany({
      where: { tenantId: DEFAULT_TENANT_ID },
      include: { items: true },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    orders = raw.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customerName: o.customerName,
      customerEmail: o.customerEmail,
      customerPhone: o.customerPhone,
      island: o.island,
      city: o.city,
      deliveryAddress: o.deliveryAddress,
      deliveryNotes: o.deliveryNotes,
      subtotalKmf: o.subtotalKmf.toString(),
      shippingFeeKmf: o.shippingFeeKmf.toString(),
      totalAmountKmf: o.totalAmountKmf.toString(),
      totalGrossMarginKmf: o.totalGrossMarginKmf.toString(),
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus as PaymentStatusCode,
      status: o.status as OrderStatusCode,
      statusHistory: parseOrderStatusHistory(
        o.statusHistory,
        o.status as OrderStatusCode,
        o.createdAt.toISOString()
      ),
      createdAt: o.createdAt.toISOString(),
      items: o.items.map((item) => ({
        id: item.id,
        productNameSnapshot: item.productNameSnapshot,
        variantNameSnapshot: item.variantNameSnapshot,
        quantity: item.quantity,
        unitPriceKmf: item.unitPriceKmf.toString(),
        totalPriceKmf: item.totalPriceKmf.toString(),
      })),
    }));
  } catch {
    orders = [];
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-brand-navy">
          Gestion &amp; Suivi des Commandes (Union des Comores)
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Pilotez l&apos;avancement des commandes en KMF, mettez à jour les statuts de livraison et partagez le suivi temps réel avec vos clients.
        </p>
      </div>

      <AdminOrdersWorkspace initialOrders={orders} />
    </div>
  );
}
