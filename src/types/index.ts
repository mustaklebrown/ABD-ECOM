export type AppRole = "ADMIN" | "STAFF" | "CUSTOMER";

export type SupportedCurrency = "KMF" | "USD" | "EUR" | "CNY";

export type RoundingStrategy = "NONE" | "NEAREST_100" | "NEAREST_500";

export type PricingStrategyType = "PERCENTAGE" | "FIXED_AMOUNT" | "CATEGORY";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: AppRole;
  tenantId: string;
  image?: string | null;
  phone?: string | null;
  isActive?: boolean;
}

export interface DashboardMetrics {
  totalProducts: number;
  importedProductsCount: number;
  publishedProductsCount: number;
  draftProductsCount: number;
  totalOrders: number;
  pendingOrdersCount: number;
  revenueKmf: string;
  cogsKmf: string;
  grossMarginKmf: string;
  grossMarginPercent: string;
  activeSuppliersCount: number;
  categoriesCount: number;
}

export interface MonthlySalesPoint {
  month: string;
  revenueKmf: number;
  costKmf: number;
  marginKmf: number;
  ordersCount: number;
}

export interface CategoryDistributionPoint {
  categoryName: string;
  productCount: number;
  publishedCount: number;
  defaultMarginPercent: number;
}

export interface TopProductMetric {
  id: string;
  name: string;
  slug: string;
  status: string;
  sellingPriceKmf: string;
  totalLandedCostKmf: string;
  grossMarginKmf: string;
  grossMarginPercent: string;
  unitsSold: number;
  totalRevenueKmf: string;
}
