import { describe, expect, it } from "vitest";
import { DEFAULT_CATEGORIES, SHOWCASE_PRODUCTS, getCategoryVisual } from "@/lib/store-showcase";
import { formatKmf } from "@/lib/currency";
import {
  ORDER_STATUS_META,
  ORDER_TIMELINE_STEPS,
  parseOrderStatusHistory,
} from "@/modules/orders/order-status";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  estimateChinaToComorosShippingKmf,
  evaluateCouponDiscountKmf,
} from "@/modules/logistics/shipping-estimator";

describe("ABD-ECOM Phase 5 — Boutique, Catégories et Images", () => {
  it("fournit les 5 catégories avec leurs images haute définition et marges par défaut", () => {
    expect(DEFAULT_CATEGORIES).toHaveLength(5);

    const slugs = DEFAULT_CATEGORIES.map((c) => c.slug);
    expect(slugs).toContain("cosmetiques");
    expect(slugs).toContain("beaute");
    expect(slugs).toContain("accessoires");
    expect(slugs).toContain("maison");
    expect(slugs).toContain("electronique");

    DEFAULT_CATEGORIES.forEach((cat) => {
      expect(cat.imageUrl).toMatch(/^\/images\/categories\/.+\.jpg$/);
      expect(Number(cat.defaultMarginPercent)).toBeGreaterThan(0);
    });
  });

  it("mappe correctement chaque catégorie vers son visuel, icône et image dédiés", () => {
    const electronique = getCategoryVisual("electronique");
    expect(electronique.tag).toBe("High-Tech & Gadgets");
    expect(electronique.image).toBe("/images/categories/electronique.jpg");

    const cosmetiques = getCategoryVisual("cosmetiques");
    expect(cosmetiques.tag).toBe("Soins & Maquillage");
    expect(cosmetiques.image).toBe("/images/categories/cosmetiques.jpg");

    const beaute = getCategoryVisual("beaute");
    expect(beaute.tag).toBe("Parfums & Bien-être");
    expect(beaute.image).toBe("/images/categories/beaute.jpg");

    const accessoires = getCategoryVisual("accessoires");
    expect(accessoires.tag).toBe("Mode & Montres");
    expect(accessoires.image).toBe("/images/categories/accessoires.jpg");

    const maison = getCategoryVisual("maison");
    expect(maison.tag).toBe("Maison & Équipement");
    expect(maison.image).toBe("/images/categories/maison.jpg");
  });

  it("fournit les produits vitrines avec photos et prix en KMF", () => {
    expect(SHOWCASE_PRODUCTS.length).toBeGreaterThanOrEqual(4);

    SHOWCASE_PRODUCTS.forEach((prod) => {
      expect(prod.primaryImageUrl).toMatch(/^\/images\/products\/.+\.jpg$/);
      expect(Number(prod.sellingPriceKmf)).toBeGreaterThan(0);
      expect(prod.stockQuantity).toBeGreaterThan(0);
      expect(formatKmf(prod.sellingPriceKmf)).toContain("KMF");
    });
  });

  it("gère les 7 statuts de commande et l'historique de suivi (statusHistory)", () => {
    expect(ORDER_TIMELINE_STEPS).toEqual([
      "PENDING",
      "CONFIRMED",
      "PROCESSING",
      "SHIPPED",
      "DELIVERED",
    ]);
    expect(Object.keys(ORDER_STATUS_META)).toHaveLength(7);

    const fallbackHistory = parseOrderStatusHistory(
      null,
      "CONFIRMED",
      "2026-11-29T10:00:00.000Z"
    );
    expect(fallbackHistory).toHaveLength(1);
    expect(fallbackHistory[0].status).toBe("CONFIRMED");

    const parsedHistory = parseOrderStatusHistory(
      [
        { status: "PENDING", at: "2026-11-29T10:00:00.000Z", note: "Reçue" },
        { status: "SHIPPED", at: "2026-11-29T14:00:00.000Z", note: "Livreur Moroni" },
      ],
      "SHIPPED",
      "2026-11-29T10:00:00.000Z"
    );
    expect(parsedHistory).toHaveLength(2);
    expect(parsedHistory[1].note).toBe("Livreur Moroni");
  });

  it("applique le rate-limiting sur les endpoints sensibles", () => {
    const key = `test-limit-${Date.now()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    const blocked = checkRateLimit(key, 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  it("calcule exactement le fret Chine → Comores (Aérien/Maritime & inter-îles) et les codes promo en KMF", () => {
    const airAnjouan = estimateChinaToComorosShippingKmf({
      unitPrice: "20",
      currency: "USD",
      quantity: 1,
      weightKg: 2,
      shippingMethod: "AIR_EXPRESS",
      island: "Anjouan (Ndzuwani)",
    });
    expect(Number(airAnjouan.goodsCostKmf)).toBe(9100);
    expect(Number(airAnjouan.internationalFreightKmf)).toBe(13000);
    expect(Number(airAnjouan.interIslandFeeKmf)).toBe(2500);
    expect(Number(airAnjouan.estimatedTotalKmf)).toBeGreaterThan(25000);

    const pctOk = evaluateCouponDiscountKmf(
      {
        code: "COMORES10",
        discountType: "PERCENTAGE",
        discountValue: "10",
        minOrderKmf: "10000",
        maxUses: 50,
        usedCount: 5,
        isActive: true,
        expiresAt: null,
      },
      "20000"
    );
    expect(pctOk.valid).toBe(true);
    expect(pctOk.discountKmf).toBe("2000.00");

    const minOrderFail = evaluateCouponDiscountKmf(
      {
        code: "VIP5000",
        discountType: "FIXED_KMF",
        discountValue: "5000",
        minOrderKmf: "30000",
        maxUses: null,
        usedCount: 0,
        isActive: true,
        expiresAt: null,
      },
      "15000"
    );
    expect(minOrderFail.valid).toBe(false);
  });

  it("applique la configuration personnalisée du fret, îles, douane, autres frais et arrondi KMF", () => {
    const custom = estimateChinaToComorosShippingKmf({
      unitPrice: "20",
      currency: "USD",
      quantity: 1,
      weightKg: 2,
      shippingMethod: "AIR_EXPRESS",
      island: "Anjouan (Ndzuwani)",
      config: {
        airRatePerKgKmf: "8000",
        airMinFreightKmf: "5000",
        airEstimatedDays: "5 à 8 jours",
        anjouanSurchargeKmf: "3500",
        customsPercent: "20",
        serviceFeePercent: "12",
        serviceFeeMinKmf: "2000",
        otherFixedFeeKmf: "1250",
        otherFeeLabel: "Frais dossier douane",
        roundingMode: "NEAREST_500",
      },
    });

    // Marchandise: 20 * 455 = 9 100
    // Fret aérien: 2 * 8 000 = 16 000
    // Île Anjouan: 3 500
    // Douane 20%: 1 820
    // Service Agent max(2 000, 9 100 * 12% = 1 092) = 2 000
    // Autres frais: 1 250
    // Total brut: 33 670 -> NEAREST_500 = 34 000
    expect(custom.goodsCostKmf).toBe("9100.00");
    expect(custom.internationalFreightKmf).toBe("16000.00");
    expect(custom.interIslandFeeKmf).toBe("3500.00");
    expect(custom.estimatedCustomsKmf).toBe("1820.00");
    expect(custom.serviceFeeKmf).toBe("2000.00");
    expect(custom.otherFixedFeeKmf).toBe("1250.00");
    expect(custom.otherFeeLabel).toBe("Frais dossier douane");
    expect(custom.estimatedTotalKmf).toBe("34000.00");
    expect(custom.estimatedDays).toBe("5 à 8 jours (Fret Aérien)");
  });
});