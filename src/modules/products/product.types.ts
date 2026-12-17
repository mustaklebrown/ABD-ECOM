export interface ProductSummaryItem {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  status: "DRAFT" | "REVIEW" | "PUBLISHED" | "ARCHIVED";
  supplierPrice: string;
  supplierCurrency: "KMF" | "USD" | "EUR" | "CNY";
  totalLandedCostKmf: string;
  sellingPriceKmf: string;
  grossMarginKmf: string;
  grossMarginPercent: string;
  stockQuantity: number;
  categoryName: string | null;
  supplierName: string | null;
  primaryImageUrl: string | null;
  updatedAt: string;
}
