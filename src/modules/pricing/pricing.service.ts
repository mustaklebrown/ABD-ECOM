import {
  PricingRuleScope,
  PricingStrategy,
  ProductStatus,
  RoundingMode,
  type CurrencyCode,
} from "@/generated/prisma/client";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import { toDecimal } from "@/lib/currency";
import {
  calculateProductPricingKmf,
  resolvePricingRulePriority,
  type RuleCandidate,
} from "./pricing-engine";
import {
  applyProductPricingSchema,
  bulkRecalculatePricingSchema,
  upsertPricingRuleSchema,
  type ApplyProductPricingInput,
  type BulkRecalculatePricingInput,
  type UpsertPricingRuleInput,
} from "./pricing.schema";
import {
  getActiveRateForCurrency,
  getExchangeRatesOverview,
} from "./currency.service";
import type {
  PricingStrategyType,
  RoundingStrategy,
  SessionUser,
  SupportedCurrency,
} from "@/types";

export interface PricingRuleDTO {
  id: string;
  name: string;
  scope: "GLOBAL" | "CATEGORY" | "PRODUCT";
  strategy: PricingStrategyType;
  marginValue: string;
  roundingMode: RoundingStrategy;
  defaultShippingKmf: string;
  defaultCustomsPercent: string;
  defaultOtherFeesKmf: string;
  priority: number;
  isActive: boolean;
  categoryId: string | null;
  categoryName: string | null;
  productId: string | null;
  productName: string | null;
  updatedAt: string;
}

export interface PricingSnapshotDTO {
  id: string;
  productId: string;
  productName: string;
  supplierPrice: string;
  supplierCurrency: string;
  exchangeRate: string;
  totalCostKmf: string;
  strategyUsed: string;
  ruleScopeUsed: string;
  marginValueUsed: string;
  roundingModeUsed: string;
  calculatedPriceKmf: string;
  finalSellingPriceKmf: string;
  grossMarginKmf: string;
  grossMarginPercent: string;
  note: string | null;
  createdAt: string;
}

export interface PricingProductOption {
  id: string;
  name: string;
  slug: string;
  status: string;
  categoryId: string | null;
  categoryName: string | null;
  supplierPrice: string;
  supplierCurrency: SupportedCurrency;
  exchangeRateUsed: string;
  shippingCostKmf: string;
  customsDutyKmf: string;
  otherFeesKmf: string;
  totalLandedCostKmf: string;
  sellingPriceKmf: string;
  promoPriceKmf: string | null;
  isPromoActive: boolean;
  grossMarginKmf: string;
  grossMarginPercent: string;
  roundingMode: RoundingStrategy;
}

export async function getPricingOverview(
  tenantId: string = DEFAULT_TENANT_ID
) {
  const [rulesRaw, snapshotsRaw, productsRaw, categoriesRaw, ratesOverview] =
    await Promise.all([
      prisma.pricingRule.findMany({
        where: { tenantId },
        include: {
          category: { select: { id: true, name: true } },
          product: { select: { id: true, name: true } },
        },
        orderBy: [{ priority: "asc" }, { updatedAt: "desc" }],
      }),
      prisma.pricingSnapshot.findMany({
        where: { tenantId },
        include: {
          product: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 40,
      }),
      prisma.product.findMany({
        where: { tenantId, status: { not: ProductStatus.ARCHIVED } },
        include: {
          category: { select: { id: true, name: true } },
        },
        orderBy: { updatedAt: "desc" },
        take: 100,
      }),
      prisma.category.findMany({
        where: { tenantId, isActive: true },
        orderBy: { name: "asc" },
      }),
      getExchangeRatesOverview(tenantId),
    ]);

  const rules: PricingRuleDTO[] = rulesRaw.map((r) => ({
    id: r.id,
    name: r.name,
    scope: r.scope as "GLOBAL" | "CATEGORY" | "PRODUCT",
    strategy: r.strategy as PricingStrategyType,
    marginValue: r.marginValue.toString(),
    roundingMode: r.roundingMode as RoundingStrategy,
    defaultShippingKmf: r.defaultShippingKmf.toString(),
    defaultCustomsPercent: r.defaultCustomsPercent.toString(),
    defaultOtherFeesKmf: r.defaultOtherFeesKmf.toString(),
    priority: r.priority,
    isActive: r.isActive,
    categoryId: r.categoryId,
    categoryName: r.category?.name ?? null,
    productId: r.productId,
    productName: r.product?.name ?? null,
    updatedAt: r.updatedAt.toISOString(),
  }));

  const snapshots: PricingSnapshotDTO[] = snapshotsRaw.map((s) => ({
    id: s.id,
    productId: s.productId,
    productName: s.product.name,
    supplierPrice: s.supplierPrice.toString(),
    supplierCurrency: s.supplierCurrency,
    exchangeRate: s.exchangeRate.toString(),
    totalCostKmf: s.totalCostKmf.toString(),
    strategyUsed: s.strategyUsed,
    ruleScopeUsed: s.ruleScopeUsed,
    marginValueUsed: s.marginValueUsed.toString(),
    roundingModeUsed: s.roundingModeUsed,
    calculatedPriceKmf: s.calculatedPriceKmf.toString(),
    finalSellingPriceKmf: s.finalSellingPriceKmf.toString(),
    grossMarginKmf: s.grossMarginKmf.toString(),
    grossMarginPercent: s.grossMarginPercent.toString(),
    note: s.note,
    createdAt: s.createdAt.toISOString(),
  }));

  const products: PricingProductOption[] = productsRaw.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    status: p.status,
    categoryId: p.categoryId,
    categoryName: p.category?.name ?? null,
    supplierPrice: p.supplierPrice.toString(),
    supplierCurrency: p.supplierCurrency as SupportedCurrency,
    exchangeRateUsed: p.exchangeRateUsed.toString(),
    shippingCostKmf: p.shippingCostKmf.toString(),
    customsDutyKmf: p.customsDutyKmf.toString(),
    otherFeesKmf: p.otherFeesKmf.toString(),
    totalLandedCostKmf: p.totalLandedCostKmf.toString(),
    sellingPriceKmf: p.sellingPriceKmf.toString(),
    promoPriceKmf: p.promoPriceKmf ? p.promoPriceKmf.toString() : null,
    isPromoActive: p.isPromoActive,
    grossMarginKmf: p.grossMarginKmf.toString(),
    grossMarginPercent: p.grossMarginPercent.toString(),
    roundingMode: p.roundingMode as RoundingStrategy,
  }));

  const categories = categoriesRaw.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    defaultMarginPercent: c.defaultMarginPercent.toString(),
  }));

  return {
    rules,
    snapshots,
    products,
    categories,
    activeRates: ratesOverview.activeRates,
    rateHistory: ratesOverview.history,
  };
}

function getPriorityForScope(scope: "PRODUCT" | "CATEGORY" | "GLOBAL"): number {
  if (scope === "PRODUCT") return 1;
  if (scope === "CATEGORY") return 2;
  return 3;
}

/**
 * Crée ou met à jour une règle de tarification (PRODUCT = priorité 1, CATEGORY = 2, GLOBAL = 3).
 */
export async function upsertPricingRule(
  rawInput: UpsertPricingRuleInput,
  user: SessionUser
) {
  const input = upsertPricingRuleSchema.parse(rawInput);
  const tenantId = user.tenantId || DEFAULT_TENANT_ID;
  const priority = getPriorityForScope(input.scope);

  const dataPayload = {
    tenantId,
    name: input.name,
    scope: input.scope as PricingRuleScope,
    strategy: input.strategy as PricingStrategy,
    marginValue: toDecimal(input.marginValue).toFixed(2),
    roundingMode: input.roundingMode as RoundingMode,
    defaultShippingKmf: toDecimal(input.defaultShippingKmf).toFixed(2),
    defaultCustomsPercent: toDecimal(input.defaultCustomsPercent).toFixed(2),
    defaultOtherFeesKmf: toDecimal(input.defaultOtherFeesKmf).toFixed(2),
    priority,
    isActive: input.isActive,
    categoryId: input.scope === "CATEGORY" ? input.categoryId || null : null,
    productId: input.scope === "PRODUCT" ? input.productId || null : null,
  };

  const rule = await prisma.$transaction(async (tx) => {
    let savedRule;

    if (input.id) {
      savedRule = await tx.pricingRule.update({
        where: { id: input.id },
        data: dataPayload,
      });
    } else {
      // Évite les doublons actifs sur la même cible (catégorie / produit / global)
      const existing = await tx.pricingRule.findFirst({
        where: {
          tenantId,
          scope: dataPayload.scope,
          categoryId: dataPayload.categoryId,
          productId: dataPayload.productId,
        },
      });

      if (existing) {
        savedRule = await tx.pricingRule.update({
          where: { id: existing.id },
          data: dataPayload,
        });
      } else {
        savedRule = await tx.pricingRule.create({
          data: dataPayload,
        });
      }
    }

    // Synchronisation du taux par défaut de la catégorie si la règle est de portée CATEGORY
    if (
      input.scope === "CATEGORY" &&
      input.categoryId &&
      input.strategy !== "FIXED_AMOUNT"
    ) {
      await tx.category.update({
        where: { id: input.categoryId },
        data: {
          defaultMarginPercent: toDecimal(input.marginValue).toFixed(2),
        },
      });
    }

    await tx.auditLog.create({
      data: {
        tenantId,
        actorId: user.id,
        actorEmail: user.email,
        action: "UPSERT_PRICING_RULE",
        entityType: "PricingRule",
        entityId: savedRule.id,
        metadata: {
          scope: savedRule.scope,
          strategy: savedRule.strategy,
          marginValue: savedRule.marginValue.toString(),
          roundingMode: savedRule.roundingMode,
        },
      },
    });

    return savedRule;
  });

  return rule;
}

export async function deletePricingRule(ruleId: string, user: SessionUser) {
  const tenantId = user.tenantId || DEFAULT_TENANT_ID;
  const existing = await prisma.pricingRule.findFirst({
    where: { id: ruleId, tenantId },
  });

  if (!existing) {
    throw new Error("Règle de tarification introuvable.");
  }

  if (existing.scope === PricingRuleScope.GLOBAL) {
    const globalCount = await prisma.pricingRule.count({
      where: { tenantId, scope: PricingRuleScope.GLOBAL },
    });
    if (globalCount <= 1) {
      throw new Error(
        "Impossible de supprimer l'unique règle globale par défaut."
      );
    }
  }

  await prisma.pricingRule.delete({
    where: { id: existing.id },
  });

  await prisma.auditLog.create({
    data: {
      tenantId,
      actorId: user.id,
      actorEmail: user.email,
      action: "DELETE_PRICING_RULE",
      entityType: "PricingRule",
      entityId: existing.id,
      metadata: { name: existing.name, scope: existing.scope },
    },
  });

  return { deleted: true };
}

/**
 * Recalcule et applique le prix KMF sur un produit spécifique, en enregistrant un PricingSnapshot.
 * Ne modifie jamais les commandes passées (Order / OrderItem).
 */
export async function applyPricingToProduct(
  rawInput: ApplyProductPricingInput,
  user: SessionUser
) {
  const input = applyProductPricingSchema.parse(rawInput);
  const tenantId = user.tenantId || DEFAULT_TENANT_ID;

  const product = await prisma.product.findFirst({
    where: { id: input.productId, tenantId },
  });

  if (!product) {
    throw new Error("Produit introuvable pour ce tenant.");
  }

  const currency = product.supplierCurrency as SupportedCurrency;

  // 1. Choix du taux de change utilisé pour ce calcul
  let exchangeRateToKmf = "1";
  if (currency !== "KMF") {
    if (input.customExchangeRate) {
      exchangeRateToKmf = toDecimal(input.customExchangeRate).toFixed(6);
    } else if (input.exchangeRateId) {
      const selectedRate = await prisma.exchangeRate.findFirst({
        where: { id: input.exchangeRateId, tenantId },
      });
      if (!selectedRate) {
        throw new Error("Taux de change sélectionné introuvable.");
      }
      exchangeRateToKmf = selectedRate.rate.toString();
    } else {
      exchangeRateToKmf = await getActiveRateForCurrency(tenantId, currency);
    }
  }

  // 2. Résolution des règles applicables (PRODUCT > CATEGORY > GLOBAL)
  const rulesFromDb = await prisma.pricingRule.findMany({
    where: {
      tenantId,
      isActive: true,
      OR: [
        { scope: PricingRuleScope.PRODUCT, productId: product.id },
        ...(product.categoryId
          ? [
              {
                scope: PricingRuleScope.CATEGORY,
                categoryId: product.categoryId,
              },
            ]
          : []),
        { scope: PricingRuleScope.GLOBAL },
      ],
    },
  });

  const resolvedRule = resolvePricingRulePriority(
    rulesFromDb.map((r): RuleCandidate => ({
      scope: r.scope as "PRODUCT" | "CATEGORY" | "GLOBAL",
      strategy: r.strategy as PricingStrategyType,
      marginValue: r.marginValue.toString(),
      roundingMode: r.roundingMode as RoundingStrategy,
    }))
  );

  const strategyToUse = input.strategyOverride ?? resolvedRule.strategy;
  const marginToUse = input.marginValueOverride ?? resolvedRule.marginValue;
  const roundingToUse =
    input.roundingModeOverride ?? resolvedRule.roundingMode;

  const shippingKmf =
    input.shippingCostKmf !== undefined
      ? input.shippingCostKmf
      : product.shippingCostKmf.toString();
  const customsKmf =
    input.customsDutyKmf !== undefined
      ? input.customsDutyKmf
      : product.customsDutyKmf.toString();
  const otherFeesKmf =
    input.otherFeesKmf !== undefined
      ? input.otherFeesKmf
      : product.otherFeesKmf.toString();

  const nextIsPromoActive =
    input.isPromoActive !== undefined
      ? input.isPromoActive
      : product.isPromoActive;

  const nextPromoPrice =
    input.promoPriceKmf !== undefined
      ? input.promoPriceKmf
      : product.promoPriceKmf
      ? product.promoPriceKmf.toString()
      : null;

  // 3. Calcul Decimal.js
  const calc = calculateProductPricingKmf({
    supplierPrice: product.supplierPrice.toString(),
    supplierCurrency: currency,
    exchangeRateToKmf,
    shippingCostKmf: shippingKmf,
    customsDutyKmf: customsKmf,
    otherFeesKmf,
    strategy: strategyToUse,
    marginValue: marginToUse,
    roundingMode: roundingToUse,
    promoPriceKmf: nextIsPromoActive ? nextPromoPrice : null,
  });

  // 4. Mise à jour du produit + création du PricingSnapshot
  const updated = await prisma.$transaction(async (tx) => {
    const updatedProduct = await tx.product.update({
      where: { id: product.id },
      data: {
        exchangeRateUsed: toDecimal(exchangeRateToKmf).toFixed(6),
        supplierCostKmf: calc.supplierCostKmf,
        shippingCostKmf: calc.shippingCostKmf,
        customsDutyKmf: calc.customsDutyKmf,
        otherFeesKmf: calc.otherFeesKmf,
        totalLandedCostKmf: calc.totalLandedCostKmf,
        sellingPriceKmf: calc.finalSellingPriceKmf,
        promoPriceKmf: nextPromoPrice
          ? toDecimal(nextPromoPrice).toFixed(2)
          : null,
        isPromoActive: Boolean(nextIsPromoActive && nextPromoPrice),
        grossMarginKmf: calc.grossMarginKmf,
        grossMarginPercent: calc.grossMarginPercent,
        roundingMode: roundingToUse as RoundingMode,
      },
    });

    const snapshot = await tx.pricingSnapshot.create({
      data: {
        tenantId,
        productId: product.id,
        supplierPrice: product.supplierPrice,
        supplierCurrency: product.supplierCurrency,
        exchangeRate: toDecimal(exchangeRateToKmf).toFixed(6),
        shippingCostKmf: calc.shippingCostKmf,
        customsDutyKmf: calc.customsDutyKmf,
        otherFeesKmf: calc.otherFeesKmf,
        totalCostKmf: calc.totalLandedCostKmf,
        strategyUsed: strategyToUse as PricingStrategy,
        ruleScopeUsed: resolvedRule.scope as PricingRuleScope,
        marginValueUsed: toDecimal(marginToUse).toFixed(2),
        roundingModeUsed: roundingToUse as RoundingMode,
        calculatedPriceKmf: calc.rawCalculatedPriceKmf,
        finalSellingPriceKmf: calc.finalSellingPriceKmf,
        grossMarginKmf: calc.grossMarginKmf,
        grossMarginPercent: calc.grossMarginPercent,
        note:
          input.note ||
          `Recalcul manuel/appliqué (${strategyToUse}, arrondi ${roundingToUse})`,
        createdById: user.id,
      },
    });

    return { updatedProduct, snapshot };
  });

  return {
    productId: updated.updatedProduct.id,
    sellingPriceKmf: updated.updatedProduct.sellingPriceKmf.toString(),
    totalLandedCostKmf: updated.updatedProduct.totalLandedCostKmf.toString(),
    grossMarginKmf: updated.updatedProduct.grossMarginKmf.toString(),
    grossMarginPercent: updated.updatedProduct.grossMarginPercent.toString(),
    snapshotId: updated.snapshot.id,
  };
}

/**
 * Recalcul automatique en masse sur demande (sans jamais modifier les commandes déjà enregistrées).
 */
export async function recalculateAllProductsPricing(
  rawInput: BulkRecalculatePricingInput,
  user: SessionUser
) {
  const input = bulkRecalculatePricingSchema.parse(rawInput);
  const tenantId = user.tenantId || DEFAULT_TENANT_ID;

  const products = await prisma.product.findMany({
    where: {
      tenantId,
      status: input.onlyDraftAndReview
        ? { in: [ProductStatus.DRAFT, ProductStatus.REVIEW] }
        : { not: ProductStatus.ARCHIVED },
      ...(input.categoryId ? { categoryId: input.categoryId } : {}),
    },
  });

  if (products.length === 0) {
    return { updatedCount: 0 };
  }

  const [activeRates, allRules] = await Promise.all([
    prisma.exchangeRate.findMany({
      where: { tenantId, isActive: true },
    }),
    prisma.pricingRule.findMany({
      where: { tenantId, isActive: true },
    }),
  ]);

  const rateByCurrency = new Map<CurrencyCode, string>();
  for (const r of activeRates) {
    rateByCurrency.set(r.baseCurrency, r.rate.toString());
  }

  let updatedCount = 0;

  await prisma.$transaction(async (tx) => {
    for (const prod of products) {
      const currency = prod.supplierCurrency as SupportedCurrency;
      const rateUsed =
        currency === "KMF"
          ? "1"
          : rateByCurrency.get(prod.supplierCurrency) ??
            prod.exchangeRateUsed.toString();

      const matchingRules: RuleCandidate[] = allRules
        .filter(
          (r) =>
            r.scope === PricingRuleScope.GLOBAL ||
            (r.scope === PricingRuleScope.CATEGORY &&
              r.categoryId === prod.categoryId) ||
            (r.scope === PricingRuleScope.PRODUCT && r.productId === prod.id)
        )
        .map((r) => ({
          scope: r.scope as "PRODUCT" | "CATEGORY" | "GLOBAL",
          strategy: r.strategy as PricingStrategyType,
          marginValue: r.marginValue.toString(),
          roundingMode: r.roundingMode as RoundingStrategy,
        }));

      const rule = resolvePricingRulePriority(matchingRules);

      const calc = calculateProductPricingKmf({
        supplierPrice: prod.supplierPrice.toString(),
        supplierCurrency: currency,
        exchangeRateToKmf: rateUsed,
        shippingCostKmf: prod.shippingCostKmf.toString(),
        customsDutyKmf: prod.customsDutyKmf.toString(),
        otherFeesKmf: prod.otherFeesKmf.toString(),
        strategy: rule.strategy,
        marginValue: rule.marginValue,
        roundingMode: rule.roundingMode,
        promoPriceKmf:
          prod.isPromoActive && prod.promoPriceKmf
            ? prod.promoPriceKmf.toString()
            : null,
      });

      await tx.product.update({
        where: { id: prod.id },
        data: {
          exchangeRateUsed: toDecimal(rateUsed).toFixed(6),
          supplierCostKmf: calc.supplierCostKmf,
          totalLandedCostKmf: calc.totalLandedCostKmf,
          sellingPriceKmf: calc.finalSellingPriceKmf,
          grossMarginKmf: calc.grossMarginKmf,
          grossMarginPercent: calc.grossMarginPercent,
          roundingMode: rule.roundingMode as RoundingMode,
        },
      });

      await tx.pricingSnapshot.create({
        data: {
          tenantId,
          productId: prod.id,
          supplierPrice: prod.supplierPrice,
          supplierCurrency: prod.supplierCurrency,
          exchangeRate: toDecimal(rateUsed).toFixed(6),
          shippingCostKmf: calc.shippingCostKmf,
          customsDutyKmf: calc.customsDutyKmf,
          otherFeesKmf: calc.otherFeesKmf,
          totalCostKmf: calc.totalLandedCostKmf,
          strategyUsed: rule.strategy as PricingStrategy,
          ruleScopeUsed: rule.scope as PricingRuleScope,
          marginValueUsed: toDecimal(rule.marginValue).toFixed(2),
          roundingModeUsed: rule.roundingMode as RoundingMode,
          calculatedPriceKmf: calc.rawCalculatedPriceKmf,
          finalSellingPriceKmf: calc.finalSellingPriceKmf,
          grossMarginKmf: calc.grossMarginKmf,
          grossMarginPercent: calc.grossMarginPercent,
          note:
            input.note ||
            `Recalcul automatique global (${rule.scope} • ${rule.strategy})`,
          createdById: user.id,
        },
      });

      updatedCount += 1;
    }

    await tx.auditLog.create({
      data: {
        tenantId,
        actorId: user.id,
        actorEmail: user.email,
        action: "BULK_RECALCULATE_PRICING",
        entityType: "Product",
        metadata: {
          updatedCount,
          categoryId: input.categoryId || "ALL",
          onlyDraftAndReview: input.onlyDraftAndReview,
        },
      },
    });
  });

  return { updatedCount };
}
