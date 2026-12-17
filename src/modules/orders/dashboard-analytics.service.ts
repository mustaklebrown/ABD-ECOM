import Decimal from "decimal.js";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import { toDecimal } from "@/lib/currency";
import type {
  CategoryDistributionPoint,
  DashboardMetrics,
  MonthlySalesPoint,
  TopProductMetric,
} from "@/types";

export interface DashboardDataPayload {
  dbConnected: boolean;
  dbError?: string;
  metrics: DashboardMetrics;
  monthlySales: MonthlySalesPoint[];
  categoryDistribution: CategoryDistributionPoint[];
  topSellingProducts: TopProductMetric[];
  mostProfitableProducts: TopProductMetric[];
  recentImports: Array<{
    id: string;
    sourceUrl: string;
    status: string;
    method: string;
    productName: string | null;
    createdAt: string;
  }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    customerName: string;
    customerPhone: string;
    island: string;
    totalAmountKmf: string;
    status: string;
    createdAt: string;
  }>;
  activeExchangeRates: Array<{
    baseCurrency: string;
    targetCurrency: string;
    rate: string;
    effectiveFrom: string;
  }>;
}

const EMPTY_METRICS: DashboardMetrics = {
  totalProducts: 0,
  importedProductsCount: 0,
  publishedProductsCount: 0,
  draftProductsCount: 0,
  totalOrders: 0,
  pendingOrdersCount: 0,
  revenueKmf: "0",
  cogsKmf: "0",
  grossMarginKmf: "0",
  grossMarginPercent: "0.00",
  activeSuppliersCount: 0,
  categoriesCount: 0,
};

/**
 * Calcule l'intégralité des indicateurs du Dashboard Analytics à partir des données
 * réelles stockées dans PostgreSQL via Prisma et Decimal.js.
 * Aucune donnée fictive n'est générée.
 */
export async function getDashboardAnalyticsData(
  tenantId: string = DEFAULT_TENANT_ID
): Promise<DashboardDataPayload> {
  try {
    const [
      totalProducts,
      importedProductsCount,
      publishedProductsCount,
      draftProductsCount,
      totalOrders,
      pendingOrdersCount,
      activeSuppliersCount,
      categories,
      validOrders,
      productsWithSales,
      recentImportsRaw,
      recentOrdersRaw,
      exchangeRatesRaw,
    ] = await Promise.all([
      prisma.product.count({ where: { tenantId } }),
      prisma.importJob.count({
        where: { tenantId, status: "COMPLETED" },
      }),
      prisma.product.count({
        where: { tenantId, status: "PUBLISHED" },
      }),
      prisma.product.count({
        where: { tenantId, status: "DRAFT" },
      }),
      prisma.order.count({ where: { tenantId } }),
      prisma.order.count({
        where: { tenantId, status: "PENDING" },
      }),
      prisma.supplier.count({ where: { tenantId } }),
      prisma.category.findMany({
        where: { tenantId },
        include: {
          products: {
            select: { id: true, status: true },
          },
        },
        orderBy: { name: "asc" },
      }),
      prisma.order.findMany({
        where: {
          tenantId,
          status: {
            notIn: ["CANCELLED", "RETURNED"],
          },
        },
        select: {
          id: true,
          totalAmountKmf: true,
          totalCostKmf: true,
          totalGrossMarginKmf: true,
          createdAt: true,
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.product.findMany({
        where: { tenantId },
        include: {
          orderItems: {
            where: {
              order: {
                status: { notIn: ["CANCELLED", "RETURNED"] },
              },
            },
            select: {
              quantity: true,
              totalPriceKmf: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 25,
      }),
      prisma.importJob.findMany({
        where: { tenantId },
        include: {
          product: {
            select: { name: true },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
      prisma.order.findMany({
        where: { tenantId },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
      prisma.exchangeRate.findMany({
        where: { tenantId, isActive: true },
        orderBy: { baseCurrency: "asc" },
      }),
    ]);

    // Calculs financiers exacts avec Decimal.js sur les commandes réelles
    let totalRevenue = new Decimal(0);
    let totalCogs = new Decimal(0);
    let totalMargin = new Decimal(0);

    const monthlyMap = new Map<
      string,
      { revenue: Decimal; cost: Decimal; margin: Decimal; count: number }
    >();

    for (const order of validOrders) {
      const rev = toDecimal(order.totalAmountKmf.toString());
      const cost = toDecimal(order.totalCostKmf.toString());
      const margin = toDecimal(order.totalGrossMarginKmf.toString());

      totalRevenue = totalRevenue.plus(rev);
      totalCogs = totalCogs.plus(cost);
      totalMargin = totalMargin.plus(margin);

      const monthKey = new Intl.DateTimeFormat("fr-FR", {
        month: "short",
        year: "2-digit",
      }).format(order.createdAt);

      const current = monthlyMap.get(monthKey) ?? {
        revenue: new Decimal(0),
        cost: new Decimal(0),
        margin: new Decimal(0),
        count: 0,
      };

      monthlyMap.set(monthKey, {
        revenue: current.revenue.plus(rev),
        cost: current.cost.plus(cost),
        margin: current.margin.plus(margin),
        count: current.count + 1,
      });
    }

    const grossMarginPercent = totalRevenue.gt(0)
      ? totalMargin.div(totalRevenue).mul(100).toDecimalPlaces(2)
      : new Decimal(0);

    const monthlySales: MonthlySalesPoint[] = Array.from(monthlyMap.entries()).map(
      ([month, data]) => ({
        month,
        revenueKmf: Number(data.revenue.toFixed(0)),
        costKmf: Number(data.cost.toFixed(0)),
        marginKmf: Number(data.margin.toFixed(0)),
        ordersCount: data.count,
      })
    );

    const categoryDistribution: CategoryDistributionPoint[] = categories.map(
      (cat) => ({
        categoryName: cat.name,
        productCount: cat.products.length,
        publishedCount: cat.products.filter((p) => p.status === "PUBLISHED")
          .length,
        defaultMarginPercent: Number(cat.defaultMarginPercent.toString()),
      })
    );

    const mappedProducts: TopProductMetric[] = productsWithSales.map((prod) => {
      let unitsSold = 0;
      let productRevenue = new Decimal(0);

      for (const item of prod.orderItems) {
        unitsSold += item.quantity;
        productRevenue = productRevenue.plus(
          toDecimal(item.totalPriceKmf.toString())
        );
      }

      return {
        id: prod.id,
        name: prod.name,
        slug: prod.slug,
        status: prod.status,
        sellingPriceKmf: prod.sellingPriceKmf.toString(),
        totalLandedCostKmf: prod.totalLandedCostKmf.toString(),
        grossMarginKmf: prod.grossMarginKmf.toString(),
        grossMarginPercent: prod.grossMarginPercent.toString(),
        unitsSold,
        totalRevenueKmf: productRevenue.toFixed(2),
      };
    });

    const topSellingProducts = [...mappedProducts]
      .sort((a, b) => b.unitsSold - a.unitsSold)
      .slice(0, 5);

    const mostProfitableProducts = [...mappedProducts]
      .sort((a, b) =>
        toDecimal(b.grossMarginKmf).comparedTo(toDecimal(a.grossMarginKmf))
      )
      .slice(0, 5);

    return {
      dbConnected: true,
      metrics: {
        totalProducts,
        importedProductsCount,
        publishedProductsCount,
        draftProductsCount,
        totalOrders,
        pendingOrdersCount,
        revenueKmf: totalRevenue.toFixed(2),
        cogsKmf: totalCogs.toFixed(2),
        grossMarginKmf: totalMargin.toFixed(2),
        grossMarginPercent: grossMarginPercent.toFixed(2),
        activeSuppliersCount,
        categoriesCount: categories.length,
      },
      monthlySales,
      categoryDistribution,
      topSellingProducts,
      mostProfitableProducts,
      recentImports: recentImportsRaw.map((job) => ({
        id: job.id,
        sourceUrl: job.sourceUrl,
        status: job.status,
        method: job.method,
        productName: job.product?.name ?? null,
        createdAt: job.createdAt.toISOString(),
      })),
      recentOrders: recentOrdersRaw.map((ord) => ({
        id: ord.id,
        orderNumber: ord.orderNumber,
        customerName: ord.customerName,
        customerPhone: ord.customerPhone,
        island: ord.island,
        totalAmountKmf: ord.totalAmountKmf.toString(),
        status: ord.status,
        createdAt: ord.createdAt.toISOString(),
      })),
      activeExchangeRates: exchangeRatesRaw.map((rate) => ({
        baseCurrency: rate.baseCurrency,
        targetCurrency: rate.targetCurrency,
        rate: rate.rate.toString(),
        effectiveFrom: rate.effectiveFrom.toISOString(),
      })),
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Impossible de joindre la base de données PostgreSQL.";
    return {
      dbConnected: false,
      dbError: message,
      metrics: EMPTY_METRICS,
      monthlySales: [],
      categoryDistribution: [],
      topSellingProducts: [],
      mostProfitableProducts: [],
      recentImports: [],
      recentOrders: [],
      activeExchangeRates: [],
    };
  }
}
