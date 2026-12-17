"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calculator,
  Plus,
  Trash2,
  RefreshCw,
  CheckCircle2,
  Loader2,
  History,
  Sliders,
  Tag,
  Layers,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { calculateProductPricingKmf } from "@/modules/pricing/pricing-engine";
import { formatCurrency, formatKmf } from "@/lib/currency";
import { formatDateTimeFr } from "@/lib/utils";
import type {
  PricingProductOption,
  PricingRuleDTO,
  PricingSnapshotDTO,
} from "@/modules/pricing/pricing.service";
import type { ExchangeRateItem } from "@/modules/pricing/currency.service";
import type {
  PricingStrategyType,
  RoundingStrategy,
  SupportedCurrency,
} from "@/types";

interface CategoryOption {
  id: string;
  name: string;
  slug: string;
  defaultMarginPercent: string;
}

export function PricingWorkspace({
  initialRules,
  initialSnapshots,
  initialProducts,
  initialCategories,
  activeRates,
  rateHistory,
}: {
  initialRules: PricingRuleDTO[];
  initialSnapshots: PricingSnapshotDTO[];
  initialProducts: PricingProductOption[];
  initialCategories: CategoryOption[];
  activeRates: ExchangeRateItem[];
  rateHistory: ExchangeRateItem[];
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"apply" | "rules" | "history">(
    "apply"
  );

  // ============================================================================
  // TAB 1 : SIMULATEUR & APPLICATION PRODUIT
  // ============================================================================
  const [selectedProductId, setSelectedProductId] = useState<string>(
    initialProducts[0]?.id || ""
  );
  const selectedProduct = initialProducts.find(
    (p) => p.id === selectedProductId
  );

  const [supplierPrice, setSupplierPrice] = useState<string>(
    selectedProduct?.supplierPrice || "15.00"
  );
  const [supplierCurrency, setSupplierCurrency] = useState<SupportedCurrency>(
    selectedProduct?.supplierCurrency || "USD"
  );
  const [selectedRateId, setSelectedRateId] = useState<string>("");
  const [exchangeRate, setExchangeRate] = useState<string>(
    selectedProduct?.exchangeRateUsed ||
      activeRates.find((r) => r.baseCurrency === "USD")?.rate ||
      "455"
  );
  const [shippingKmf, setShippingKmf] = useState<string>(
    selectedProduct?.shippingCostKmf || "2500"
  );
  const [customsKmf, setCustomsKmf] = useState<string>(
    selectedProduct?.customsDutyKmf || "1000"
  );
  const [otherFeesKmf, setOtherFeesKmf] = useState<string>(
    selectedProduct?.otherFeesKmf || "500"
  );
  const [strategy, setStrategy] = useState<PricingStrategyType>("PERCENTAGE");
  const [marginValue, setMarginValue] = useState<string>("35");
  const [roundingMode, setRoundingMode] = useState<RoundingStrategy>(
    selectedProduct?.roundingMode || "NEAREST_100"
  );
  const [isPromoActive, setIsPromoActive] = useState<boolean>(
    selectedProduct?.isPromoActive || false
  );
  const [promoPriceKmf, setPromoPriceKmf] = useState<string>(
    selectedProduct?.promoPriceKmf || ""
  );
  const [applyNote, setApplyNote] = useState<string>("");
  const [isApplying, setIsApplying] = useState<boolean>(false);

  function handleSelectProduct(prodId: string) {
    setSelectedProductId(prodId);
    const prod = initialProducts.find((p) => p.id === prodId);
    if (!prod) return;

    setSupplierPrice(prod.supplierPrice);
    setSupplierCurrency(prod.supplierCurrency);
    const matchingActive = activeRates.find(
      (r) => r.baseCurrency === prod.supplierCurrency
    );
    setSelectedRateId(matchingActive?.id || "");
    setExchangeRate(
      prod.supplierCurrency === "KMF"
        ? "1"
        : matchingActive?.rate || prod.exchangeRateUsed
    );
    setShippingKmf(prod.shippingCostKmf);
    setCustomsKmf(prod.customsDutyKmf);
    setOtherFeesKmf(prod.otherFeesKmf);
    setRoundingMode(prod.roundingMode);
    setIsPromoActive(prod.isPromoActive);
    setPromoPriceKmf(prod.promoPriceKmf || "");
  }

  function handleSelectRateOption(rateId: string) {
    setSelectedRateId(rateId);
    if (!rateId) return;
    const found = rateHistory.find((r) => r.id === rateId);
    if (found) {
      setExchangeRate(found.rate);
    }
  }

  const simulation = calculateProductPricingKmf({
    supplierPrice,
    supplierCurrency,
    exchangeRateToKmf: supplierCurrency === "KMF" ? "1" : exchangeRate,
    shippingCostKmf: shippingKmf,
    customsDutyKmf: customsKmf,
    otherFeesKmf,
    strategy,
    marginValue,
    roundingMode,
    promoPriceKmf: isPromoActive && promoPriceKmf ? promoPriceKmf : null,
  });

  async function handleApplyToProduct() {
    if (!selectedProductId) {
      toast.error("Sélectionnez d'abord un produit du catalogue.");
      return;
    }

    setIsApplying(true);
    try {
      const response = await fetch("/api/pricing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "APPLY_PRODUCT",
          payload: {
            productId: selectedProductId,
            exchangeRateId: selectedRateId || null,
            customExchangeRate:
              supplierCurrency === "KMF" ? "1" : exchangeRate,
            shippingCostKmf: shippingKmf,
            customsDutyKmf: customsKmf,
            otherFeesKmf,
            strategyOverride: strategy,
            marginValueOverride: marginValue,
            roundingModeOverride: roundingMode,
            promoPriceKmf: promoPriceKmf || null,
            isPromoActive,
            note: applyNote.trim() || null,
          },
        }),
      });

      const res = await response.json();
      if (!response.ok) {
        toast.error(res.error || "Impossible d'appliquer le prix.");
        return;
      }

      toast.success(
        res.message ||
          "Prix KMF appliqué et enregistré dans l'historique des prix !"
      );
      setApplyNote("");
      router.refresh();
    } catch {
      toast.error("Erreur réseau lors de l'application du prix.");
    } finally {
      setIsApplying(false);
    }
  }

  // ============================================================================
  // TAB 2 : RÈGLES DE TARIFICATION & RECALCUL GLOBAL
  // ============================================================================
  const [ruleName, setRuleName] = useState("");
  const [ruleScope, setRuleScope] = useState<"GLOBAL" | "CATEGORY" | "PRODUCT">(
    "CATEGORY"
  );
  const [ruleStrategy, setRuleStrategy] =
    useState<PricingStrategyType>("CATEGORY");
  const [ruleMargin, setRuleMargin] = useState("35");
  const [ruleRounding, setRuleRounding] =
    useState<RoundingStrategy>("NEAREST_100");
  const [ruleCategoryId, setRuleCategoryId] = useState(
    initialCategories[0]?.id || ""
  );
  const [ruleProductId, setRuleProductId] = useState(
    initialProducts[0]?.id || ""
  );
  const [isSavingRule, setIsSavingRule] = useState(false);
  const [isBulkRecalculating, setIsBulkRecalculating] = useState(false);

  async function handleSaveRule(e: React.FormEvent) {
    e.preventDefault();
    if (!ruleName.trim()) {
      toast.error("Veuillez saisir un nom pour la règle.");
      return;
    }

    setIsSavingRule(true);
    try {
      const response = await fetch("/api/pricing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "UPSERT_RULE",
          payload: {
            name: ruleName.trim(),
            scope: ruleScope,
            strategy: ruleStrategy,
            marginValue: ruleMargin,
            roundingMode: ruleRounding,
            categoryId: ruleScope === "CATEGORY" ? ruleCategoryId : null,
            productId: ruleScope === "PRODUCT" ? ruleProductId : null,
            isActive: true,
          },
        }),
      });

      const res = await response.json();
      if (!response.ok) {
        toast.error(res.error || "Erreur lors de l'enregistrement de la règle.");
        return;
      }

      toast.success(res.message || "Règle enregistrée !");
      setRuleName("");
      router.refresh();
    } catch {
      toast.error("Erreur serveur lors de la sauvegarde.");
    } finally {
      setIsSavingRule(false);
    }
  }

  async function handleDeleteRule(ruleId: string) {
    try {
      const response = await fetch(`/api/pricing/rules/${ruleId}`, {
        method: "DELETE",
      });
      const res = await response.json();
      if (!response.ok) {
        toast.error(res.error || "Suppression impossible.");
        return;
      }
      toast.success("Règle supprimée.");
      router.refresh();
    } catch {
      toast.error("Erreur lors de la suppression.");
    }
  }

  async function handleBulkRecalculate() {
    setIsBulkRecalculating(true);
    try {
      const response = await fetch("/api/pricing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "BULK_RECALCULATE",
          payload: {
            onlyDraftAndReview: false,
            note: "Recalcul automatique complet depuis le Pricing Engine",
          },
        }),
      });
      const res = await response.json();
      if (!response.ok) {
        toast.error(res.error || "Erreur lors du recalcul global.");
        return;
      }
      toast.success(
        res.message || "Catalogue recalculé avec succès en KMF !"
      );
      router.refresh();
    } catch {
      toast.error("Erreur réseau lors du recalcul global.");
    } finally {
      setIsBulkRecalculating(false);
    }
  }

  const availableRatesForCurrency = rateHistory.filter(
    (r) => r.baseCurrency === supplierCurrency
  );

  return (
    <div className="space-y-6">
      {/* Barre d'onglets + Bouton de recalcul global */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setActiveTab("apply")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              activeTab === "apply"
                ? "bg-brand-navy text-white"
                : "text-slate-600 hover:text-brand-navy"
            }`}
          >
            <Calculator className="h-4 w-4" />
            Simulation & Application KMF
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("rules")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              activeTab === "rules"
                ? "bg-brand-navy text-white"
                : "text-slate-600 hover:text-brand-navy"
            }`}
          >
            <Sliders className="h-4 w-4" />
            Règles de Priorité ({initialRules.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              activeTab === "history"
                ? "bg-brand-navy text-white"
                : "text-slate-600 hover:text-brand-navy"
            }`}
          >
            <History className="h-4 w-4" />
            Historique des Prix ({initialSnapshots.length})
          </button>
        </div>

        <Button
          type="button"
          variant="accent"
          size="sm"
          onClick={handleBulkRecalculate}
          disabled={isBulkRecalculating}
        >
          {isBulkRecalculating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Recalcul en cours...
            </>
          ) : (
            <>
              <RefreshCw className="h-4 w-4" />
              Recalculer tout le catalogue (KMF)
            </>
          )}
        </Button>
      </div>

      {/* =====================================================================
          ONGLET 1 : SIMULATION & APPLICATION SUR UN PRODUIT
      ===================================================================== */}
      {activeTab === "apply" && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader className="border-b border-slate-100 bg-slate-50/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>
                  Simulation & Validation des Prix en Franc Comorien (KMF)
                </CardTitle>
                <CardDescription>
                  Sélectionnez un produit du catalogue ou simulez librement,
                  choisissez le taux de change et enregistrez un snapshot.
                </CardDescription>
              </div>
              <Badge variant="accent">Précision Decimal.js</Badge>
            </div>
          </CardHeader>

          <CardContent className="pt-6">
            <div className="grid gap-8 lg:grid-cols-12">
              {/* Colonne Paramètres */}
              <div className="lg:col-span-7 space-y-5">
                <div className="space-y-1.5">
                  <Label htmlFor="pe-product">
                    Produit du catalogue à tarifer ({initialProducts.length})
                  </Label>
                  <select
                    id="pe-product"
                    value={selectedProductId}
                    onChange={(e) => handleSelectProduct(e.target.value)}
                    className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-navy"
                  >
                    <option value="">
                      -- Mode Simulation Libre (sans produit lié) --
                    </option>
                    {initialProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        [{p.status}] {p.name} — Actuel :{" "}
                        {formatKmf(p.sellingPriceKmf)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="pe-price">Prix fournisseur</Label>
                    <div className="flex gap-2">
                      <Input
                        id="pe-price"
                        type="number"
                        step="0.01"
                        min="0"
                        value={supplierPrice}
                        onChange={(e) => setSupplierPrice(e.target.value)}
                      />
                      <select
                        value={supplierCurrency}
                        onChange={(e) => {
                          const next = e.target.value as SupportedCurrency;
                          setSupplierCurrency(next);
                          if (next === "KMF") {
                            setExchangeRate("1");
                            setSelectedRateId("");
                          } else {
                            const active = activeRates.find(
                              (r) => r.baseCurrency === next
                            );
                            if (active) {
                              setExchangeRate(active.rate);
                              setSelectedRateId(active.id);
                            }
                          }
                        }}
                        className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-semibold"
                      >
                        <option value="USD">USD</option>
                        <option value="CNY">CNY</option>
                        <option value="EUR">EUR</option>
                        <option value="KMF">KMF</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="pe-rate-select">
                      Taux de change (historique ou personnalisé)
                    </Label>
                    <div className="flex gap-2">
                      <select
                        id="pe-rate-select"
                        value={selectedRateId}
                        onChange={(e) => handleSelectRateOption(e.target.value)}
                        disabled={supplierCurrency === "KMF"}
                        className="h-10 w-1/2 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700"
                      >
                        <option value="">Taux personnalisé</option>
                        {availableRatesForCurrency.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.isActive ? "★ Actif" : "Historique"} :{" "}
                            {Number(r.rate).toFixed(2)} KMF
                          </option>
                        ))}
                      </select>
                      <Input
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={supplierCurrency === "KMF" ? "1" : exchangeRate}
                        onChange={(e) => {
                          setSelectedRateId("");
                          setExchangeRate(e.target.value);
                        }}
                        disabled={supplierCurrency === "KMF"}
                        className="w-1/2"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="pe-ship">Transport / Fret (KMF)</Label>
                    <Input
                      id="pe-ship"
                      type="number"
                      step="100"
                      min="0"
                      value={shippingKmf}
                      onChange={(e) => setShippingKmf(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="pe-cust">Douane & Taxes (KMF)</Label>
                    <Input
                      id="pe-cust"
                      type="number"
                      step="100"
                      min="0"
                      value={customsKmf}
                      onChange={(e) => setCustomsKmf(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="pe-other">Autres frais (KMF)</Label>
                    <Input
                      id="pe-other"
                      type="number"
                      step="100"
                      min="0"
                      value={otherFeesKmf}
                      onChange={(e) => setOtherFeesKmf(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="pe-strategy">Stratégie de Marge</Label>
                    <select
                      id="pe-strategy"
                      value={strategy}
                      onChange={(e) =>
                        setStrategy(e.target.value as PricingStrategyType)
                      }
                      className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      <option value="PERCENTAGE">A. Pourcentage (%)</option>
                      <option value="FIXED_AMOUNT">
                        B. Montant fixe (KMF)
                      </option>
                      <option value="CATEGORY">C. Par Catégorie (%)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="pe-margin">
                      {strategy === "FIXED_AMOUNT"
                        ? "Marge fixe (KMF)"
                        : "Marge (%)"}
                    </Label>
                    <Input
                      id="pe-margin"
                      type="number"
                      step="1"
                      min="0"
                      value={marginValue}
                      onChange={(e) => setMarginValue(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="pe-round">Arrondi Commercial KMF</Label>
                    <select
                      id="pe-round"
                      value={roundingMode}
                      onChange={(e) =>
                        setRoundingMode(e.target.value as RoundingStrategy)
                      }
                      className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      <option value="NEAREST_100">Arrondi à 100 KMF</option>
                      <option value="NEAREST_500">Arrondi à 500 KMF</option>
                      <option value="NONE">Aucun arrondi</option>
                    </select>
                  </div>
                </div>

                {/* Prix Promotionnel */}
                <div className="rounded-xl border border-orange-200 bg-orange-50/50 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-sm font-semibold text-brand-navy cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isPromoActive}
                        onChange={(e) => setIsPromoActive(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                      />
                      <Tag className="h-4 w-4 text-brand-orange" />
                      Activer un prix promotionnel (KMF)
                    </label>
                    {isPromoActive && <Badge variant="accent">Promo Active</Badge>}
                  </div>

                  {isPromoActive && (
                    <div className="space-y-1.5">
                      <Label htmlFor="pe-promo">
                        Prix Promotionnel (KMF) — doit être inférieur au prix
                        standard
                      </Label>
                      <Input
                        id="pe-promo"
                        type="number"
                        step="100"
                        min="0"
                        placeholder="Ex: 11500"
                        value={promoPriceKmf}
                        onChange={(e) => setPromoPriceKmf(e.target.value)}
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pe-note">
                    Note de révision (enregistrée dans l&apos;historique)
                  </Label>
                  <Input
                    id="pe-note"
                    placeholder="Ex: Ajustement suite au nouveau tarif fret aérien Moroni"
                    value={applyNote}
                    onChange={(e) => setApplyNote(e.target.value)}
                  />
                </div>
              </div>

              {/* Colonne Résultat Comparatif */}
              <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl bg-brand-navy p-6 text-white shadow-md space-y-5">
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-orange-400 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" />
                    Comparaison Coût Total vs Prix de Vente
                  </h4>

                  <div className="space-y-2 text-xs text-slate-300 border-b border-slate-700/80 pb-3">
                    <div className="flex justify-between">
                      <span>Coût fournisseur converti :</span>
                      <span className="font-mono text-white">
                        {formatKmf(simulation.supplierCostKmf)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Transport + Douane + Autres :</span>
                      <span className="font-mono text-white">
                        {formatKmf(
                          Number(simulation.shippingCostKmf) +
                            Number(simulation.customsDutyKmf) +
                            Number(simulation.otherFeesKmf)
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm font-bold text-orange-300 pt-1">
                      <span>Coût Total (Landed Cost) :</span>
                      <span className="font-mono">
                        {formatKmf(simulation.totalLandedCostKmf)}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-800/90 border border-slate-700 p-4 space-y-2">
                    <div className="flex justify-between items-center text-xs text-slate-400">
                      <span>Prix calculé brut :</span>
                      <span className="font-mono">
                        {formatKmf(simulation.rawCalculatedPriceKmf)}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs uppercase tracking-wider text-slate-400 block">
                        Prix de vente KMF (après arrondi)
                      </span>
                      <span className="text-3xl font-extrabold text-brand-orange">
                        {formatKmf(simulation.finalSellingPriceKmf)}
                      </span>
                    </div>
                    {isPromoActive && promoPriceKmf && (
                      <div className="pt-1 border-t border-slate-700 flex justify-between text-xs text-amber-300 font-semibold">
                        <span>Prix effectif Promo :</span>
                        <span>{formatKmf(simulation.effectivePriceKmf)}</span>
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 p-4 flex items-center justify-between">
                    <span className="text-xs font-medium text-emerald-200">
                      Marge Brute Nette :
                    </span>
                    <span className="text-sm font-extrabold text-emerald-300">
                      +{formatKmf(simulation.grossMarginKmf)} (
                      {simulation.grossMarginPercent}%)
                    </span>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="accent"
                  size="lg"
                  className="w-full"
                  onClick={handleApplyToProduct}
                  disabled={isApplying || !selectedProductId}
                >
                  {isApplying ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Application en cours...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-5 w-5" />
                      Appliquer & Enregistrer Snapshot
                    </>
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* =====================================================================
          ONGLET 2 : RÈGLES DE TARIFICATION (PRODUCT > CATEGORY > GLOBAL)
      ===================================================================== */}
      {activeTab === "rules" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-4">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Plus className="h-4 w-4 text-brand-orange" />
                Nouvelle / Modifier Règle
              </CardTitle>
              <CardDescription>
                Priorité : 1. Produit → 2. Catégorie → 3. Globale
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveRule} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="rule-name">Nom de la règle</Label>
                  <Input
                    id="rule-name"
                    placeholder="Ex: Marge Cosmétiques 50%"
                    value={ruleName}
                    onChange={(e) => setRuleName(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="rule-scope">Portée (Priorité)</Label>
                  <select
                    id="rule-scope"
                    value={ruleScope}
                    onChange={(e) =>
                      setRuleScope(
                        e.target.value as "GLOBAL" | "CATEGORY" | "PRODUCT"
                      )
                    }
                    className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="PRODUCT">1. Produit spécifique</option>
                    <option value="CATEGORY">2. Catégorie</option>
                    <option value="GLOBAL">3. Globale</option>
                  </select>
                </div>

                {ruleScope === "CATEGORY" && (
                  <div className="space-y-1.5">
                    <Label htmlFor="rule-cat">Catégorie cible</Label>
                    <select
                      id="rule-cat"
                      value={ruleCategoryId}
                      onChange={(e) => setRuleCategoryId(e.target.value)}
                      className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      {initialCategories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({Number(c.defaultMarginPercent).toFixed(0)}
                          %)
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {ruleScope === "PRODUCT" && (
                  <div className="space-y-1.5">
                    <Label htmlFor="rule-prod">Produit cible</Label>
                    <select
                      id="rule-prod"
                      value={ruleProductId}
                      onChange={(e) => setRuleProductId(e.target.value)}
                      className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      {initialProducts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="rule-strat">Stratégie</Label>
                    <select
                      id="rule-strat"
                      value={ruleStrategy}
                      onChange={(e) =>
                        setRuleStrategy(e.target.value as PricingStrategyType)
                      }
                      className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm"
                    >
                      <option value="PERCENTAGE">Pourcentage (%)</option>
                      <option value="FIXED_AMOUNT">Montant fixe (KMF)</option>
                      <option value="CATEGORY">Catégorie (%)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="rule-val">
                      {ruleStrategy === "FIXED_AMOUNT"
                        ? "Marge (KMF)"
                        : "Marge (%)"}
                    </Label>
                    <Input
                      id="rule-val"
                      type="number"
                      step="0.5"
                      min="0"
                      value={ruleMargin}
                      onChange={(e) => setRuleMargin(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="rule-round">Arrondi KMF</Label>
                  <select
                    id="rule-round"
                    value={ruleRounding}
                    onChange={(e) =>
                      setRuleRounding(e.target.value as RoundingStrategy)
                    }
                    className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="NEAREST_100">100 KMF</option>
                    <option value="NEAREST_500">500 KMF</option>
                    <option value="NONE">Aucun</option>
                  </select>
                </div>

                <Button
                  type="submit"
                  variant="default"
                  className="w-full"
                  disabled={isSavingRule}
                >
                  {isSavingRule ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Layers className="h-4 w-4" />
                  )}
                  Enregistrer la règle
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-8">
            <CardHeader>
              <CardTitle>Règles Actives (Ordre de Priorité)</CardTitle>
              <CardDescription>
                En cas de conflit, la priorité 1 (Produit) l&apos;emporte sur 2
                (Catégorie), qui l&apos;emporte sur 3 (Globale).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Priorité</TableHead>
                    <TableHead>Règle & Cible</TableHead>
                    <TableHead>Stratégie</TableHead>
                    <TableHead>Marge</TableHead>
                    <TableHead>Arrondi</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {initialRules.map((rule) => (
                    <TableRow key={rule.id}>
                      <TableCell className="font-bold">
                        #{rule.priority}
                      </TableCell>
                      <TableCell>
                        <div className="font-semibold text-brand-navy">
                          {rule.name}
                        </div>
                        <div className="text-xs text-slate-500">
                          <Badge variant="outline" className="mr-1.5 text-[10px]">
                            {rule.scope}
                          </Badge>
                          {rule.categoryName ||
                            rule.productName ||
                            "Toute la boutique"}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">{rule.strategy}</TableCell>
                      <TableCell className="font-mono font-bold text-brand-orange">
                        {rule.strategy === "FIXED_AMOUNT"
                          ? `+${formatKmf(rule.marginValue)}`
                          : `+${Number(rule.marginValue).toFixed(0)} %`}
                      </TableCell>
                      <TableCell className="text-xs font-mono">
                        {rule.roundingMode}
                      </TableCell>
                      <TableCell className="text-right">
                        {rule.scope !== "GLOBAL" && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteRule(rule.id)}
                            className="text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}

      {/* =====================================================================
          ONGLET 3 : HISTORIQUE DES PRIX (PricingSnapshot)
      ===================================================================== */}
      {activeTab === "history" && (
        <Card>
          <CardHeader>
            <CardTitle>Historique des Calculs de Prix (PricingSnapshot)</CardTitle>
            <CardDescription>
              Traçabilité complète des calculs. Les commandes déjà enregistrées
              ne sont jamais modifiées rétroactivement.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {initialSnapshots.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
                Aucun snapshot financier enregistré pour le moment.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Produit</TableHead>
                    <TableHead>Fournisseur / Taux</TableHead>
                    <TableHead>Coût Total</TableHead>
                    <TableHead>Prix Final KMF</TableHead>
                    <TableHead>Marge Brute</TableHead>
                    <TableHead>Règle</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {initialSnapshots.map((snap) => (
                    <TableRow key={snap.id}>
                      <TableCell className="text-xs text-slate-500 whitespace-nowrap">
                        {formatDateTimeFr(snap.createdAt)}
                      </TableCell>
                      <TableCell className="font-medium text-brand-navy">
                        {snap.productName}
                        {snap.note && (
                          <p className="text-[11px] text-slate-400">
                            {snap.note}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="text-xs font-mono">
                        {formatCurrency(
                          snap.supplierPrice,
                          snap.supplierCurrency as SupportedCurrency
                        )}
                        <div className="text-[11px] text-slate-400">
                          Taux : {Number(snap.exchangeRate).toFixed(2)}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {formatKmf(snap.totalCostKmf)}
                      </TableCell>
                      <TableCell className="font-mono text-xs font-bold text-brand-navy">
                        {formatKmf(snap.finalSellingPriceKmf)}
                      </TableCell>
                      <TableCell className="font-mono text-xs font-semibold text-emerald-700">
                        +{formatKmf(snap.grossMarginKmf)} (
                        {snap.grossMarginPercent}%)
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px]">
                          {snap.ruleScopeUsed} • {snap.strategyUsed}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
