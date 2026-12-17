"use client";

import React, { useState } from "react";
import { Calculator, ArrowRight, Sparkles } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { calculateProductPricingKmf } from "@/modules/pricing/pricing-engine";
import { formatKmf } from "@/lib/currency";
import type { PricingStrategyType, RoundingStrategy, SupportedCurrency } from "@/types";

const DEFAULT_RATES: Record<SupportedCurrency, string> = {
  USD: "455",
  EUR: "491.96775",
  CNY: "63.5",
  KMF: "1",
};

export function QuickPricingSimulator() {
  const [supplierPrice, setSupplierPrice] = useState("12.50");
  const [currency, setCurrency] = useState<SupportedCurrency>("USD");
  const [exchangeRate, setExchangeRate] = useState("455");
  const [shippingKmf, setShippingKmf] = useState("2500");
  const [customsKmf, setCustomsKmf] = useState("1200");
  const [otherFeesKmf, setOtherFeesKmf] = useState("500");
  const [strategy, setStrategy] = useState<PricingStrategyType>("PERCENTAGE");
  const [marginValue, setMarginValue] = useState("35");
  const [roundingMode, setRoundingMode] = useState<RoundingStrategy>("NEAREST_100");

  const result = calculateProductPricingKmf({
    supplierPrice,
    supplierCurrency: currency,
    exchangeRateToKmf: exchangeRate,
    shippingCostKmf: shippingKmf,
    customsDutyKmf: customsKmf,
    otherFeesKmf,
    strategy,
    marginValue,
    roundingMode,
  });

  function handleCurrencyChange(nextCurrency: SupportedCurrency) {
    setCurrency(nextCurrency);
    setExchangeRate(DEFAULT_RATES[nextCurrency]);
  }

  return (
    <Card className="border-slate-200/90 shadow-xs">
      <CardHeader className="border-b border-slate-100 bg-slate-50/60">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-navy text-white">
              <Calculator className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-base">
                Simulateur Rapide de Tarification (Decimal.js • KMF)
              </CardTitle>
              <CardDescription>
                Testez en direct le calcul du coût de revient complet et du prix de vente aux Comores
              </CardDescription>
            </div>
          </div>
          <Badge variant="accent" className="gap-1">
            <Sparkles className="h-3 w-3" />
            Précision Decimal.js
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="pt-6">
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Paramètres d'entrée */}
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            <div className="space-y-1.5">
              <Label htmlFor="sim-price">Prix fournisseur Alibaba</Label>
              <div className="flex gap-2">
                <Input
                  id="sim-price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={supplierPrice}
                  onChange={(e) => setSupplierPrice(e.target.value)}
                />
                <select
                  aria-label="Devise fournisseur"
                  value={currency}
                  onChange={(e) =>
                    handleCurrencyChange(e.target.value as SupportedCurrency)
                  }
                  className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-navy"
                >
                  <option value="USD">USD ($)</option>
                  <option value="CNY">CNY (¥)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="KMF">KMF</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sim-rate">
                Taux de conversion (1 {currency} en KMF)
              </Label>
              <Input
                id="sim-rate"
                type="number"
                step="0.01"
                min="0"
                value={exchangeRate}
                onChange={(e) => setExchangeRate(e.target.value)}
                disabled={currency === "KMF"}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sim-shipping">Transport / Fret (KMF)</Label>
              <Input
                id="sim-shipping"
                type="number"
                step="100"
                min="0"
                value={shippingKmf}
                onChange={(e) => setShippingKmf(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sim-customs">Douane & Taxes Comores (KMF)</Label>
              <Input
                id="sim-customs"
                type="number"
                step="100"
                min="0"
                value={customsKmf}
                onChange={(e) => setCustomsKmf(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sim-strategy">Stratégie de Marge</Label>
              <select
                id="sim-strategy"
                value={strategy}
                onChange={(e) =>
                  setStrategy(e.target.value as PricingStrategyType)
                }
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-navy"
              >
                <option value="PERCENTAGE">A. Pourcentage (%)</option>
                <option value="FIXED_AMOUNT">B. Montant fixe (KMF)</option>
                <option value="CATEGORY">C. Par Catégorie (%)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label htmlFor="sim-margin">
                  {strategy === "FIXED_AMOUNT" ? "Marge (KMF)" : "Marge (%)"}
                </Label>
                <Input
                  id="sim-margin"
                  type="number"
                  step="1"
                  min="0"
                  value={marginValue}
                  onChange={(e) => setMarginValue(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sim-round">Arrondi KMF</Label>
                <select
                  id="sim-round"
                  value={roundingMode}
                  onChange={(e) =>
                    setRoundingMode(e.target.value as RoundingStrategy)
                  }
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-navy"
                >
                  <option value="NEAREST_100">100 KMF</option>
                  <option value="NEAREST_500">500 KMF</option>
                  <option value="NONE">Aucun</option>
                </select>
              </div>
            </div>
          </div>

          {/* Résultat financier en temps réel */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl bg-brand-navy p-5 text-white shadow-md">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>Coût fournisseur converti :</span>
                <span className="font-mono font-medium text-white">
                  {formatKmf(result.supplierCostKmf)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>Logistique + Douane + Frais :</span>
                <span className="font-mono font-medium text-white">
                  {formatKmf(
                    Number(result.shippingCostKmf) +
                      Number(result.customsDutyKmf) +
                      Number(result.otherFeesKmf)
                  )}
                </span>
              </div>
              <div className="border-t border-slate-700/80 pt-2 flex items-center justify-between text-sm">
                <span className="font-medium text-slate-200">
                  Coût de revient total (Landed Cost) :
                </span>
                <span className="font-semibold text-orange-300">
                  {formatKmf(result.totalLandedCostKmf)}
                </span>
              </div>
            </div>

            <div className="my-4 rounded-xl bg-slate-800/90 p-4 border border-slate-700">
              <span className="text-xs uppercase tracking-wider text-slate-400">
                Prix de vente recommandé (ABD-ECOM Store)
              </span>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-2xl sm:text-3xl font-extrabold text-brand-orange">
                  {formatKmf(result.finalSellingPriceKmf)}
                </span>
                <span className="text-xs text-slate-400">
                  Brut : {formatKmf(result.rawCalculatedPriceKmf)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg bg-emerald-500/15 px-3.5 py-2.5 text-xs border border-emerald-500/30">
              <span className="font-medium text-emerald-200 flex items-center gap-1.5">
                <ArrowRight className="h-3.5 w-3.5" />
                Marge brute nette :
              </span>
              <span className="font-bold text-emerald-300">
                +{formatKmf(result.grossMarginKmf)} ({result.grossMarginPercent}%)
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
