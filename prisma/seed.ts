import 'dotenv/config';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  PrismaClient,
  CurrencyCode,
  PricingRuleScope,
  PricingStrategy,
  RoundingMode,
  ProductStatus,
  UserRole,
} from '../src/generated/prisma/client';
import { hashPassword } from 'better-auth/crypto';
import Decimal from 'decimal.js';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const DEFAULT_TENANT_ID = 'abd-ecom-main';

async function main() {
  console.log(
    '🌱 Initialisation des données de configuration ABD-ECOM (Union des Comores)...',
  );

  // ==========================================================================
  // 0. Compte Administrateur Principal ABD-ECOM (Seed Admin)
  // ==========================================================================
  const adminEmail = (
    process.env.ADMIN_INITIAL_EMAIL || 'admin@abd-ecom.km'
  ).toLowerCase();
  const adminPassword =
    process.env.ADMIN_INITIAL_PASSWORD || 'Admin@AbdEcom2026!';
  const adminName = process.env.ADMIN_INITIAL_NAME || 'Administrateur ABD-ECOM';
  const adminPhone = process.env.ADMIN_INITIAL_PHONE || '+269 321 00 00';

  const hashedPassword = await hashPassword(adminPassword);

  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      role: UserRole.ADMIN,
      tenantId: DEFAULT_TENANT_ID,
      phone: adminPhone,
      emailVerified: true,
      isActive: true,
    },
    create: {
      tenantId: DEFAULT_TENANT_ID,
      name: adminName,
      email: adminEmail,
      emailVerified: true,
      phone: adminPhone,
      role: UserRole.ADMIN,
      isActive: true,
    },
  });

  // Synchronisation du compte d'authentification Better Auth (providerId: "credential")
  const existingCredentialAccount = await prisma.account.findFirst({
    where: {
      userId: adminUser.id,
      providerId: 'credential',
    },
  });

  if (existingCredentialAccount) {
    await prisma.account.update({
      where: { id: existingCredentialAccount.id },
      data: {
        accountId: adminUser.id,
        password: hashedPassword,
      },
    });
  } else {
    await prisma.account.create({
      data: {
        userId: adminUser.id,
        accountId: adminUser.id,
        providerId: 'credential',
        password: hashedPassword,
      },
    });
  }

  await prisma.auditLog.create({
    data: {
      tenantId: DEFAULT_TENANT_ID,
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: 'SEED_ADMIN_USER',
      entityType: 'User',
      entityId: adminUser.id,
      metadata: {
        role: UserRole.ADMIN,
        email: adminUser.email,
      },
    },
  });

  console.log(
    `👤 Administrateur ABD-ECOM prêt : ${adminEmail} (Rôle: ${adminUser.role})`,
  );

  // ==========================================================================
  // 1. Catégories initiales avec photos réelles et marges par défaut
  // ==========================================================================
  const initialCategories = [
    {
      name: 'Cosmétiques',
      slug: 'cosmetiques',
      description: 'Soins du visage, crèmes, sérums et maquillage certifiés.',
      imageUrl: '/images/categories/cosmetiques.jpg',
      defaultMarginPercent: new Decimal(50),
    },
    {
      name: 'Beauté',
      slug: 'beaute',
      description: 'Parfums haut de gamme, soins capillaires et bien-être.',
      imageUrl: '/images/categories/beaute.jpg',
      defaultMarginPercent: new Decimal(45),
    },
    {
      name: 'Accessoires',
      slug: 'accessoires',
      description: 'Montres connectées, maroquinerie italienne et lunettes.',
      imageUrl: '/images/categories/accessoires.jpg',
      defaultMarginPercent: new Decimal(35),
    },
    {
      name: 'Maison',
      slug: 'maison',
      description: 'Décoration contemporaine, diffuseurs et confort domestique.',
      imageUrl: '/images/categories/maison.jpg',
      defaultMarginPercent: new Decimal(30),
    },
    {
      name: 'Électronique',
      slug: 'electronique',
      description: 'Smartphones, écouteurs sans fil, chargeurs et gadgets.',
      imageUrl: '/images/categories/electronique.jpg',
      defaultMarginPercent: new Decimal(25),
    },
  ];

  const createdCategories: Record<string, string> = {};

  for (const cat of initialCategories) {
    const category = await prisma.category.upsert({
      where: {
        tenantId_slug: {
          tenantId: DEFAULT_TENANT_ID,
          slug: cat.slug,
        },
      },
      update: {
        name: cat.name,
        description: cat.description,
        imageUrl: cat.imageUrl,
        defaultMarginPercent: cat.defaultMarginPercent.toFixed(2),
      },
      create: {
        tenantId: DEFAULT_TENANT_ID,
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        imageUrl: cat.imageUrl,
        defaultMarginPercent: cat.defaultMarginPercent.toFixed(2),
        isActive: true,
      },
    });

    createdCategories[cat.slug] = category.id;

    // Règle de tarification associée à la catégorie
    const existingRule = await prisma.pricingRule.findFirst({
      where: {
        tenantId: DEFAULT_TENANT_ID,
        scope: PricingRuleScope.CATEGORY,
        categoryId: category.id,
      },
    });

    if (!existingRule) {
      await prisma.pricingRule.create({
        data: {
          tenantId: DEFAULT_TENANT_ID,
          name: `Marge Catégorie - ${cat.name}`,
          scope: PricingRuleScope.CATEGORY,
          strategy: PricingStrategy.CATEGORY,
          marginValue: cat.defaultMarginPercent.toFixed(2),
          roundingMode: RoundingMode.NEAREST_100,
          priority: 2,
          categoryId: category.id,
          isActive: true,
        },
      });
    }
  }

  // ==========================================================================
  // 2. Fournisseur Alibaba de référence
  // ==========================================================================
  let defaultSupplier = await prisma.supplier.findFirst({
    where: {
      tenantId: DEFAULT_TENANT_ID,
      platform: 'Alibaba',
    },
  });

  if (!defaultSupplier) {
    defaultSupplier = await prisma.supplier.create({
      data: {
        tenantId: DEFAULT_TENANT_ID,
        name: 'Shenzhen Gold Tech Co., Ltd',
        country: 'Chine',
        platform: 'Alibaba',
        url: 'https://goldtech.en.alibaba.com',
        isVerified: true,
        rating: '4.85',
        notes: 'Fournisseur vérifié avec contrôle qualité Trade Assurance.',
      },
    });
  }

  // ==========================================================================
  // 3. Règle de tarification globale par défaut (Priorité 3)
  // ==========================================================================
  const globalRule = await prisma.pricingRule.findFirst({
    where: {
      tenantId: DEFAULT_TENANT_ID,
      scope: PricingRuleScope.GLOBAL,
    },
  });

  if (!globalRule) {
    await prisma.pricingRule.create({
      data: {
        tenantId: DEFAULT_TENANT_ID,
        name: 'Règle Globale Standard ABD-ECOM',
        scope: PricingRuleScope.GLOBAL,
        strategy: PricingStrategy.PERCENTAGE,
        marginValue: '35.00',
        roundingMode: RoundingMode.NEAREST_100,
        defaultShippingKmf: '2500.00',
        defaultCustomsPercent: '15.00',
        defaultOtherFeesKmf: '500.00',
        priority: 3,
        isActive: true,
      },
    });
  }

  // ==========================================================================
  // 4. Taux de change initiaux vers KMF (Franc Comorien)
  // ==========================================================================
  const initialRates: Array<{
    base: CurrencyCode;
    rate: string;
    notes: string;
  }> = [
    {
      base: CurrencyCode.EUR,
      rate: '491.967750',
      notes: 'Parité de référence EUR / KMF (Zone Franc Comorien)',
    },
    {
      base: CurrencyCode.USD,
      rate: '455.000000',
      notes: 'Taux de conversion initial USD -> KMF pour sourcing Alibaba',
    },
    {
      base: CurrencyCode.CNY,
      rate: '63.500000',
      notes: 'Taux de conversion initial Yuan (RMB/CNY) -> KMF',
    },
  ];

  for (const item of initialRates) {
    const existingActiveRate = await prisma.exchangeRate.findFirst({
      where: {
        tenantId: DEFAULT_TENANT_ID,
        baseCurrency: item.base,
        targetCurrency: CurrencyCode.KMF,
        isActive: true,
      },
    });

    if (!existingActiveRate) {
      await prisma.exchangeRate.create({
        data: {
          tenantId: DEFAULT_TENANT_ID,
          baseCurrency: item.base,
          targetCurrency: CurrencyCode.KMF,
          rate: item.rate,
          isActive: true,
          source: 'SEED_INITIAL',
          notes: item.notes,
          createdById: adminUser.id,
        },
      });
    }
  }

  // ==========================================================================
  // 5. Produits vitrines publiés avec photographies réelles et calculs KMF
  // ==========================================================================
  const showcaseProductsToSeed = [
    {
      name: 'Smartwatch Ultra Titanium S9 AMOLED',
      slug: 'smartwatch-ultra-titanium-s9',
      sku: 'AE-EL-SMART9',
      shortDescription:
        'Montre connectée étanche IP68 avec écran AMOLED haute résolution, moniteur cardiaque et autonomie 7 jours.',
      description:
        'Montre intelligente haut de gamme avec boîtier en titane brossé, écran couleur AMOLED Always-On et plus de 100 modes sportifs. Compatible iOS et Android avec synchronisation directe des appels et notifications.',
      status: ProductStatus.PUBLISHED,
      categorySlug: 'electronique',
      supplierPrice: new Decimal('22.50'),
      supplierCurrency: CurrencyCode.USD,
      exchangeRateUsed: new Decimal('455'),
      supplierCostKmf: new Decimal('10237.50'),
      shippingCostKmf: new Decimal('2500'),
      customsDutyKmf: new Decimal('1500'),
      otherFeesKmf: new Decimal('500'),
      totalLandedCostKmf: new Decimal('14737.50'),
      sellingPriceKmf: new Decimal('18500'),
      promoPriceKmf: new Decimal('16500'),
      isPromoActive: true,
      grossMarginKmf: new Decimal('3762.50'),
      grossMarginPercent: new Decimal('25.53'),
      stockQuantity: 15,
      isFeatured: true,
      publishedAt: new Date(),
      imageUrl: '/images/products/smartwatch-ultra.jpg',
    },
    {
      name: 'Sérum Visage Acide Hyaluronique Pure 30ml',
      slug: 'serum-acide-hyaluronique-pure-30ml',
      sku: 'AE-CS-SERUM30',
      shortDescription:
        'Sérum hydratant concentré anti-âge et éclat instantané. Flacon pipette en verre ambré.',
      description:
        'Formule exclusive enrichie en acide hyaluronique pur et vitamine B5. Pénètre rapidement pour repulper la peau, lisser les ridules et offrir une hydratation profonde adaptée au climat tropical comorien.',
      status: ProductStatus.PUBLISHED,
      categorySlug: 'cosmetiques',
      supplierPrice: new Decimal('7.80'),
      supplierCurrency: CurrencyCode.USD,
      exchangeRateUsed: new Decimal('455'),
      supplierCostKmf: new Decimal('3549'),
      shippingCostKmf: new Decimal('1200'),
      customsDutyKmf: new Decimal('700'),
      otherFeesKmf: new Decimal('250'),
      totalLandedCostKmf: new Decimal('5699'),
      sellingPriceKmf: new Decimal('8500'),
      promoPriceKmf: null,
      isPromoActive: false,
      grossMarginKmf: new Decimal('2801'),
      grossMarginPercent: new Decimal('49.15'),
      stockQuantity: 24,
      isFeatured: true,
      publishedAt: new Date(),
      imageUrl: '/images/products/serum-visage.jpg',
    },
    {
      name: 'Sac à Main Cabas Cuir Grainé Cognac',
      slug: 'sac-a-main-cabas-cuir-graine-cognac',
      sku: 'AE-AC-CABAS',
      shortDescription:
        'Sac à main élégant en cuir véritable finition grainée avec ferrures dorées et bandoulière amovible.',
      description:
        'Maroquinerie de haute facture en cuir grainé pleine fleur couleur cognac. Compartiment intérieur spacieux avec poche zippée, doublure soyeuse et renforts d’angle résistants.',
      status: ProductStatus.PUBLISHED,
      categorySlug: 'accessoires',
      supplierPrice: new Decimal('28.00'),
      supplierCurrency: CurrencyCode.USD,
      exchangeRateUsed: new Decimal('455'),
      supplierCostKmf: new Decimal('12740'),
      shippingCostKmf: new Decimal('3200'),
      customsDutyKmf: new Decimal('1800'),
      otherFeesKmf: new Decimal('400'),
      totalLandedCostKmf: new Decimal('18140'),
      sellingPriceKmf: new Decimal('24500'),
      promoPriceKmf: new Decimal('22000'),
      isPromoActive: true,
      grossMarginKmf: new Decimal('6360'),
      grossMarginPercent: new Decimal('35.06'),
      stockQuantity: 8,
      isFeatured: true,
      publishedAt: new Date(),
      imageUrl: '/images/products/sac-cuir.jpg',
    },
    {
      name: 'Diffuseur Ultrasonique Aromathérapie & LED',
      slug: 'diffuseur-ultrasonique-aromatherapie-led',
      sku: 'AE-MA-DIFFUSEUR',
      shortDescription:
        'Diffuseur d’huiles essentielles silencieux avec brumisation continue, anneau lumineux LED chaud et design céramique.',
      description:
        'Diffuseur moderne combinant technologie ultrasonique silencieuse et finitions épurées effet bois et céramique blanche. Idéal pour purifier et parfumer l’air intérieur de votre maison ou bureau.',
      status: ProductStatus.PUBLISHED,
      categorySlug: 'maison',
      supplierPrice: new Decimal('15.20'),
      supplierCurrency: CurrencyCode.USD,
      exchangeRateUsed: new Decimal('455'),
      supplierCostKmf: new Decimal('6916'),
      shippingCostKmf: new Decimal('1800'),
      customsDutyKmf: new Decimal('950'),
      otherFeesKmf: new Decimal('300'),
      totalLandedCostKmf: new Decimal('9966'),
      sellingPriceKmf: new Decimal('11500'),
      promoPriceKmf: null,
      isPromoActive: false,
      grossMarginKmf: new Decimal('1534'),
      grossMarginPercent: new Decimal('15.39'),
      stockQuantity: 12,
      isFeatured: true,
      publishedAt: new Date(),
      imageUrl: '/images/products/diffuseur-arome.jpg',
    },
  ];

  for (const prod of showcaseProductsToSeed) {
    const categoryId = createdCategories[prod.categorySlug];

    const productRecord = await prisma.product.upsert({
      where: {
        tenantId_slug: {
          tenantId: DEFAULT_TENANT_ID,
          slug: prod.slug,
        },
      },
      update: {
        name: prod.name,
        sku: prod.sku,
        shortDescription: prod.shortDescription,
        description: prod.description,
        status: prod.status,
        supplierPrice: prod.supplierPrice,
        supplierCurrency: prod.supplierCurrency,
        exchangeRateUsed: prod.exchangeRateUsed,
        supplierCostKmf: prod.supplierCostKmf,
        shippingCostKmf: prod.shippingCostKmf,
        customsDutyKmf: prod.customsDutyKmf,
        otherFeesKmf: prod.otherFeesKmf,
        totalLandedCostKmf: prod.totalLandedCostKmf,
        sellingPriceKmf: prod.sellingPriceKmf,
        promoPriceKmf: prod.promoPriceKmf,
        isPromoActive: prod.isPromoActive,
        grossMarginKmf: prod.grossMarginKmf,
        grossMarginPercent: prod.grossMarginPercent,
        stockQuantity: prod.stockQuantity,
        isFeatured: prod.isFeatured,
        publishedAt: prod.publishedAt,
        categoryId: categoryId ?? undefined,
        supplierId: defaultSupplier?.id,
      },
      create: {
        tenantId: DEFAULT_TENANT_ID,
        name: prod.name,
        slug: prod.slug,
        sku: prod.sku,
        shortDescription: prod.shortDescription,
        description: prod.description,
        status: prod.status,
        supplierPrice: prod.supplierPrice,
        supplierCurrency: prod.supplierCurrency,
        exchangeRateUsed: prod.exchangeRateUsed,
        supplierCostKmf: prod.supplierCostKmf,
        shippingCostKmf: prod.shippingCostKmf,
        customsDutyKmf: prod.customsDutyKmf,
        otherFeesKmf: prod.otherFeesKmf,
        totalLandedCostKmf: prod.totalLandedCostKmf,
        sellingPriceKmf: prod.sellingPriceKmf,
        promoPriceKmf: prod.promoPriceKmf,
        isPromoActive: prod.isPromoActive,
        grossMarginKmf: prod.grossMarginKmf,
        grossMarginPercent: prod.grossMarginPercent,
        stockQuantity: prod.stockQuantity,
        isFeatured: prod.isFeatured,
        publishedAt: prod.publishedAt,
        categoryId: categoryId ?? undefined,
        supplierId: defaultSupplier?.id,
      },
    });

    // Image associée au produit
    const existingImage = await prisma.productImage.findFirst({
      where: {
        productId: productRecord.id,
      },
    });

    if (!existingImage) {
      await prisma.productImage.create({
        data: {
          productId: productRecord.id,
          url: prod.imageUrl,
          altText: prod.name,
          position: 0,
          isPrimary: true,
        },
      });
    } else {
      await prisma.productImage.update({
        where: { id: existingImage.id },
        data: {
          url: prod.imageUrl,
          altText: prod.name,
        },
      });
    }
  }

  console.log(
    '✅ Initialisation terminée avec succès (Admin, Catégories, Produits vitrines avec images, Règles de prix, Taux de change KMF).',
  );
}

main()
  .catch((error) => {
    console.error('❌ Erreur lors du seed Prisma :', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });