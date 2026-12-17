import { describe, expect, it } from "vitest";
import {
  calculateProductPricingKmf,
  resolvePricingRulePriority,
} from "@/modules/pricing/pricing-engine";
import {
  createExchangeRateSchema,
  upsertPricingRuleSchema,
} from "@/modules/pricing/pricing.schema";

describe("ABD-ECOM Phase 3 — Pricing Engine & Stratégies KMF", () => {
  it("calcule correctement la Stratégie C (Catégorie Cosmétiques 50%) avec arrondi 500 KMF", () => {
    const res = calculateProductPricingKmf({
      supplierPrice: "12.50",
      supplierCurrency: "USD",
      exchangeRateToKmf: "455", // 5 687.50 KMF
      shippingCostKmf: "2000",
      customsDutyKmf: "812.50",
      otherFeesKmf: "500", // Total = 9 000 KMF
      strategy: "CATEGORY",
      marginValue: "50", // 9 000 * 1.50 = 13 500 KMF
      roundingMode: "NEAREST_500",
    });

    expect(res.supplierCostKmf).toBe("5687.50");
    expect(res.totalLandedCostKmf).toBe("9000.00");
    expect(res.finalSellingPriceKmf).toBe("13500.00");
    expect(res.grossMarginKmf).toBe("4500.00");
    expect(res.grossMarginPercent).toBe("50.00");
  });

  it("calcule la marge brute effective lorsqu'un prix promotionnel est actif", () => {
    const res = calculateProductPricingKmf({
      supplierPrice: "20",
      supplierCurrency: "EUR",
      exchangeRateToKmf: "491.96775", // 9 839.36 KMF
      shippingCostKmf: "2000",
      customsDutyKmf: "1160.64",
      otherFeesKmf: "0", // Total = 13 000.00 KMF
      strategy: "PERCENTAGE",
      marginValue: "50", // Prix standard = 19 500 KMF
      roundingMode: "NEAREST_100",
      promoPriceKmf: "16900", // Prix promo < Prix standard
    });

    expect(res.finalSellingPriceKmf).toBe("19500.00");
    expect(res.effectivePriceKmf).toBe("16900.00");
    expect(res.grossMarginKmf).toBe("3900.00");
    expect(res.grossMarginPercent).toBe("30.00");
  });

  it("applique la hiérarchie de priorité : PRODUCT > CATEGORY > GLOBAL", () => {
    const withCategoryOnly = resolvePricingRulePriority([
      {
        scope: "GLOBAL",
        strategy: "PERCENTAGE",
        marginValue: "35",
        roundingMode: "NEAREST_100",
      },
      {
        scope: "CATEGORY",
        strategy: "CATEGORY",
        marginValue: "25",
        roundingMode: "NEAREST_100",
      },
    ]);
    expect(withCategoryOnly.scope).toBe("CATEGORY");
    expect(withCategoryOnly.marginValue).toBe("25");

    const withProductOverride = resolvePricingRulePriority([
      {
        scope: "GLOBAL",
        strategy: "PERCENTAGE",
        marginValue: "35",
        roundingMode: "NEAREST_100",
      },
      {
        scope: "CATEGORY",
        strategy: "CATEGORY",
        marginValue: "25",
        roundingMode: "NEAREST_100",
      },
      {
        scope: "PRODUCT",
        strategy: "FIXED_AMOUNT",
        marginValue: "4000",
        roundingMode: "NEAREST_500",
      },
    ]);
    expect(withProductOverride.scope).toBe("PRODUCT");
    expect(withProductOverride.strategy).toBe("FIXED_AMOUNT");
  });
});

describe("ABD-ECOM Phase 3 — Validation Zod Règles & Devises", () => {
  it("valide la création d'une règle de catégorie et rejette si categoryId manque", () => {
    const valid = upsertPricingRuleSchema.safeParse({
      name: "Marge Électronique 25%",
      scope: "CATEGORY",
      strategy: "CATEGORY",
      marginValue: "25",
      roundingMode: "NEAREST_100",
      categoryId: "cat_123",
    });
    expect(valid.success).toBe(true);

    const invalid = upsertPricingRuleSchema.safeParse({
      name: "Marge Orpheline",
      scope: "CATEGORY",
      strategy: "CATEGORY",
      marginValue: "25",
    });
    expect(invalid.success).toBe(false);
  });

  it("valide la mise à jour d'un taux de change USD/EUR/CNY vers KMF", () => {
    const validRate = createExchangeRateSchema.safeParse({
      baseCurrency: "USD",
      rate: "458.50",
      notes: "Cours du jour",
      recalculateProducts: true,
    });
    expect(validRate.success).toBe(true);

    const invalidNegativeRate = createExchangeRateSchema.safeParse({
      baseCurrency: "USD",
      rate: "-10",
    });
    expect(invalidNegativeRate.success).toBe(false);
  });
});
