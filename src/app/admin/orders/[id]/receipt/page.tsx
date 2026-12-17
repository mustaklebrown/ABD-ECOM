import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import { formatKmf } from "@/lib/currency";
import { formatDateTimeFr } from "@/lib/utils";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Button } from "@/components/ui/button";
import { PrintReceiptButton } from "@/components/admin/print-receipt-button";
import {
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
  type OrderStatusCode,
  type PaymentStatusCode,
} from "@/modules/orders/order-status";
import { STORE_PHONE_DISPLAY } from "@/lib/store-contact";

export const dynamic = "force-dynamic";

export default async function AdminOrderReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const order = await prisma.order.findFirst({
    where: { id, tenantId: DEFAULT_TENANT_ID },
    include: { items: true },
  });

  if (!order) {
    notFound();
  }

  const statusMeta =
    ORDER_STATUS_META[order.status as OrderStatusCode] ||
    ORDER_STATUS_META.PENDING;
  const payMeta =
    PAYMENT_STATUS_META[order.paymentStatus as PaymentStatusCode] ||
    PAYMENT_STATUS_META.PENDING;

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between print:hidden">
        <Button asChild variant="outline" size="sm">
          <Link href="/admin/orders">
            <ArrowLeft className="h-4 w-4" />
            Retour aux commandes
          </Link>
        </Button>
        <PrintReceiptButton />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm space-y-6 print:border-0 print:shadow-none print:p-0">
        {/* En-tête Facture / Bon de livraison */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
          <div className="space-y-2">
            <BrandLogo
              variant="light"
              size="md"
              subtitle="Union des Comores • KMF"
            />
            <p className="text-xs text-slate-500">
              Moroni, Union des Comores • Tél : {STORE_PHONE_DISPLAY}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-orange">
              Bon de commande &amp; Livraison
            </p>
            <p className="font-mono text-2xl font-black text-brand-navy">
              #{order.orderNumber}
            </p>
            <p className="text-xs text-slate-500">
              Date : {formatDateTimeFr(order.createdAt)}
            </p>
          </div>
        </div>

        {/* Coordonnées client & Statut */}
        <div className="grid gap-6 sm:grid-cols-2 text-xs">
          <div className="rounded-xl bg-slate-50 p-4 space-y-1">
            <p className="font-bold uppercase tracking-wider text-slate-500 text-[10px]">
              Destinataire
            </p>
            <p className="text-sm font-bold text-brand-navy">
              {order.customerName}
            </p>
            <p className="text-slate-700">Tél : {order.customerPhone}</p>
            <p className="text-slate-700">
              {order.deliveryAddress}, {order.city} ({order.island})
            </p>
            {order.deliveryNotes && (
              <p className="text-amber-800 pt-1">Note : {order.deliveryNotes}</p>
            )}
          </div>

          <div className="rounded-xl bg-slate-50 p-4 space-y-1">
            <p className="font-bold uppercase tracking-wider text-slate-500 text-[10px]">
              Règlement &amp; Statut
            </p>
            <p className="text-slate-700">
              <strong>Mode :</strong>{" "}
              {PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod}
            </p>
            <p className="text-slate-700">
              <strong>Paiement :</strong> {payMeta.label}
            </p>
            <p className="text-slate-700">
              <strong>Livraison :</strong> {statusMeta.label}
            </p>
          </div>
        </div>

        {/* Tableau des articles */}
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b-2 border-brand-navy text-brand-navy">
              <th className="py-2.5 font-bold">Article</th>
              <th className="py-2.5 font-bold text-center">Qté</th>
              <th className="py-2.5 font-bold text-right">Prix unitaire</th>
              <th className="py-2.5 font-bold text-right">Total (KMF)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {order.items.map((item) => (
              <tr key={item.id}>
                <td className="py-3 font-medium text-slate-900">
                  {item.productNameSnapshot}
                </td>
                <td className="py-3 text-center">{item.quantity}</td>
                <td className="py-3 text-right font-mono">
                  {formatKmf(item.unitPriceKmf.toString())}
                </td>
                <td className="py-3 text-right font-mono font-bold text-brand-navy">
                  {formatKmf(item.totalPriceKmf.toString())}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totaux */}
        <div className="border-t border-slate-200 pt-4 flex justify-end">
          <div className="w-full max-w-xs space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Sous-total articles</span>
              <span className="font-mono">
                {formatKmf(order.subtotalKmf.toString())}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Livraison &amp; Douane</span>
              <span className="font-mono">
                {Number(order.shippingFeeKmf) > 0
                  ? formatKmf(order.shippingFeeKmf.toString())
                  : "Inclus"}
              </span>
            </div>
            <div className="flex justify-between items-baseline border-t border-slate-200 pt-2 text-base font-black text-brand-navy">
              <span>Total TTC</span>
              <span className="font-mono">
                {formatKmf(order.totalAmountKmf.toString())}
              </span>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4 text-center text-[11px] text-slate-400">
          Merci pour votre confiance — ABD-ECOM • Union des Comores (KMF)
        </div>
      </div>
    </div>
  );
}
