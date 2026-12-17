import React from "react";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import { getSourcingEstimatorSettings } from "@/modules/logistics/sourcing-config.server";
import { SourcingEstimatorConfigCard } from "@/components/admin/sourcing-estimator-config-card";
import {
  AdminRequestsWorkspace,
  type AdminSourcingRequestDTO,
} from "@/components/admin/admin-requests-workspace";

export const dynamic = "force-dynamic";

export default async function AdminRequestsPage() {
  let requests: AdminSourcingRequestDTO[] = [];

  const [initialConfig, rawRequests] = await Promise.all([
    getSourcingEstimatorSettings(DEFAULT_TENANT_ID),
    prisma.sourcingRequest
      .findMany({
        where: { tenantId: DEFAULT_TENANT_ID },
        orderBy: { createdAt: "desc" },
        take: 100,
      })
      .catch(() => []),
  ]);

  requests = rawRequests.map((r) => ({
    id: r.id,
    requestNumber: r.requestNumber,
    sourceUrl: r.sourceUrl,
    platform: r.platform,
    productName: r.productName,
    quantity: r.quantity,
    variantNotes: r.variantNotes,
    shippingMethod: r.shippingMethod,
    estimatedWeightKg: r.estimatedWeightKg.toString(),
    estimatedTotalKmf: r.estimatedTotalKmf.toString(),
    quotedPriceKmf: r.quotedPriceKmf ? r.quotedPriceKmf.toString() : null,
    customerName: r.customerName,
    customerPhone: r.customerPhone,
    island: r.island,
    city: r.city,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-brand-navy">
          Demandes d&apos;Achat Sur Mesure (Agent Chine → Comores)
        </h1>
        <p className="text-sm text-slate-600">
          Configurez vos tarifs de fret et frais d&apos;achat sur mesure, puis validez les liens Alibaba / 1688 envoyés par vos clients.
        </p>
      </div>

      <SourcingEstimatorConfigCard initialConfig={initialConfig} />

      <AdminRequestsWorkspace initialRequests={requests} />
    </div>
  );
}
