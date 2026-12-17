import Decimal from "decimal.js";
import type { RoundingStrategy, SupportedCurrency } from "@/types";

// Configuration globale Decimal.js pour calculs financiers exacts
Decimal.set({
  precision: 28,
  rounding: Decimal.ROUND_HALF_UP,
});

/**
 * Convertit un montant de manière sécurisée en instance Decimal.
 * N'utilise jamais de flottants binaires intermédiaires.
 */
export function toDecimal(value: Decimal.Value | null | undefined): Decimal {
  if (value === null || value === undefined || value === "") {
    return new Decimal(0);
  }
  try {
    return new Decimal(value.toString());
  } catch {
    return new Decimal(0);
  }
}

/**
 * Applique l'arrondi commercial au prix de vente en KMF (Franc Comorien).
 * - NEAREST_100 : arrondi au multiple de 100 KMF supérieur ou le plus proche
 * - NEAREST_500 : arrondi au multiple de 500 KMF supérieur ou le plus proche
 */
export function applyKmfRounding(
  amountKmf: Decimal.Value,
  mode: RoundingStrategy = "NEAREST_100"
): Decimal {
  const value = toDecimal(amountKmf);
  if (value.lte(0)) return new Decimal(0);

  if (mode === "NONE") {
    return value.toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
  }

  const step = mode === "NEAREST_500" ? new Decimal(500) : new Decimal(100);
  return value.div(step).toDecimalPlaces(0, Decimal.ROUND_CEIL).mul(step);
}

/**
 * Convertit un montant en devise fournisseur (USD, EUR, CNY) vers KMF
 * à l'aide du taux de change fourni.
 */
export function convertToKmf(
  amount: Decimal.Value,
  exchangeRate: Decimal.Value
): Decimal {
  const decAmount = toDecimal(amount);
  const decRate = toDecimal(exchangeRate);
  if (decAmount.lte(0) || decRate.lte(0)) {
    return new Decimal(0);
  }
  return decAmount.mul(decRate).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
}

/**
 * Formate un montant en Franc Comorien (KMF) selon les conventions locales.
 * Exemple : "12 500 KMF"
 */
export function formatKmf(amount: Decimal.Value | null | undefined): string {
  const dec = toDecimal(amount).toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
  const formattedNumber = new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(dec.toFixed(0)));

  return `${formattedNumber} KMF`;
}

/**
 * Formate un montant dans une devise étrangère (USD, EUR, CNY, KMF).
 */
export function formatCurrency(
  amount: Decimal.Value | null | undefined,
  currency: SupportedCurrency = "KMF"
): string {
  if (currency === "KMF") {
    return formatKmf(amount);
  }

  const dec = toDecimal(amount).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  const symbols: Record<SupportedCurrency, string> = {
    KMF: "KMF",
    USD: "$",
    EUR: "€",
    CNY: "¥",
  };

  const formattedNumber = new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(dec.toFixed(2)));

  return `${formattedNumber} ${symbols[currency] || currency}`;
}
