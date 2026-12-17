import { CurrencyCode } from "@/generated/prisma/client";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import { toDecimal } from "@/lib/currency";
import {
  createExchangeRateSchema,
  type CreateExchangeRateInput,
} from "./pricing.schema";
import type { SessionUser, SupportedCurrency } from "@/types";

const FALLBACK_RATES_TO_KMF: Record<SupportedCurrency, string> = {
  KMF: "1",
  USD: "455.000000",
  EUR: "491.967750",
  CNY: "63.500000",
};

export interface ExchangeRateItem {
  id: string;
  baseCurrency: string;
  targetCurrency: string;
  rate: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  isActive: boolean;
  source: string;
  notes: string | null;
  createdAt: string;
}

export async function getExchangeRatesOverview(
  tenantId: string = DEFAULT_TENANT_ID
): Promise<{
  activeRates: ExchangeRateItem[];
  history: ExchangeRateItem[];
}> {
  const allRates = await prisma.exchangeRate.findMany({
    where: { tenantId },
    orderBy: [{ isActive: "desc" }, { effectiveFrom: "desc" }, { createdAt: "desc" }],
    take: 60,
  });

  const mapped: ExchangeRateItem[] = allRates.map((r) => ({
    id: r.id,
    baseCurrency: r.baseCurrency,
    targetCurrency: r.targetCurrency,
    rate: r.rate.toString(),
    effectiveFrom: r.effectiveFrom.toISOString(),
    effectiveTo: r.effectiveTo ? r.effectiveTo.toISOString() : null,
    isActive: r.isActive,
    source: r.source,
    notes: r.notes,
    createdAt: r.createdAt.toISOString(),
  }));

  return {
    activeRates: mapped.filter((r) => r.isActive),
    history: mapped,
  };
}

export async function getActiveRateForCurrency(
  tenantId: string,
  currency: SupportedCurrency
): Promise<string> {
  if (currency === "KMF") return "1";

  const rateRecord = await prisma.exchangeRate.findFirst({
    where: {
      tenantId,
      baseCurrency: currency as CurrencyCode,
      targetCurrency: CurrencyCode.KMF,
      isActive: true,
    },
    orderBy: { effectiveFrom: "desc" },
  });

  if (!rateRecord) {
    return FALLBACK_RATES_TO_KMF[currency];
  }

  return rateRecord.rate.toString();
}

/**
 * Enregistre un nouveau taux de change pour une devise fournisseur (USD, EUR, CNY -> KMF),
 * archive l'ancien taux actif avec sa date de fin de validité (effectiveTo)
 * et journalise l'opération dans AuditLog.
 */
export async function updateGlobalExchangeRate(
  rawInput: CreateExchangeRateInput,
  user: SessionUser
) {
  const input = createExchangeRateSchema.parse(rawInput);
  const tenantId = user.tenantId || DEFAULT_TENANT_ID;
  const effectiveFromDate = input.effectiveFrom
    ? new Date(input.effectiveFrom)
    : new Date();
  const formattedRate = toDecimal(input.rate).toFixed(6);

  const createdRate = await prisma.$transaction(async (tx) => {
    // 1. Clôture les taux actifs précédents pour cette devise
    await tx.exchangeRate.updateMany({
      where: {
        tenantId,
        baseCurrency: input.baseCurrency as CurrencyCode,
        targetCurrency: CurrencyCode.KMF,
        isActive: true,
      },
      data: {
        isActive: false,
        effectiveTo: effectiveFromDate,
      },
    });

    // 2. Crée le nouveau taux actif
    const nextRate = await tx.exchangeRate.create({
      data: {
        tenantId,
        baseCurrency: input.baseCurrency as CurrencyCode,
        targetCurrency: CurrencyCode.KMF,
        rate: formattedRate,
        effectiveFrom: effectiveFromDate,
        isActive: true,
        source: "MANUAL_DASHBOARD",
        notes:
          input.notes ||
          `Mise à jour manuelle du taux ${input.baseCurrency} -> KMF`,
        createdById: user.id,
      },
    });

    // 3. Journalisation de sécurité
    await tx.auditLog.create({
      data: {
        tenantId,
        actorId: user.id,
        actorEmail: user.email,
        action: "UPDATE_EXCHANGE_RATE",
        entityType: "ExchangeRate",
        entityId: nextRate.id,
        metadata: {
          baseCurrency: nextRate.baseCurrency,
          targetCurrency: nextRate.targetCurrency,
          rate: nextRate.rate.toString(),
          effectiveFrom: nextRate.effectiveFrom.toISOString(),
        },
      },
    });

    return nextRate;
  });

  return {
    id: createdRate.id,
    baseCurrency: createdRate.baseCurrency,
    targetCurrency: createdRate.targetCurrency,
    rate: createdRate.rate.toString(),
    effectiveFrom: createdRate.effectiveFrom.toISOString(),
    isActive: createdRate.isActive,
  };
}
