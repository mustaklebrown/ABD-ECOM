export interface StockLevelSummary {
  productId: string;
  productName: string;
  sku: string | null;
  stockQuantity: number;
  lowStockAlert: number;
  isLowStock: boolean;
  isOutOfStock: boolean;
}
