import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import {
  DEFAULT_SOURCING_ESTIMATOR_SETTINGS,
  FALLBACK_EXCHANGE_RATES,
  type SourcingEstimatorSettings,
} from "@/modules/logistics/shipping-estimator";
import type { RoundingStrategy, SupportedCurrency } from "@/types";

export function mapConfigRowToSettings(row: {
  airRatePerKgKmf: { toString(): string };
  airMinFreightKmf: { toString(): string };
  airEstimatedDays: string;
  seaRatePerKgKmf: { toString(): string };
  seaMinFreightKmf: { toString(): string };
  seaEstimatedDays: string;
  ngazidjaSurchargeKmf: { toString(): string };
  anjouanSurchargeKmf: { toString(): string };
  moheliSurchargeKmf: { toString(): string };
  customsPercent: { toString(): string };
  serviceFeePercent: { toString(): string };
  serviceFeeMinKmf: { toString(): string };
  otherFixedFeeKmf: { toString(): string };
  otherFeeLabel: string;
  roundingMode: string;
}): SourcingEstimatorSettings {
  return {
    airRatePerKgKmf: row.airRatePerKgKmf.toString(),
    airMinFreightKmf: row.airMinFreightKmf.toString(),
    airEstimatedDays: row.airEstimatedDays,
    seaRatePerKgKmf: row.seaRatePerKgKmf.toString(),
    seaMinFreightKmf: row.seaMinFreightKmf.toString(),
    seaEstimatedDays: row.seaEstimatedDays,
    ngazidjaSurchargeKmf: row.ngazidjaSurchargeKmf.toString(),
    anjouanSurchargeKmf: row.anjouanSurchargeKmf.toString(),
    moheliSurchargeKmf: row.moheliSurchargeKmf.toString(),
    customsPercent: row.customsPercent.toString(),
    serviceFeePercent: row.serviceFeePercent.toString(),
    serviceFeeMinKmf: row.serviceFeeMinKmf.toString(),
    otherFixedFeeKmf: row.otherFixedFeeKmf.toString(),
    otherFeeLabel: row.otherFeeLabel,
    roundingMode: row.roundingMode as RoundingStrategy,
  };
}

export async function getSourcingEstimatorSettings(
  tenantId: string = DEFAULT_TENANT_ID
): Promise<SourcingEstimatorSettings> {
  try {
    const row = await prisma.sourcingEstimatorConfig.findUnique({
      where: { tenantId },
    });
    if (!row) {
      return DEFAULT_SOURCING_ESTIMATOR_SETTINGS;
    }
    return mapConfigRowToSettings(row);
  } catch {
    return DEFAULT_SOURCING_ESTIMATOR_SETTINGS;
  }
}

export async function getActiveExchangeRatesMap(
  tenantId: string = DEFAULT_TENANT_ID
): Promise<Record<SupportedCurrency, string>> {
  const result: Record<SupportedCurrency, string> = { ...FALLBACK_EXCHANGE_RATES };
  try {
    const rows = await prisma.exchangeRate.findMany({
      where: {
        tenantId,
        targetCurrency: "KMF",
        isActive: true,
      },
      orderBy: { effectiveFrom: "desc" },
    });
    for (const r of rows) {
      const code = r.baseCurrency as SupportedCurrency;
      if (code === "USD" || code === "EUR" || code === "CNY") {
        result[code] = r.rate.toString();
      }
    }
  } catch {
    // fallback rates remain active
  }
  return result;
}
