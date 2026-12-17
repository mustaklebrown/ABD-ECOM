import Decimal from "decimal.js";
import { applyKmfRounding, convertToKmf, toDecimal } from "@/lib/currency";
import type { SupportedCurrency } from "@/types";

export type ShippingMethodCode = "AIR_EXPRESS" | "SEA_CARGO";

export interface VasOption {
  id: string;
  label: string;
  description: string;
  feeKmf: number;
}

export const VAS_CATALOG: VasOption[] = [
  {
    id: "QC_PHOTOS",
    label: "Inspection Photo Qualité (QC)",
    description: "Photos réelles de votre article avant expédition (vérification couleur/modèle).",
    feeKmf: 500,
  },
  {
    id: "REINFORCED_PACK",
    label: "Emballage Renforcé Anti-Choc",
    description: "Protection bulles + film étanche recommandée pour l'électronique et le verre.",
    feeKmf: 1000,
  },
  {
    id: "INTER_ISLAND_EXPRESS",
    label: "Acheminement Prioritaire Inter-Îles",
    description: "Traitement prioritaire vers Anjouan (Ndzuwani) ou Mohéli (Mwali).",
    feeKmf: 2500,
  },
];

export const ISLAND_SHIPPING_SURCHARGE_KMF: Record<string, number> = {
  "Grande Comore (Ngazidja)": 0,
  "Anjouan (Ndzuwani)": 2500,
  "Mohéli (Mwali)": 3000,
};

export const FALLBACK_EXCHANGE_RATES: Record<SupportedCurrency, string> = {
  KMF: "1",
  USD: "455",
  EUR: "491.96775",
  CNY: "63.5",
};

export interface ChinaToComorosEstimateInput {
  unitPrice: string | number;
  currency: SupportedCurrency;
  quantity: number;
  weightKg: string | number;
  shippingMethod: ShippingMethodCode;
  island: string;
  exchangeRateToKmf?: string | number;
}

export interface ChinaToComorosEstimateResult {
  goodsCostKmf: string;
  internationalFreightKmf: string;
  interIslandFeeKmf: string;
  estimatedCustomsKmf: string;
  serviceFeeKmf: string;
  estimatedTotalKmf: string;
  estimatedDays: string;
}

/**
 * Calcule une estimation transparente du coût total Chine -> Union des Comores en KMF (Decimal.js).
 */
export function estimateChinaToComorosShippingKmf(
  input: ChinaToComorosEstimateInput
): ChinaToComorosEstimateResult {
  const qty = Math.max(1, Math.floor(Number(input.quantity) || 1));
  const rate =
    input.currency === "KMF"
      ? new Decimal(1)
      : toDecimal(input.exchangeRateToKmf || FALLBACK_EXCHANGE_RATES[input.currency]);

  const unitKmf = convertToKmf(toDecimal(input.unitPrice), rate);
  const goodsCost = unitKmf.times(qty);

  const weight = Decimal.max(new Decimal("0.1"), toDecimal(input.weightKg || 1));
  const isAir = input.shippingMethod === "AIR_EXPRESS";
  const ratePerKg = isAir ? new Decimal(6500) : new Decimal(2200);
  const minFreight = isAir ? new Decimal(4500) : new Decimal(3000);
  const internationalFreight = Decimal.max(minFreight, weight.times(ratePerKg));

  const interIslandFee = new Decimal(
    ISLAND_SHIPPING_SURCHARGE_KMF[input.island] ?? 0
  );

  // Douane estimée : 15% de la valeur marchandise
  const estimatedCustoms = goodsCost.times("0.15");
  // Frais de service Buying-Agent ABD-ECOM : 10% (min 1 500 KMF)
  const serviceFee = Decimal.max(new Decimal(1500), goodsCost.times("0.10"));

  const rawTotal = goodsCost
    .plus(internationalFreight)
    .plus(interIslandFee)
    .plus(estimatedCustoms)
    .plus(serviceFee);

  const roundedTotal = applyKmfRounding(rawTotal, "NEAREST_100");

  return {
    goodsCostKmf: goodsCost.toFixed(2),
    internationalFreightKmf: internationalFreight.toFixed(2),
    interIslandFeeKmf: interIslandFee.toFixed(2),
    estimatedCustomsKmf: estimatedCustoms.toFixed(2),
    serviceFeeKmf: serviceFee.toFixed(2),
    estimatedTotalKmf: roundedTotal.toFixed(2),
    estimatedDays: isAir ? "7 à 12 jours (Fret Aérien)" : "35 à 50 jours (Fret Maritime)",
  };
}

export interface CouponValidationCandidate {
  code: string;
  discountType: "PERCENTAGE" | "FIXED_KMF";
  discountValue: string | number;
  minOrderKmf: string | number;
  maxUses: number | null;
  usedCount: number;
  isActive: boolean;
  expiresAt: Date | string | null;
}

export function evaluateCouponDiscountKmf(
  coupon: CouponValidationCandidate,
  subtotalKmf: string | number
): { valid: boolean; discountKmf: string; reason?: string } {
  if (!coupon.isActive) {
    return { valid: false, discountKmf: "0.00", reason: "Ce code promo n'est plus actif." };
  }

  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
    return { valid: false, discountKmf: "0.00", reason: "Ce code promo a expiré." };
  }

  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
    return {
      valid: false,
      discountKmf: "0.00",
      reason: "Ce code promo a atteint sa limite d'utilisation.",
    };
  }

  const subtotal = toDecimal(subtotalKmf);
  const minOrder = toDecimal(coupon.minOrderKmf);
  if (subtotal.lt(minOrder)) {
    return {
      valid: false,
      discountKmf: "0.00",
      reason: `Montant minimum requis : ${minOrder.toFixed(0)} KMF.`,
    };
  }

  const val = toDecimal(coupon.discountValue);
  let discount =
    coupon.discountType === "PERCENTAGE"
      ? subtotal.times(val).div(100)
      : val;

  if (discount.gt(subtotal)) {
    discount = subtotal;
  }

  return {
    valid: true,
    discountKmf: discount.toFixed(2),
  };
}
