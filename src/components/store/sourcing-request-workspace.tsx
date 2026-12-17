"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Globe2,
  Plane,
  Ship,
  Calculator,
  CheckCircle2,
  Send,
  AlertCircle,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import { formatKmf } from "@/lib/currency";
import {
  DEFAULT_SOURCING_ESTIMATOR_SETTINGS,
  FALLBACK_EXCHANGE_RATES,
  estimateChinaToComorosShippingKmf,
  type ShippingMethodCode,
  type SourcingEstimatorSettings,
} from "@/modules/logistics/shipping-estimator";
import { STORE_WHATSAPP_DIGITS } from "@/lib/store-contact";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { SupportedCurrency } from "@/types";

export function SourcingRequestWorkspace({
  estimatorConfig,
  exchangeRates,
}: {
  estimatorConfig?: SourcingEstimatorSettings;
  exchangeRates?: Record<SupportedCurrency, string>;
} = {}) {
  const cfg = estimatorConfig || DEFAULT_SOURCING_ESTIMATOR_SETTINGS;
  const rates = exchangeRates || FALLBACK_EXCHANGE_RATES;

  const [sourceUrl, setSourceUrl] = useState("");
  const [productName, setProductName] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [variantNotes, setVariantNotes] = useState("");
  const [estimatedUnitPrice, setEstimatedUnitPrice] = useState("15");
  const [currency, setCurrency] = useState<SupportedCurrency>("USD");
  const [shippingMethod, setShippingMethod] =
    useState<ShippingMethodCode>("AIR_EXPRESS");
  const [estimatedWeightKg, setEstimatedWeightKg] = useState("1");

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [island, setIsland] = useState("Grande Comore (Ngazidja)");
  const [city, setCity] = useState("Moroni");
  const [customerNotes, setCustomerNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{
    requestNumber: string;
    estimatedTotalKmf: string;
  } | null>(null);

  const liveEstimate = useMemo(
    () =>
      estimateChinaToComorosShippingKmf({
        unitPrice: estimatedUnitPrice || "0",
        currency,
        quantity,
        weightKg: estimatedWeightKg || "1",
        shippingMethod,
        island,
        exchangeRateToKmf: rates[currency],
        config: cfg,
      }),
    [
      estimatedUnitPrice,
      currency,
      quantity,
      estimatedWeightKg,
      shippingMethod,
      island,
      rates,
      cfg,
    ]
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/sourcing-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceUrl,
          productName,
          quantity,
          variantNotes,
          estimatedUnitPrice,
          currency,
          shippingMethod,
          estimatedWeightKg,
          customerName,
          customerPhone,
          island,
          city,
          customerNotes,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Impossible d'envoyer la demande.");
      }

      setSuccess({
        requestNumber: json.data.requestNumber,
        estimatedTotalKmf: json.data.estimatedTotalKmf,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur réseau.");
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    const waHref = `https://wa.me/${STORE_WHATSAPP_DIGITS}?text=${encodeURIComponent(
      `Bonjour ABD-ECOM, je viens d'envoyer la demande d'achat sur mesure #${success.requestNumber} pour « ${productName} » (Qté: ${quantity}). Estimation : ${formatKmf(success.estimatedTotalKmf)}. Pouvez-vous me confirmer le devis final ?`
    )}`;

    return (
      <div className="container mx-auto px-4 py-16 max-w-xl">
        <Card className="border-emerald-200 bg-white shadow-xl text-center">
          <CardContent className="pt-10 pb-8 px-6 space-y-6">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <div className="space-y-1.5">
              <Badge variant="success">Demande Sur Mesure Reçue</Badge>
              <h1 className="text-2xl font-extrabold text-brand-navy">
                Demande #{success.requestNumber} enregistrée !
              </h1>
              <p className="text-xs text-slate-600">
                Estimation indicative tout compris :{" "}
                <strong className="font-mono text-brand-navy text-sm">
                  {formatKmf(success.estimatedTotalKmf)}
                </strong>
              </p>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Notre équipe d&apos;achat vérifie le fournisseur Alibaba/1688 et vous
              confirme le devis définitif en Franc Comorien (KMF) sous 24h.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button asChild variant="accent" className="flex-1">
                <a href={waHref} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="h-4 w-4" />
                  Accélérer sur WhatsApp
                </a>
              </Button>
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setSuccess(null);
                  setSourceUrl("");
                  setProductName("");
                }}
              >
                Nouvelle demande
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-10 pb-16">
      {/* Bannière cosmique Buying-Agent */}
      <section className="relative overflow-hidden bg-brand-cosmic text-white py-12 border-b border-[#FF7A00]/25">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-10 h-72 w-72 rounded-full bg-[#FF7A00]/20 blur-3xl"
        />
        <div className="container relative z-10 mx-auto px-4 max-w-5xl space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#FF7A00]/15 border border-[#FF7A00]/35 px-3 py-1 text-xs font-semibold text-[#FFD166]">
            <Sparkles className="h-3.5 w-3.5 text-[#FF9E1B]" />
            Agent d&apos;Achat Chine → Union des Comores
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Commandez n&apos;importe quel produit{" "}
            <span className="text-brand-gradient">Alibaba / 1688</span> en KMF
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
            Vous avez repéré un article sur Alibaba, 1688 ou AliExpress qui n&apos;est
            pas encore dans notre catalogue ? Collez son lien ci-dessous : estimez
            instantanément le fret aérien/maritime et la douane en{" "}
            <strong>Franc Comorien</strong>, puis confiez-nous l&apos;achat et
            l&apos;acheminement.
          </p>
        </div>
      </section>

      <div className="container mx-auto px-4 max-w-5xl">
        <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-12">
          {/* Colonne Formulaire (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            <Card>
              <CardHeader className="border-b border-slate-100 pb-3">
                <CardTitle className="text-lg text-brand-navy flex items-center gap-2">
                  <Globe2 className="h-5 w-5 text-brand-orange" />
                  1. Produit souhaité (Alibaba / 1688 / AliExpress)
                </CardTitle>
                <CardDescription>
                  Collez le lien HTTPS du produit et précisez vos options.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-5">
                {error && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="req-url">Lien du produit (HTTPS) *</Label>
                  <Input
                    id="req-url"
                    type="url"
                    placeholder="https://www.alibaba.com/product-detail/..."
                    value={sourceUrl}
                    onChange={(e) => setSourceUrl(e.target.value)}
                    required
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2 space-y-1.5">
                    <Label htmlFor="req-name">Nom de l&apos;article *</Label>
                    <Input
                      id="req-name"
                      placeholder="Ex: Panneau solaire 300W pliable"
                      value={productName}
                      onChange={(e) => setProductName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="req-qty">Quantité *</Label>
                    <Input
                      id="req-qty"
                      type="number"
                      min={1}
                      value={quantity}
                      onChange={(e) =>
                        setQuantity(Math.max(1, Number(e.target.value) || 1))
                      }
                      required
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="req-price">Prix affiché (unitaire)</Label>
                    <Input
                      id="req-price"
                      type="number"
                      step="0.01"
                      min="0"
                      value={estimatedUnitPrice}
                      onChange={(e) => setEstimatedUnitPrice(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="req-curr">Devise</Label>
                    <select
                      id="req-curr"
                      value={currency}
                      onChange={(e) =>
                        setCurrency(e.target.value as SupportedCurrency)
                      }
                      className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold"
                    >
                      <option value="USD">USD ($)</option>
                      <option value="CNY">CNY (¥)</option>
                      <option value="EUR">EUR (€)</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="req-weight">Poids estimé (kg)</Label>
                    <Input
                      id="req-weight"
                      type="number"
                      step="0.5"
                      min="0.1"
                      value={estimatedWeightKg}
                      onChange={(e) => setEstimatedWeightKg(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="req-var">Couleur / Taille / Modèle souhaité</Label>
                  <Input
                    id="req-var"
                    placeholder="Ex: Noir, taille L, prise européenne 220V"
                    value={variantNotes}
                    onChange={(e) => setVariantNotes(e.target.value)}
                  />
                </div>

                {/* Mode de fret Chine -> Comores */}
                <div className="space-y-2 pt-1">
                  <Label>Mode d&apos;acheminement Chine → Comores</Label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setShippingMethod("AIR_EXPRESS")}
                      className={`rounded-xl border p-3.5 text-left transition-all ${
                        shippingMethod === "AIR_EXPRESS"
                          ? "border-[#FF7A00] bg-orange-50/70 ring-2 ring-[#FF7A00]/20"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center gap-2 font-bold text-xs text-brand-navy">
                        <Plane className="h-4 w-4 text-brand-orange" />
                        Fret Aérien Express
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {cfg.airEstimatedDays} • {formatKmf(cfg.airRatePerKgKmf)} / kg
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShippingMethod("SEA_CARGO")}
                      className={`rounded-xl border p-3.5 text-left transition-all ${
                        shippingMethod === "SEA_CARGO"
                          ? "border-[#FF7A00] bg-orange-50/70 ring-2 ring-[#FF7A00]/20"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center gap-2 font-bold text-xs text-brand-navy">
                        <Ship className="h-4 w-4 text-sky-600" />
                        Fret Maritime Économique
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {cfg.seaEstimatedDays} • {formatKmf(cfg.seaRatePerKgKmf)} / kg
                      </p>
                    </button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="border-b border-slate-100 pb-3">
                <CardTitle className="text-lg text-brand-navy">
                  2. Vos coordonnées aux Comores
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 pt-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="req-cname">Nom complet *</Label>
                    <Input
                      id="req-cname"
                      placeholder="Ex: Said Ali"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="req-cphone">Téléphone / WhatsApp *</Label>
                    <Input
                      id="req-cphone"
                      placeholder="+269 3XX XX XX"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="req-island">Île de réception</Label>
                    <select
                      id="req-island"
                      value={island}
                      onChange={(e) => setIsland(e.target.value)}
                      className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                    >
                      <option value="Grande Comore (Ngazidja)">
                        Grande Comore (Ngazidja)
                      </option>
                      <option value="Anjouan (Ndzuwani)">
                        Anjouan (Ndzuwani)
                      </option>
                      <option value="Mohéli (Mwali)">Mohéli (Mwali)</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="req-city">Ville *</Label>
                    <Input
                      id="req-city"
                      placeholder="Moroni, Mutsamudu, Fomboni..."
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="req-notes">Remarques (optionnel)</Label>
                  <Input
                    id="req-notes"
                    placeholder="Ex: Souhaite vérification photo avant expédition"
                    value={customerNotes}
                    onChange={(e) => setCustomerNotes(e.target.value)}
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Colonne Estimateur en direct (5 cols) */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 space-y-4">
              <Card className="overflow-hidden border-brand-navy/20 shadow-lg">
                <CardHeader className="bg-brand-cosmic text-white pb-4">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Calculator className="h-5 w-5 text-[#FFB703]" />
                    Estimateur Chine → Comores (KMF)
                  </CardTitle>
                  <CardDescription className="text-slate-300 text-xs">
                    Délai estimé : {liveEstimate.estimatedDays}
                  </CardDescription>
                </CardHeader>

                <CardContent className="p-5 space-y-3 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Valeur marchandise ({quantity} u.)</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {formatKmf(liveEstimate.goodsCostKmf)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Fret international ({estimatedWeightKg || 1} kg)</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {formatKmf(liveEstimate.internationalFreightKmf)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Acheminement île ({island.split(" ")[0]})</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {Number(liveEstimate.interIslandFeeKmf) > 0
                        ? formatKmf(liveEstimate.interIslandFeeKmf)
                        : "Inclus"}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Douane &amp; taxes estimées ({liveEstimate.customsPercent} %)</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {formatKmf(liveEstimate.estimatedCustomsKmf)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Service Agent d&apos;Achat ({liveEstimate.serviceFeePercent} %)</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {formatKmf(liveEstimate.serviceFeeKmf)}
                    </span>
                  </div>
                  {Number(liveEstimate.otherFixedFeeKmf) > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>{liveEstimate.otherFeeLabel}</span>
                      <span className="font-mono font-semibold text-slate-900">
                        {formatKmf(liveEstimate.otherFixedFeeKmf)}
                      </span>
                    </div>
                  )}

                  <div className="border-t border-slate-200 pt-3 flex items-baseline justify-between">
                    <div>
                      <span className="font-extrabold text-sm text-brand-navy block">
                        Total estimé TTC
                      </span>
                      <span className="text-[10px] text-slate-400">
                        Devis définitif confirmé sur WhatsApp
                      </span>
                    </div>
                    <span className="font-mono text-2xl font-black text-brand-orange">
                      {formatKmf(liveEstimate.estimatedTotalKmf)}
                    </span>
                  </div>

                  <Button
                    type="submit"
                    variant="accent"
                    size="lg"
                    disabled={submitting}
                    className="w-full mt-3 font-bold"
                  >
                    <Send className="h-4 w-4" />
                    {submitting
                      ? "Envoi de la demande..."
                      : "Envoyer ma demande de devis"}
                  </Button>
                </CardContent>
              </Card>

              <p className="text-[11px] text-slate-500 text-center">
                Déjà disponible en stock local ?{" "}
                <Link
                  href="/products"
                  className="font-semibold text-brand-orange hover:underline"
                >
                  Consulter le catalogue immédiat →
                </Link>
              </p>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
