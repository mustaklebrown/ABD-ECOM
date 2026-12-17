import React from "react";
import { requireAdminAccess } from "@/lib/permissions";
import { DEFAULT_TENANT_ID } from "@/lib/prisma";
import { getExchangeRatesOverview } from "@/modules/pricing/currency.service";
import { CurrencyWorkspace } from "@/components/admin/currency-workspace";

export const dynamic = "force-dynamic";

export default async function AdminCurrenciesPage() {
  const user = await requireAdminAccess("pricing:view");
  const tenantId = user.tenantId || DEFAULT_TENANT_ID;

  let data: Awaited<ReturnType<typeof getExchangeRatesOverview>> = {
    activeRates: [],
    history: [],
  };

  try {
    data = await getExchangeRatesOverview(tenantId);
  } catch {
    // Fallback propre si la DB est indisponible
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-brand-navy">
          Gestion des Devises & Taux de Change (KMF)
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Pilotage des taux fournisseurs (<strong>USD</strong>, <strong>EUR</strong>, <strong>CNY</strong>) vers le{" "}
          <strong>Franc Comorien (KMF)</strong> avec historique complet et dates de validité.
        </p>
      </div>

      <CurrencyWorkspace
        activeRates={data.activeRates}
        history={data.history}
      />
    </div>
  );
}
