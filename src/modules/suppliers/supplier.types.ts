export interface SupplierSummary {
  id: string;
  name: string;
  country: string;
  platform: string;
  url: string | null;
  email: string | null;
  phone: string | null;
  isVerified: boolean;
  productsCount: number;
}
