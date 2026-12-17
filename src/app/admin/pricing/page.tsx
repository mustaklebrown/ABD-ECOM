import React from "react";
import { requireAdminAccess } from "@/lib/permissions";
import { DEFAULT_TENANT_ID } from "@/lib/prisma";
import { getPricingOverview } from "@/modules/pricing/pricing.service";
import { PricingWorkspace } from "@/components/admin/pricing-workspace";

export const dynamic = "force-dynamic";

export default async function AdminPricingPage() {
  const user = await requireAdminAccess("pricing:view");
  const tenantId = user.tenantId || DEFAULT_TENANT_ID;

  let overview: Awaited<ReturnType<typeof getPricingOverview>> = {
    rules: [],
    snapshots: [],
    products: [],
    categories: [],
    activeRates: [],
    rateHistory: [],
  };

  try {
    overview = await getPricingOverview(tenantId);
  } catch {
    // Fallback propre si la DB est indisponible
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-brand-navy">
          Moteur de Tarification (Pricing Engine • KMF)
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Calcul exact en Franc Comorien via <strong>Decimal.js</strong>. Ordre de priorité des règles :{" "}
          <strong>1. Produit</strong> → <strong>2. Catégorie</strong> → <strong>3. Globale</strong>.
        </p>
      </div>

      <PricingWorkspace
        initialRules={overview.rules}
        initialSnapshots={overview.snapshots}
        initialProducts={overview.products}
        initialCategories={overview.categories}
        activeRates={overview.activeRates}
        rateHistory={overview.rateHistory}
      />
    </div>
  );
}
