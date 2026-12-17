import React from "react";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import {
  AdminRequestsWorkspace,
  type AdminSourcingRequestDTO,
} from "@/components/admin/admin-requests-workspace";

export const dynamic = "force-dynamic";

export default async function AdminRequestsPage() {
  let requests: AdminSourcingRequestDTO[] = [];

  try {
    const raw = await prisma.sourcingRequest.findMany({
      where: { tenantId: DEFAULT_TENANT_ID },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    requests = raw.map((r) => ({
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
  } catch {
    requests = [];
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-brand-navy">
          Demandes d&apos;Achat Sur Mesure (Agent Chine → Comores)
        </h1>
        <p className="text-sm text-slate-600">
          Validez les liens Alibaba / 1688 envoyés par vos clients et partagez le devis définitif en KMF sur WhatsApp.
        </p>
      </div>

      <AdminRequestsWorkspace initialRequests={requests} />
    </div>
  );
}
