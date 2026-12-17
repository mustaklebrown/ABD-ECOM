import Decimal from "decimal.js";
import { applyKmfRounding, convertToKmf, toDecimal } from "@/lib/currency";
import type { PricingStrategyType, RoundingStrategy, SupportedCurrency } from "@/types";

export interface PricingCalculationInput {
  supplierPrice: Decimal.Value;
  supplierCurrency: SupportedCurrency;
  exchangeRateToKmf: Decimal.Value;
  shippingCostKmf?: Decimal.Value;
  customsDutyKmf?: Decimal.Value;
  otherFeesKmf?: Decimal.Value;
  strategy: PricingStrategyType;
  marginValue: Decimal.Value;
  roundingMode?: RoundingStrategy;
  promoPriceKmf?: Decimal.Value | null;
}

export interface PricingCalculationResult {
  supplierCostKmf: string;
  shippingCostKmf: string;
  customsDutyKmf: string;
  otherFeesKmf: string;
  totalLandedCostKmf: string;
  rawCalculatedPriceKmf: string;
  finalSellingPriceKmf: string;
  effectivePriceKmf: string;
  grossMarginKmf: string;
  grossMarginPercent: string;
}

export interface RuleCandidate {
  scope: "PRODUCT" | "CATEGORY" | "GLOBAL";
  strategy: PricingStrategyType;
  marginValue: Decimal.Value;
  roundingMode: RoundingStrategy;
}

/**
 * Résout la règle de tarification applicable selon l'ordre de priorité :
 * 1. Règle spécifique au produit (PRODUCT)
 * 2. Règle de catégorie (CATEGORY)
 * 3. Règle globale (GLOBAL)
 */
export function resolvePricingRulePriority(rules: RuleCandidate[]): RuleCandidate {
  const productRule = rules.find((r) => r.scope === "PRODUCT");
  if (productRule) return productRule;

  const categoryRule = rules.find((r) => r.scope === "CATEGORY");
  if (categoryRule) return categoryRule;

  const globalRule = rules.find((r) => r.scope === "GLOBAL");
  if (globalRule) return globalRule;

  return {
    scope: "GLOBAL",
    strategy: "PERCENTAGE",
    marginValue: "35",
    roundingMode: "NEAREST_100",
  };
}

/**
 * Calcule le coût de revient complet (Landed Cost) et le prix de vente en KMF
 * exclusivement avec Decimal.js (aucune perte de précision flottante).
 */
export function calculateProductPricingKmf(
  input: PricingCalculationInput
): PricingCalculationResult {
  const supplierCostKmf =
    input.supplierCurrency === "KMF"
      ? toDecimal(input.supplierPrice).toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
      : convertToKmf(input.supplierPrice, input.exchangeRateToKmf);

  const shippingCostKmf = toDecimal(input.shippingCostKmf).toDecimalPlaces(2);
  const customsDutyKmf = toDecimal(input.customsDutyKmf).toDecimalPlaces(2);
  const otherFeesKmf = toDecimal(input.otherFeesKmf).toDecimalPlaces(2);

  const totalLandedCostKmf = supplierCostKmf
    .plus(shippingCostKmf)
    .plus(customsDutyKmf)
    .plus(otherFeesKmf)
    .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

  const marginVal = toDecimal(input.marginValue);
  let rawSellingPrice = new Decimal(0);

  if (input.strategy === "FIXED_AMOUNT") {
    // Stratégie B : Prix de vente = Coût total + marge fixe (en KMF)
    rawSellingPrice = totalLandedCostKmf.plus(marginVal);
  } else {
    // Stratégie A (PERCENTAGE) et C (CATEGORY) :
    // Prix de vente = Coût total × (1 + marge / 100)
    const multiplier = new Decimal(1).plus(marginVal.div(100));
    rawSellingPrice = totalLandedCostKmf.mul(multiplier);
  }

  const finalSellingPrice = applyKmfRounding(
    rawSellingPrice,
    input.roundingMode ?? "NEAREST_100"
  );

  const promoPrice =
    input.promoPriceKmf !== null && input.promoPriceKmf !== undefined
      ? toDecimal(input.promoPriceKmf)
      : null;

  const effectivePrice =
    promoPrice && promoPrice.gt(0) && promoPrice.lt(finalSellingPrice)
      ? promoPrice
      : finalSellingPrice;

  const grossMarginKmf = effectivePrice.minus(totalLandedCostKmf);
  const grossMarginPercent = totalLandedCostKmf.gt(0)
    ? grossMarginKmf.div(totalLandedCostKmf).mul(100).toDecimalPlaces(2)
    : new Decimal(0);

  return {
    supplierCostKmf: supplierCostKmf.toFixed(2),
    shippingCostKmf: shippingCostKmf.toFixed(2),
    customsDutyKmf: customsDutyKmf.toFixed(2),
    otherFeesKmf: otherFeesKmf.toFixed(2),
    totalLandedCostKmf: totalLandedCostKmf.toFixed(2),
    rawCalculatedPriceKmf: rawSellingPrice.toFixed(2),
    finalSellingPriceKmf: finalSellingPrice.toFixed(2),
    effectivePriceKmf: effectivePrice.toFixed(2),
    grossMarginKmf: grossMarginKmf.toFixed(2),
    grossMarginPercent: grossMarginPercent.toFixed(2),
  };
}
