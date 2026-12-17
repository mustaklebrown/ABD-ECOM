import {
  ImportJobStatus,
  ImportMethod,
  PricingRuleScope,
  PricingStrategy,
  ProductStatus,
  RoundingMode,
  type CurrencyCode,
} from '@/generated/prisma/client';
import { prisma, DEFAULT_TENANT_ID } from '@/lib/prisma';
import { slugify } from '@/lib/utils';
import { toDecimal } from '@/lib/currency';
import {
  calculateProductPricingKmf,
  resolvePricingRulePriority,
  type RuleCandidate,
} from '@/modules/pricing/pricing-engine';
import { alibabaOrchestrator } from './alibaba-adapter';
import {
  mirrorImagesToCloudinary,
  rollbackMirroredImages,
} from './image-mirror.service';
import {
  confirmAlibabaImportSchema,
  extractAlibabaUrlInputSchema,
  type ConfirmAlibabaImportInput,
  type ExtractAlibabaUrlInput,
  type ImportedVariantInput,
} from './importer.schema';
import type {
  PricingStrategyType,
  RoundingStrategy,
  SessionUser,
  SupportedCurrency,
} from '@/types';

const FALLBACK_RATES_TO_KMF: Record<SupportedCurrency, string> = {
  KMF: '1',
  USD: '455',
  EUR: '491.96775',
  CNY: '63.5',
};

async function generateUniqueProductSlug(
  tenantId: string,
  baseName: string,
): Promise<string> {
  const baseSlug = slugify(baseName) || `produit-alibaba-${Date.now()}`;
  let candidate = baseSlug;
  let counter = 1;

  while (true) {
    const existing = await prisma.product.findUnique({
      where: {
        tenantId_slug: {
          tenantId,
          slug: candidate,
        },
      },
      select: { id: true },
    });

    if (!existing) {
      return candidate;
    }
    counter += 1;
    candidate = `${baseSlug}-${counter}`;
  }
}

function buildVariantsFromColorsAndSizes(
  productName: string,
  colors: string[],
  sizes: string[],
  explicitVariants: ImportedVariantInput[],
  defaultSupplierPrice: string,
): ImportedVariantInput[] {
  if (explicitVariants.length > 0) {
    return explicitVariants;
  }

  const cleanColors = colors.map((c) => c.trim()).filter(Boolean);
  const cleanSizes = sizes.map((s) => s.trim()).filter(Boolean);

  if (cleanColors.length === 0 && cleanSizes.length === 0) {
    return [];
  }

  const generated: ImportedVariantInput[] = [];
  const skuPrefix = slugify(productName).toUpperCase().slice(0, 6) || 'PROD';

  if (cleanColors.length > 0 && cleanSizes.length > 0) {
    for (const color of cleanColors) {
      for (const size of cleanSizes) {
        generated.push({
          name: `${color} / ${size}`,
          color,
          size,
          sku: `${skuPrefix}-${slugify(color).toUpperCase()}-${slugify(
            size,
          ).toUpperCase()}`,
          supplierPrice: defaultSupplierPrice,
          stockQuantity: 0,
        });
      }
    }
  } else if (cleanColors.length > 0) {
    for (const color of cleanColors) {
      generated.push({
        name: color,
        color,
        size: null,
        sku: `${skuPrefix}-${slugify(color).toUpperCase()}`,
        supplierPrice: defaultSupplierPrice,
        stockQuantity: 0,
      });
    }
  } else {
    for (const size of cleanSizes) {
      generated.push({
        name: `Taille ${size}`,
        color: null,
        size,
        sku: `${skuPrefix}-${slugify(size).toUpperCase()}`,
        supplierPrice: defaultSupplierPrice,
        stockQuantity: 0,
      });
    }
  }

  return generated;
}

/**
 * Étape 1 : Lance l'extraction d'une URL Alibaba, trace le job en base (PENDING -> PROCESSING -> résultat)
 * et retourne l'aperçu structuré pour validation ou complétion manuelle.
 */
export async function startAlibabaProductExtraction(
  rawInput: ExtractAlibabaUrlInput,
  user: SessionUser,
) {
  const input = extractAlibabaUrlInputSchema.parse(rawInput);
  const tenantId = user.tenantId || DEFAULT_TENANT_ID;

  // 1. Création initiale de l'ImportJob en statut PENDING puis PROCESSING
  const importJob = await prisma.importJob.create({
    data: {
      tenantId,
      sourceUrl: input.url,
      platform: 'ALIBABA',
      method: ImportMethod.AUTHORIZED_EXTRACTOR,
      status: ImportJobStatus.PROCESSING,
      createdById: user.id,
      startedAt: new Date(),
    },
  });

  // 2. Exécution de l'orchestrateur AlibabaAdapter
  const extraction = await alibabaOrchestrator.runExtraction(
    input.url,
    input.preferredMethod,
    input.providedHtml,
  );

  // 3. Mise à jour du statut en base PostgreSQL
  const updatedJob = await prisma.importJob.update({
    where: { id: importJob.id },
    data: {
      method: extraction.method as ImportMethod,
      status: extraction.status as ImportJobStatus,
      extractedData: JSON.parse(JSON.stringify(extraction.preview)),
      errorMessage:
        extraction.status === 'FAILED'
          ? extraction.message
          : extraction.missingFields.length > 0
            ? `Champs à compléter : ${extraction.missingFields.join(', ')}`
            : null,
      completedAt: extraction.status === 'FAILED' ? new Date() : null,
    },
  });

  await prisma.auditLog.create({
    data: {
      tenantId,
      actorId: user.id,
      actorEmail: user.email,
      action: 'ALIBABA_IMPORT_PREVIEW',
      entityType: 'ImportJob',
      entityId: updatedJob.id,
      metadata: {
        sourceUrl: extraction.preview.sourceUrl,
        method: extraction.method,
        status: extraction.status,
        missingFields: extraction.missingFields,
      },
    },
  });

  return {
    importJobId: updatedJob.id,
    status: extraction.status,
    method: extraction.method,
    message: extraction.message,
    missingFields: extraction.missingFields,
    preview: extraction.preview,
  };
}

/**
 * Étape 2 : Confirme l'importation après aperçu et enregistre le produit comme DRAFT
 * dans PostgreSQL avec son fournisseur, ses images, ses variantes et son calcul initial en KMF.
 */
export async function confirmAlibabaProductImport(
  rawInput: ConfirmAlibabaImportInput,
  user: SessionUser,
) {
  const input = confirmAlibabaImportSchema.parse(rawInput);
  const tenantId = user.tenantId || DEFAULT_TENANT_ID;
  const currency = input.supplierCurrency as SupportedCurrency;

  // 1. Récupération du taux de change actif vers KMF
  let rateUsed = toDecimal(input.exchangeRateToKmf);
  if (currency === 'KMF') {
    rateUsed = toDecimal(1);
  } else if (rateUsed.lte(0)) {
    const dbRate = await prisma.exchangeRate.findFirst({
      where: {
        tenantId,
        baseCurrency: currency as CurrencyCode,
        targetCurrency: 'KMF',
        isActive: true,
      },
      orderBy: { effectiveFrom: 'desc' },
    });
    rateUsed = dbRate
      ? toDecimal(dbRate.rate.toString())
      : toDecimal(FALLBACK_RATES_TO_KMF[currency]);
  }

  // 2. Résolution de la règle de tarification applicable (Catégorie > Globale)
  const rulesFromDb = await prisma.pricingRule.findMany({
    where: {
      tenantId,
      isActive: true,
      OR: [
        { scope: PricingRuleScope.GLOBAL },
        ...(input.categoryId
          ? [
              {
                scope: PricingRuleScope.CATEGORY,
                categoryId: input.categoryId,
              },
            ]
          : []),
      ],
    },
  });

  const candidateRules: RuleCandidate[] = rulesFromDb.map((r) => ({
    scope: r.scope as 'PRODUCT' | 'CATEGORY' | 'GLOBAL',
    strategy: r.strategy as PricingStrategyType,
    marginValue: r.marginValue.toString(),
    roundingMode: r.roundingMode as RoundingStrategy,
  }));

  const activeRule = resolvePricingRulePriority(candidateRules);

  // 3. Calcul précis du coût de revient et du prix de vente en KMF avec Decimal.js
  const pricingCalc = calculateProductPricingKmf({
    supplierPrice: input.supplierPrice,
    supplierCurrency: currency,
    exchangeRateToKmf: rateUsed.toFixed(6),
    shippingCostKmf: input.shippingCostKmf,
    customsDutyKmf: input.customsDutyKmf,
    otherFeesKmf: input.otherFeesKmf,
    strategy: activeRule.strategy,
    marginValue: activeRule.marginValue,
    roundingMode: activeRule.roundingMode,
  });

  const slug = await generateUniqueProductSlug(tenantId, input.name);
  const variantsToCreate = buildVariantsFromColorsAndSizes(
    input.name,
    input.colors,
    input.sizes,
    input.variants,
    toDecimal(input.supplierPrice).toFixed(4),
  );

  // 3bis. Copie des images Alibaba vers Cloudinary (hors transaction : appels réseau)
  const imageReport = await mirrorImagesToCloudinary(input.images, {
    tenantId,
    productSlug: slug,
  });

  // 4. Transaction atomique PostgreSQL
  let createdProduct;
  try {
  createdProduct = await prisma.$transaction(async (tx) => {
    // a. Trouver ou créer le fournisseur Alibaba
    let supplier = await tx.supplier.findFirst({
      where: {
        tenantId,
        name: {
          equals: input.supplierName,
          mode: 'insensitive',
        },
      },
    });

    if (!supplier) {
      supplier = await tx.supplier.create({
        data: {
          tenantId,
          name: input.supplierName,
          country: input.supplierCountry || 'Chine',
          platform: 'Alibaba',
          url: input.sourceUrl,
          email: input.supplierEmail || null,
          phone: input.supplierPhone || null,
        },
      });
    }

    // b. Créer le produit (publié automatiquement sur l'accueil par défaut, ou DRAFT si décoché)
    const shouldPublish = input.publishImmediately !== false;
    const product = await tx.product.create({
      data: {
        tenantId,
        name: input.name,
        slug,
        sku: `AE-${Date.now().toString().slice(-6)}`,
        shortDescription:
          input.shortDescription ||
          (input.description ? input.description.slice(0, 220) : null),
        description: input.description || null,
        status: shouldPublish ? ProductStatus.PUBLISHED : ProductStatus.DRAFT,
        isFeatured: shouldPublish,
        publishedAt: shouldPublish ? new Date() : null,
        sourceUrl: input.sourceUrl,
        sourcePlatform: 'ALIBABA',
        moq: input.moq,
        supplierPrice: toDecimal(input.supplierPrice).toFixed(4),
        supplierCurrency: currency as CurrencyCode,
        exchangeRateUsed: rateUsed.toFixed(6),
        supplierCostKmf: pricingCalc.supplierCostKmf,
        shippingCostKmf: pricingCalc.shippingCostKmf,
        customsDutyKmf: pricingCalc.customsDutyKmf,
        otherFeesKmf: pricingCalc.otherFeesKmf,
        totalLandedCostKmf: pricingCalc.totalLandedCostKmf,
        sellingPriceKmf: pricingCalc.finalSellingPriceKmf,
        grossMarginKmf: pricingCalc.grossMarginKmf,
        grossMarginPercent: pricingCalc.grossMarginPercent,
        roundingMode: activeRule.roundingMode as RoundingMode,
        stockQuantity: input.stockQuantity,
        categoryId: input.categoryId || null,
        supplierId: supplier.id,
      },
    });

    // c. Enregistrer les images du produit
    if (imageReport.images.length > 0) {
      await tx.productImage.createMany({
        data: imageReport.images.map((img, index) => ({
          productId: product.id,
          url: img.url,
          cloudinaryPublicId: img.cloudinaryPublicId,
          altText: `${input.name} - Image ${index + 1}`,
          position: index,
          isPrimary: index === 0,
        })),
      });
    }

    // d. Enregistrer les variantes (couleurs / tailles)
    if (variantsToCreate.length > 0) {
      await tx.productVariant.createMany({
        data: variantsToCreate.map((v) => ({
          productId: product.id,
          name: v.name,
          sku: v.sku || null,
          color: v.color || null,
          size: v.size || null,
          supplierPrice:
            v.supplierPrice !== undefined && v.supplierPrice !== null
              ? toDecimal(v.supplierPrice).toFixed(4)
              : toDecimal(input.supplierPrice).toFixed(4),
          stockQuantity: v.stockQuantity ?? 0,
          isActive: true,
        })),
      });
    }

    // e. Enregistrer le premier PricingSnapshot d'audit financier
    await tx.pricingSnapshot.create({
      data: {
        tenantId,
        productId: product.id,
        supplierPrice: toDecimal(input.supplierPrice).toFixed(4),
        supplierCurrency: currency as CurrencyCode,
        exchangeRate: rateUsed.toFixed(6),
        shippingCostKmf: pricingCalc.shippingCostKmf,
        customsDutyKmf: pricingCalc.customsDutyKmf,
        otherFeesKmf: pricingCalc.otherFeesKmf,
        totalCostKmf: pricingCalc.totalLandedCostKmf,
        strategyUsed: activeRule.strategy as PricingStrategy,
        ruleScopeUsed: activeRule.scope as PricingRuleScope,
        marginValueUsed: toDecimal(activeRule.marginValue).toFixed(2),
        roundingModeUsed: activeRule.roundingMode as RoundingMode,
        calculatedPriceKmf: pricingCalc.rawCalculatedPriceKmf,
        finalSellingPriceKmf: pricingCalc.finalSellingPriceKmf,
        grossMarginKmf: pricingCalc.grossMarginKmf,
        grossMarginPercent: pricingCalc.grossMarginPercent,
        note: "Calcul initial lors de l'importation Alibaba (Statut DRAFT)",
        createdById: user.id,
      },
    });

    // f. Mettre à jour ou créer l'ImportJob en COMPLETED
    if (input.importJobId) {
      await tx.importJob.update({
        where: { id: input.importJobId },
        data: {
          status: ImportJobStatus.COMPLETED,
          supplierId: supplier.id,
          productId: product.id,
          extractedData: JSON.parse(JSON.stringify(input)),
          errorMessage: null,
          completedAt: new Date(),
        },
      });
    } else {
      await tx.importJob.create({
        data: {
          tenantId,
          sourceUrl: input.sourceUrl,
          platform: 'ALIBABA',
          method: ImportMethod.MANUAL,
          status: ImportJobStatus.COMPLETED,
          supplierId: supplier.id,
          productId: product.id,
          createdById: user.id,
          extractedData: JSON.parse(JSON.stringify(input)),
          startedAt: new Date(),
          completedAt: new Date(),
        },
      });
    }

    // g. Journalisation de sécurité
    await tx.auditLog.create({
      data: {
        tenantId,
        actorId: user.id,
        actorEmail: user.email,
        action: 'CONFIRM_ALIBABA_PRODUCT_IMPORT',
        entityType: 'Product',
        entityId: product.id,
        metadata: {
          name: product.name,
          slug: product.slug,
          status: product.status,
          sellingPriceKmf: product.sellingPriceKmf.toString(),
          supplierName: supplier.name,
          imagesMirroredToCloudinary: imageReport.mirroredCount,
          imagesMirrorFailed: imageReport.failedCount,
        },
      },
    });

    return product;
  });
  } catch (error) {
    // La base n'a rien enregistré : on nettoie Cloudinary pour ne pas laisser d'images orphelines
    await rollbackMirroredImages(imageReport.images);
    throw error;
  }

  return {
    images: {
      cloudinaryEnabled: imageReport.cloudinaryEnabled,
      mirroredCount: imageReport.mirroredCount,
      failedCount: imageReport.failedCount,
      total: imageReport.images.length,
    },
    productId: createdProduct.id,
    slug: createdProduct.slug,
    name: createdProduct.name,
    status: createdProduct.status,
    sellingPriceKmf: createdProduct.sellingPriceKmf.toString(),
    totalLandedCostKmf: createdProduct.totalLandedCostKmf.toString(),
    grossMarginKmf: createdProduct.grossMarginKmf.toString(),
  };
}

/**
 * Étape 3 : Annule une tâche d'importation non confirmée.
 */
export async function cancelAlibabaImportJob(
  importJobId: string,
  user: SessionUser,
) {
  const tenantId = user.tenantId || DEFAULT_TENANT_ID;
  const existing = await prisma.importJob.findFirst({
    where: { id: importJobId, tenantId },
  });

  if (!existing || existing.productId) {
    return { cancelled: false };
  }

  await prisma.importJob.update({
    where: { id: existing.id },
    data: {
      status: ImportJobStatus.FAILED,
      errorMessage: "Importation annulée par l'utilisateur avant confirmation.",
      completedAt: new Date(),
    },
  });

  return { cancelled: true };
}
