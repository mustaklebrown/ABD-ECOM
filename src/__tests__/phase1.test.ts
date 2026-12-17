import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import {
  calculateProductPricingKmf,
  resolvePricingRulePriority,
} from "@/modules/pricing/pricing-engine";
import { isSafeAlibabaUrl } from "@/modules/importer/url-validator";
import { applyKmfRounding, convertToKmf } from "@/lib/currency";
import { hasPermission, canAccessAdminSpace } from "@/lib/permissions";

describe("ABD-ECOM Phase 1 — Pricing Engine (Decimal.js & KMF)", () => {
  it("convertit exactement les devises fournisseurs en KMF sans erreur flottante", () => {
    const usdToKmf = convertToKmf("19.99", "455");
    expect(usdToKmf.toFixed(2)).toBe("9095.45");
  });

  it("arrondit les prix de vente KMF aux paliers 100 KMF et 500 KMF", () => {
    expect(applyKmfRounding("12340", "NEAREST_100").toFixed(0)).toBe("12400");
    expect(applyKmfRounding("12340", "NEAREST_500").toFixed(0)).toBe("12500");
    expect(applyKmfRounding("12000", "NEAREST_100").toFixed(0)).toBe("12000");
  });

  it("calcule la Stratégie A (Pourcentage) avec coût complet en KMF", () => {
    const res = calculateProductPricingKmf({
      supplierPrice: "10",
      supplierCurrency: "USD",
      exchangeRateToKmf: "450", // 4 500 KMF
      shippingCostKmf: "1500",
      customsDutyKmf: "1000",
      otherFeesKmf: "500", // Total Landed Cost = 7 500 KMF
      strategy: "PERCENTAGE",
      marginValue: "40", // 7500 * 1.40 = 10 500 KMF
      roundingMode: "NEAREST_100",
    });

    expect(res.totalLandedCostKmf).toBe("7500.00");
    expect(res.finalSellingPriceKmf).toBe("10500.00");
    expect(res.grossMarginKmf).toBe("3000.00");
    expect(res.grossMarginPercent).toBe("40.00");
  });

  it("calcule la Stratégie B (Montant fixe en KMF)", () => {
    const res = calculateProductPricingKmf({
      supplierPrice: "100",
      supplierCurrency: "CNY",
      exchangeRateToKmf: "63.5", // 6 350 KMF
      shippingCostKmf: "1650", // Total = 8 000 KMF
      strategy: "FIXED_AMOUNT",
      marginValue: "3220", // 8000 + 3220 = 11 220 -> arrondi 500 = 11 500 KMF
      roundingMode: "NEAREST_500",
    });

    expect(res.totalLandedCostKmf).toBe("8000.00");
    expect(res.finalSellingPriceKmf).toBe("11500.00");
    expect(res.grossMarginKmf).toBe("3500.00");
  });

  it("respecte la priorité des règles : PRODUCT > CATEGORY > GLOBAL", () => {
    const resolved = resolvePricingRulePriority([
      {
        scope: "GLOBAL",
        strategy: "PERCENTAGE",
        marginValue: "30",
        roundingMode: "NEAREST_100",
      },
      {
        scope: "CATEGORY",
        strategy: "CATEGORY",
        marginValue: "45",
        roundingMode: "NEAREST_100",
      },
      {
        scope: "PRODUCT",
        strategy: "FIXED_AMOUNT",
        marginValue: "5000",
        roundingMode: "NEAREST_500",
      },
    ]);

    expect(resolved.scope).toBe("PRODUCT");
    expect(resolved.marginValue).toBe("5000");
  });
});

describe("ABD-ECOM Phase 1 — Sécurité URL Alibaba & Protection SSRF", () => {
  it("autorise une URL produit HTTPS officielle Alibaba", () => {
    const check = isSafeAlibabaUrl(
      "https://french.alibaba.com/product-detail/Smart-Watch-1600123456.html"
    );
    expect(check.valid).toBe(true);
  });

  it("bloque les URL non-HTTPS, les IP locales (SSRF) et les domaines tiers", () => {
    expect(isSafeAlibabaUrl("http://www.alibaba.com/item/1.html").valid).toBe(
      false
    );
    expect(isSafeAlibabaUrl("https://127.0.0.1/admin").valid).toBe(false);
    expect(isSafeAlibabaUrl("https://localhost:3000/api").valid).toBe(false);
    expect(isSafeAlibabaUrl("https://169.254.169.254/latest/meta-data").valid).toBe(
      false
    );
    expect(isSafeAlibabaUrl("https://evil-site.com/alibaba.com").valid).toBe(
      false
    );
  });
});

describe("ABD-ECOM Phase 1 — Contrôle RBAC & Rôles", () => {
  it("interdit l'accès admin au rôle CUSTOMER et autorise ADMIN / STAFF", () => {
    expect(canAccessAdminSpace("CUSTOMER")).toBe(false);
    expect(canAccessAdminSpace("STAFF")).toBe(true);
    expect(canAccessAdminSpace("ADMIN")).toBe(true);

    expect(hasPermission("CUSTOMER", "products:write")).toBe(false);
    expect(hasPermission("STAFF", "products:write")).toBe(true);
    expect(hasPermission("STAFF", "users:manage")).toBe(false);
    expect(hasPermission("ADMIN", "users:manage")).toBe(true);
  });

  it("hache et vérifie correctement le mot de passe du Seed Admin via Better Auth", async () => {
    const adminPlain = "Admin@AbdEcom2026!";
    const hashed = await hashPassword(adminPlain);
    expect(hashed).toBeDefined();
    expect(hashed).not.toBe(adminPlain);

    const isValid = await verifyPassword({
      hash: hashed,
      password: adminPlain,
    });
    expect(isValid).toBe(true);
  });
});
