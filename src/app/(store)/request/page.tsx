import React from "react";
import { DEFAULT_TENANT_ID } from "@/lib/prisma";
import {
  getActiveExchangeRatesMap,
  getSourcingEstimatorSettings,
} from "@/modules/logistics/sourcing-config.server";
import { SourcingRequestWorkspace } from "@/components/store/sourcing-request-workspace";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Achat Sur Mesure Alibaba & Estimateur KMF — ABD-ECOM",
  description:
    "Collez un lien Alibaba, 1688 ou AliExpress, estimez le fret et la douane Chine → Comores en KMF et commandez sur mesure.",
};

export default async function StoreSourcingRequestPage() {
  const [estimatorConfig, exchangeRates] = await Promise.all([
    getSourcingEstimatorSettings(DEFAULT_TENANT_ID),
    getActiveExchangeRatesMap(DEFAULT_TENANT_ID),
  ]);

  return (
    <SourcingRequestWorkspace
      estimatorConfig={estimatorConfig}
      exchangeRates={exchangeRates}
    />
  );
}
