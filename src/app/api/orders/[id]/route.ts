import { NextResponse } from "next/server";
import { OrderStatus, PaymentStatus } from "@/generated/prisma/client";
import { z } from "zod";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import { getCurrentUser, hasPermission } from "@/lib/permissions";
import {
  ORDER_STATUS_META,
  parseOrderStatusHistory,
  type OrderStatusCode,
} from "@/modules/orders/order-status";

const updateOrderSchema = z.object({
  status: z.nativeEnum(OrderStatus).optional(),
  paymentStatus: z.nativeEnum(PaymentStatus).optional(),
  note: z.string().trim().max(300).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (
      !user ||
      (!hasPermission(user.role, "orders:manage") &&
        user.role !== "ADMIN" &&
        user.role !== "STAFF")
    ) {
      return NextResponse.json(
        { error: "Accès refusé. Rôle ADMIN ou STAFF requis." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateOrderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Statut de commande ou de paiement invalide." },
        { status: 400 }
      );
    }

    const tenantId = user.tenantId || DEFAULT_TENANT_ID;
    const existing = await prisma.order.findFirst({
      where: { id, tenantId },
      include: { items: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Commande introuvable." },
        { status: 404 }
      );
    }

    const now = new Date();
    const nextStatus = parsed.data.status ?? existing.status;
    let nextPaymentStatus = parsed.data.paymentStatus ?? existing.paymentStatus;

    // Si livrée en Cash on Delivery et aucun statut paiement explicitement fourni, marquer comme payée
    if (
      parsed.data.status === OrderStatus.DELIVERED &&
      !parsed.data.paymentStatus &&
      existing.paymentMethod === "CASH_ON_DELIVERY" &&
      existing.paymentStatus === PaymentStatus.PENDING
    ) {
      nextPaymentStatus = PaymentStatus.PAID;
    }

    const currentHistory = parseOrderStatusHistory(
      existing.statusHistory,
      existing.status as OrderStatusCode,
      existing.createdAt.toISOString()
    );

    const statusChanged = nextStatus !== existing.status;
    const noteText =
      parsed.data.note ||
      (statusChanged
        ? ORDER_STATUS_META[nextStatus as OrderStatusCode]?.description
        : undefined);

    const updatedHistory =
      statusChanged || parsed.data.note
        ? [
            ...currentHistory,
            {
              status: nextStatus as OrderStatusCode,
              at: now.toISOString(),
              note: noteText,
              actor: user.name || user.email,
            },
          ]
        : currentHistory;

    const STOCK_DEDUCTED_STATES = new Set<OrderStatus>([
      OrderStatus.CONFIRMED,
      OrderStatus.PROCESSING,
      OrderStatus.SHIPPED,
      OrderStatus.DELIVERED,
    ]);
    const wasDeducted = STOCK_DEDUCTED_STATES.has(existing.status);
    const shouldBeDeducted = STOCK_DEDUCTED_STATES.has(nextStatus);

    const updated = await prisma.$transaction(async (tx) => {
      // Décrémentation automatique du stock à la confirmation (sans jamais passer en négatif)
      if (!wasDeducted && shouldBeDeducted) {
        for (const item of existing.items) {
          if (!item.productId) continue;
          const prod = await tx.product.findUnique({
            where: { id: item.productId },
            select: { stockQuantity: true },
          });
          if (prod) {
            await tx.product.update({
              where: { id: item.productId },
              data: {
                stockQuantity: Math.max(0, prod.stockQuantity - item.quantity),
              },
            });
          }
        }
      }

      // Restauration du stock si une commande confirmée est annulée ou retournée
      if (
        wasDeducted &&
        (nextStatus === OrderStatus.CANCELLED ||
          nextStatus === OrderStatus.RETURNED)
      ) {
        for (const item of existing.items) {
          if (!item.productId) continue;
          await tx.product.updateMany({
            where: { id: item.productId },
            data: { stockQuantity: { increment: item.quantity } },
          });
        }
      }

      return tx.order.update({
        where: { id: existing.id },
        data: {
          status: nextStatus,
          paymentStatus: nextPaymentStatus,
          statusHistory: JSON.parse(JSON.stringify(updatedHistory)),
          confirmedAt:
            nextStatus === OrderStatus.CONFIRMED
              ? existing.confirmedAt ?? now
              : existing.confirmedAt,
          shippedAt:
            nextStatus === OrderStatus.SHIPPED
              ? existing.shippedAt ?? now
              : existing.shippedAt,
          deliveredAt:
            nextStatus === OrderStatus.DELIVERED
              ? existing.deliveredAt ?? now
              : existing.deliveredAt,
          cancelledAt:
            nextStatus === OrderStatus.CANCELLED
              ? existing.cancelledAt ?? now
              : existing.cancelledAt,
        },
        include: { items: true },
      });
    });

    await prisma.auditLog.create({
      data: {
        tenantId,
        actorId: user.id,
        actorEmail: user.email,
        action: "UPDATE_ORDER_STATUS",
        entityType: "Order",
        entityId: updated.id,
        metadata: {
          orderNumber: updated.orderNumber,
          previousStatus: existing.status,
          newStatus: updated.status,
          previousPaymentStatus: existing.paymentStatus,
          newPaymentStatus: updated.paymentStatus,
          note: parsed.data.note || null,
        },
      },
    });

    return NextResponse.json({
      data: {
        id: updated.id,
        orderNumber: updated.orderNumber,
        status: updated.status,
        paymentStatus: updated.paymentStatus,
        statusHistory: updatedHistory,
      },
      message: `Commande #${updated.orderNumber} mise à jour (${ORDER_STATUS_META[updated.status as OrderStatusCode]?.label || updated.status}).`,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Impossible de mettre à jour la commande.",
      },
      { status: 500 }
    );
  }
}
