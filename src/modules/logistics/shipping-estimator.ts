import Decimal from "decimal.js";
import { applyKmfRounding, convertToKmf, toDecimal } from "@/lib/currency";
import type { RoundingStrategy, SupportedCurrency } from "@/types";

export type ShippingMethodCode = "AIR_EXPRESS" | "SEA_CARGO";

export interface SourcingEstimatorSettings {
  airRatePerKgKmf: string;
  airMinFreightKmf: string;
  airEstimatedDays: string;
  seaRatePerKgKmf: string;
  seaMinFreightKmf: string;
  seaEstimatedDays: string;
  ngazidjaSurchargeKmf: string;
  anjouanSurchargeKmf: string;
  moheliSurchargeKmf: string;
  customsPercent: string;
  serviceFeePercent: string;
  serviceFeeMinKmf: string;
  otherFixedFeeKmf: string;
  otherFeeLabel: string;
  roundingMode: RoundingStrategy;
}

export const DEFAULT_SOURCING_ESTIMATOR_SETTINGS: SourcingEstimatorSettings = {
  airRatePerKgKmf: "6500",
  airMinFreightKmf: "4500",
  airEstimatedDays: "7 à 12 jours",
  seaRatePerKgKmf: "2200",
  seaMinFreightKmf: "3000",
  seaEstimatedDays: "35 à 50 jours",
  ngazidjaSurchargeKmf: "0",
  anjouanSurchargeKmf: "2500",
  moheliSurchargeKmf: "3000",
  customsPercent: "15",
  serviceFeePercent: "10",
  serviceFeeMinKmf: "1500",
  otherFixedFeeKmf: "0",
  otherFeeLabel: "Autres frais (dossier / manutention)",
  roundingMode: "NEAREST_100",
};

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
  config?: Partial<SourcingEstimatorSettings>;
}

export interface ChinaToComorosEstimateResult {
  goodsCostKmf: string;
  internationalFreightKmf: string;
  interIslandFeeKmf: string;
  estimatedCustomsKmf: string;
  serviceFeeKmf: string;
  otherFixedFeeKmf: string;
  otherFeeLabel: string;
  customsPercent: string;
  serviceFeePercent: string;
  estimatedTotalKmf: string;
  estimatedDays: string;
}

function resolveIslandSurchargeKmf(
  island: string,
  cfg: SourcingEstimatorSettings
): Decimal {
  if (island === "Anjouan (Ndzuwani)") {
    return Decimal.max(0, toDecimal(cfg.anjouanSurchargeKmf));
  }
  if (island === "Mohéli (Mwali)") {
    return Decimal.max(0, toDecimal(cfg.moheliSurchargeKmf));
  }
  if (island === "Grande Comore (Ngazidja)") {
    return Decimal.max(0, toDecimal(cfg.ngazidjaSurchargeKmf));
  }
  return new Decimal(ISLAND_SHIPPING_SURCHARGE_KMF[island] ?? 0);
}

/**
 * Calcule une estimation transparente du coût total Chine -> Union des Comores en KMF (Decimal.js).
 */
export function estimateChinaToComorosShippingKmf(
  input: ChinaToComorosEstimateInput
): ChinaToComorosEstimateResult {
  const cfg: SourcingEstimatorSettings = {
    ...DEFAULT_SOURCING_ESTIMATOR_SETTINGS,
    ...input.config,
  };

  const qty = Math.max(1, Math.floor(Number(input.quantity) || 1));
  const rate =
    input.currency === "KMF"
      ? new Decimal(1)
      : toDecimal(input.exchangeRateToKmf || FALLBACK_EXCHANGE_RATES[input.currency]);

  const unitKmf = convertToKmf(toDecimal(input.unitPrice), rate);
  const goodsCost = unitKmf.times(qty);

  const weight = Decimal.max(new Decimal("0.1"), toDecimal(input.weightKg || 1));
  const isAir = input.shippingMethod === "AIR_EXPRESS";
  const ratePerKg = Decimal.max(
    0,
    toDecimal(isAir ? cfg.airRatePerKgKmf : cfg.seaRatePerKgKmf)
  );
  const minFreight = Decimal.max(
    0,
    toDecimal(isAir ? cfg.airMinFreightKmf : cfg.seaMinFreightKmf)
  );
  const internationalFreight = Decimal.max(minFreight, weight.times(ratePerKg));

  const interIslandFee = resolveIslandSurchargeKmf(input.island, cfg);

  const customsPct = Decimal.max(0, toDecimal(cfg.customsPercent));
  const estimatedCustoms = goodsCost.times(customsPct).div(100);

  const servicePct = Decimal.max(0, toDecimal(cfg.serviceFeePercent));
  const serviceMin = Decimal.max(0, toDecimal(cfg.serviceFeeMinKmf));
  const serviceFee = Decimal.max(serviceMin, goodsCost.times(servicePct).div(100));

  const otherFixedFee = Decimal.max(0, toDecimal(cfg.otherFixedFeeKmf));

  const rawTotal = goodsCost
    .plus(internationalFreight)
    .plus(interIslandFee)
    .plus(estimatedCustoms)
    .plus(serviceFee)
    .plus(otherFixedFee);

  const roundedTotal = applyKmfRounding(rawTotal, cfg.roundingMode);

  return {
    goodsCostKmf: goodsCost.toFixed(2),
    internationalFreightKmf: internationalFreight.toFixed(2),
    interIslandFeeKmf: interIslandFee.toFixed(2),
    estimatedCustomsKmf: estimatedCustoms.toFixed(2),
    serviceFeeKmf: serviceFee.toFixed(2),
    otherFixedFeeKmf: otherFixedFee.toFixed(2),
    otherFeeLabel: cfg.otherFeeLabel || DEFAULT_SOURCING_ESTIMATOR_SETTINGS.otherFeeLabel,
    customsPercent: customsPct.toDecimalPlaces(2).toString(),
    serviceFeePercent: servicePct.toDecimalPlaces(2).toString(),
    estimatedTotalKmf: roundedTotal.toFixed(2),
    estimatedDays: isAir
      ? `${cfg.airEstimatedDays} (Fret Aérien)`
      : `${cfg.seaEstimatedDays} (Fret Maritime)`,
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
