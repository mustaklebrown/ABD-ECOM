"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Truck,
  ShieldCheck,
  Coins,
  CheckCircle2,
  ArrowRight,
  Package,
  MapPin,
  AlertCircle,
  PhoneCall,
  MessageCircle,
  Lock,
} from "lucide-react";
import { useCart } from "@/lib/cart";
import { formatKmf } from "@/lib/currency";
import {
  STORE_PHONE_DISPLAY,
  STORE_PHONE_TEL_HREF,
  buildWhatsAppOrderConfirmationUrl,
} from "@/lib/store-contact";
import { VAS_CATALOG } from "@/modules/logistics/shipping-estimator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SmartImage } from "@/components/shared/smart-image";
import { SHOWCASE_PRODUCTS } from "@/lib/store-showcase";

export function CheckoutView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const directSlug = searchParams.get("slug");
  const directProduct = directSlug ? SHOWCASE_PRODUCTS.find((p) => p.slug === directSlug) : null;

  const { items: cartItems, mounted, clearCart, totalAmountKmf } = useCart();

  // Si l'utilisateur clique sur "Commander" directement depuis une fiche produit
  const items = directProduct
    ? [
        {
          id: directProduct.id,
          name: directProduct.name,
          slug: directProduct.slug,
          priceKmf:
            directProduct.isPromoActive && directProduct.promoPriceKmf
              ? directProduct.promoPriceKmf
              : directProduct.sellingPriceKmf,
          imageUrl: directProduct.primaryImageUrl,
          quantity: 1,
          categoryName: directProduct.categoryName,
        },
      ]
    : cartItems;

  const total = directProduct
    ? Number(
        directProduct.isPromoActive && directProduct.promoPriceKmf
          ? directProduct.promoPriceKmf
          : directProduct.sellingPriceKmf
      )
    : totalAmountKmf;

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [island, setIsland] = useState("Grande Comore (Ngazidja)");
  const [city, setCity] = useState("Moroni");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH_ON_DELIVERY");
  const [selectedVasIds, setSelectedVasIds] = useState<string[]>([]);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountKmf: string;
  } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [hasInitiatedContact, setHasInitiatedContact] = useState(false);
  const [contactConfirmed, setContactConfirmed] = useState(false);

  const vasTotalKmf = VAS_CATALOG.filter((v) =>
    selectedVasIds.includes(v.id)
  ).reduce((sum, v) => sum + v.feeKmf, 0);
  const discountKmf = appliedCoupon ? Number(appliedCoupon.discountKmf) || 0 : 0;
  const finalTotalKmf = Math.max(0, total + vasTotalKmf - discountKmf);

  function toggleVas(id: string) {
    setSelectedVasIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleApplyCoupon() {
    if (!couponInput.trim()) return;
    setCheckingCoupon(true);
    setCouponError(null);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: couponInput.trim(),
          subtotalKmf: total,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAppliedCoupon(null);
        setCouponError(json.error || "Code promo invalide.");
        return;
      }
      setAppliedCoupon({
        code: json.data.code,
        discountKmf: json.data.discountKmf,
      });
    } catch {
      setCouponError("Impossible de vérifier le code promo.");
    } finally {
      setCheckingCoupon(false);
    }
  }

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderSuccess, setOrderSuccess] = useState<{
    orderNumber: string;
    totalAmountKmf: string;
  } | null>(null);

  if (!mounted) {
    return (
      <div className="container mx-auto px-4 py-16 flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-orange border-t-transparent" />
      </div>
    );
  }

  if (orderSuccess) {
    return (
      <div className="container mx-auto px-4 py-16">
        <Card className="max-w-xl mx-auto border-emerald-200 bg-white shadow-xl text-center">
          <CardContent className="pt-10 pb-8 px-6 space-y-6">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-10 w-10" />
            </div>

            <div className="space-y-2">
              <Badge variant="success" className="px-3 py-1 text-xs">
                Commande Validée avec Succès
              </Badge>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-navy">
                Marahaba pour votre commande !
              </h1>
              <p className="text-sm text-slate-600">
                Numéro de commande :{" "}
                <strong className="font-mono text-brand-navy text-base">
                  #{orderSuccess.orderNumber}
                </strong>
              </p>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 text-left text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Montant net à payer :</span>
                <span className="font-bold text-brand-navy text-sm font-mono">
                  {formatKmf(orderSuccess.totalAmountKmf)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Mode de paiement :</span>
                <span className="font-semibold text-slate-800">
                  {paymentMethod === "CASH_ON_DELIVERY"
                    ? "Paiement en espèces à la livraison"
                    : paymentMethod}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Destination :</span>
                <span className="font-semibold text-slate-800">
                  {city} ({island})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Contact client :</span>
                <span className="font-semibold text-slate-800">{customerPhone}</span>
              </div>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Notre équipe logistique à Moroni vous contactera par téléphone pour confirmer l&apos;heure exacte de passage de votre livreur.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button asChild variant="accent" className="flex-1">
                <Link href={`/orders?q=${encodeURIComponent(orderSuccess.orderNumber)}`}>
                  Suivre ma commande
                </Link>
              </Button>
              <Button asChild variant="outline" className="flex-1">
                <Link href="/products">Continuer mes achats</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16">
        <Card className="max-w-md mx-auto text-center border-dashed">
          <CardContent className="py-12 space-y-4">
            <Package className="mx-auto h-12 w-12 text-slate-300" />
            <h2 className="text-xl font-bold text-brand-navy">
              Votre panier est vide
            </h2>
            <p className="text-xs text-slate-500">
              Veuillez ajouter des articles avant de valider votre commande.
            </p>
            <Button asChild variant="accent">
              <Link href="/products">Parcourir le catalogue</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!customerName.trim() || !customerPhone.trim() || !city.trim() || !deliveryAddress.trim()) {
      setError("Veuillez renseigner tous les champs obligatoires (Nom, Téléphone, Ville, Adresse).");
      return;
    }

    if (!hasInitiatedContact || !contactConfirmed) {
      setError(
        "Étape obligatoire : veuillez d'abord contacter l'équipe ABD-ECOM par WhatsApp ou par téléphone puis cocher la confirmation avant de valider votre commande."
      );
      return;
    }

    setLoading(true);

    try {
      const payload = {
        customerName,
        customerPhone,
        customerEmail: customerEmail.trim() || undefined,
        island,
        city,
        deliveryAddress,
        deliveryNotes: deliveryNotes.trim() || undefined,
        paymentMethod,
        couponCode: appliedCoupon?.code || undefined,
        vasIds: selectedVasIds,
        contactConfirmed: true,
        items: items.map((item) => ({
          productId: item.id,
          productName: item.name,
          quantity: item.quantity,
          unitPriceKmf: item.priceKmf,
        })),
      };

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || "Impossible d'enregistrer la commande.");
      }

      clearCart();
      setOrderSuccess({
        orderNumber: json.data.orderNumber,
        totalAmountKmf: json.data.totalAmountKmf,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-brand-navy">
          Finaliser votre commande
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Livraison garantie dans l&apos;Union des Comores avec paiement en <strong>Franc Comorien (KMF)</strong>.
        </p>
      </div>

      <form onSubmit={handleSubmitOrder} className="grid gap-8 lg:grid-cols-12">
        {/* Colonne Formulaire : Coordonnées & Livraison */}
        <div className="lg:col-span-7 space-y-6">
          <Card className="bg-white">
            <CardHeader className="border-b border-slate-100 pb-3">
              <CardTitle className="text-lg text-brand-navy flex items-center gap-2">
                <MapPin className="h-5 w-5 text-brand-orange" />
                Coordonnées de livraison aux Comores
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-5">
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="customerName" className="text-xs font-semibold">
                    Nom complet <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="customerName"
                    placeholder="Ex: Ahmed Mohamed"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="customerPhone" className="text-xs font-semibold">
                    Numéro de téléphone comorien <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="customerPhone"
                    placeholder="Ex: +269 321 45 67 ou 3214567"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="island" className="text-xs font-semibold">
                    Île de livraison <span className="text-rose-500">*</span>
                  </Label>
                  <select
                    id="island"
                    className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-orange"
                    value={island}
                    onChange={(e) => setIsland(e.target.value)}
                  >
                    <option value="Grande Comore (Ngazidja)">Grande Comore (Ngazidja)</option>
                    <option value="Anjouan (Ndzuwani)">Anjouan (Ndzuwani)</option>
                    <option value="Mohéli (Mwali)">Mohéli (Mwali)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="city" className="text-xs font-semibold">
                    Ville ou Localité <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="city"
                    placeholder="Ex: Moroni, Mutsamudu, Fomboni, Mitsamiouli..."
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="deliveryAddress" className="text-xs font-semibold">
                  Adresse de livraison précise / Repère connu <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="deliveryAddress"
                  placeholder="Ex: Quartier Coulée, à côté de la pharmacie du Port"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  required
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="customerEmail" className="text-xs font-semibold">
                    Adresse Email (optionnelle)
                  </Label>
                  <Input
                    id="customerEmail"
                    type="email"
                    placeholder="Ex: client@gmail.com"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="deliveryNotes" className="text-xs font-semibold">
                    Instructions particulières pour le livreur
                  </Label>
                  <Input
                    id="deliveryNotes"
                    placeholder="Ex: Appeler à l'avance avant midi"
                    value={deliveryNotes}
                    onChange={(e) => setDeliveryNotes(e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Mode de paiement */}
          <Card className="bg-white">
            <CardHeader className="border-b border-slate-100 pb-3">
              <CardTitle className="text-lg text-brand-navy flex items-center gap-2">
                <Coins className="h-5 w-5 text-emerald-600" />
                Mode de règlement (Union des Comores)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-5">
              <label className="flex items-start gap-3 rounded-xl border border-brand-orange bg-orange-50/50 p-4 cursor-pointer">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="CASH_ON_DELIVERY"
                  checked={paymentMethod === "CASH_ON_DELIVERY"}
                  onChange={() => setPaymentMethod("CASH_ON_DELIVERY")}
                  className="mt-1"
                />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-brand-navy">
                      Paiement en espèces à la livraison (Cash on Delivery)
                    </span>
                    <Badge variant="accent" className="text-[10px]">
                      Recommandé
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-500">
                    Vous inspectez votre colis et réglez le montant exact en Francs Comoriens (KMF) au coursier.
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-4 cursor-pointer hover:bg-slate-50 transition-colors">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="MVOLA"
                  checked={paymentMethod === "MVOLA"}
                  onChange={() => setPaymentMethod("MVOLA")}
                  className="mt-1"
                />
                <div className="space-y-1">
                  <span className="font-bold text-sm text-brand-navy">
                    Mobile Money (Mvola / Huri Money / Holo)
                  </span>
                  <p className="text-xs text-slate-500">
                    Paiement direct par transfert d&apos;argent mobile comorien à la réception.
                  </p>
                </div>
              </label>
            </CardContent>
          </Card>
        </div>

        {/* Colonne Récapitulatif Articles & Validation */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="bg-white shadow-md">
            <CardHeader className="border-b border-slate-100 pb-3">
              <CardTitle className="text-lg text-brand-navy">
                Détail de votre commande ({items.length} article(s))
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-4">
              {items.map((item) => (
                <div key={item.id} className="flex items-center gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                  <div className="relative h-14 w-14 shrink-0 rounded-lg border border-slate-100 bg-white p-1">
                    <SmartImage
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-brand-navy line-clamp-1">{item.name}</p>
                    <p className="text-[11px] text-slate-500">
                      Qté: {item.quantity} × {formatKmf(item.priceKmf)}
                    </p>
                  </div>
                  <span className="text-xs font-extrabold text-brand-navy font-mono">
                    {formatKmf((Number(item.priceKmf) || 0) * item.quantity)}
                  </span>
                </div>
              ))}

              {/* Services à Valeur Ajoutée (VAS — Inspection QC, Emballage renforcé, Inter-îles) */}
              <div className="border-t border-slate-200 pt-3 space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-brand-navy block">
                  Services optionnels ABD-ECOM (VAS)
                </span>
                <div className="space-y-1.5">
                  {VAS_CATALOG.map((vas) => {
                    const checked = selectedVasIds.includes(vas.id);
                    return (
                      <label
                        key={vas.id}
                        className={`flex items-start justify-between gap-2 rounded-xl border p-2.5 text-xs cursor-pointer transition-colors ${
                          checked
                            ? "border-[#FF7A00] bg-orange-50/60"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleVas(vas.id)}
                            className="mt-0.5 h-3.5 w-3.5 accent-brand-orange"
                          />
                          <div>
                            <span className="font-semibold text-brand-navy block">
                              {vas.label}
                            </span>
                            <span className="text-[10px] text-slate-500">
                              {vas.description}
                            </span>
                          </div>
                        </div>
                        <span className="font-mono font-bold text-brand-orange shrink-0">
                          +{formatKmf(vas.feeKmf)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Code Promo */}
              <div className="border-t border-slate-200 pt-3 space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-brand-navy block">
                  Code promo
                </span>
                <div className="flex gap-2">
                  <Input
                    placeholder="Ex: BIENVENUE10"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    className="h-9 text-xs font-mono uppercase"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={checkingCoupon || !couponInput.trim()}
                    onClick={handleApplyCoupon}
                  >
                    {checkingCoupon ? "..." : "Appliquer"}
                  </Button>
                </div>
                {couponError && (
                  <p className="text-[11px] text-rose-600">{couponError}</p>
                )}
                {appliedCoupon && (
                  <div className="flex items-center justify-between rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-[11px] text-emerald-800">
                    <span>
                      Code <strong>{appliedCoupon.code}</strong> appliqué (−
                      {formatKmf(appliedCoupon.discountKmf)})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponInput("");
                      }}
                      className="underline text-slate-500 hover:text-rose-600"
                    >
                      Retirer
                    </button>
                  </div>
                )}
              </div>

              <div className="border-t border-slate-200 pt-3 space-y-2 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Sous-total articles</span>
                  <span className="font-semibold font-mono">{formatKmf(total)}</span>
                </div>
                {vasTotalKmf > 0 && (
                  <div className="flex justify-between text-brand-navy">
                    <span>Services VAS sélectionnés</span>
                    <span className="font-semibold font-mono">
                      +{formatKmf(vasTotalKmf)}
                    </span>
                  </div>
                )}
                {discountKmf > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Remise code promo ({appliedCoupon?.code})</span>
                    <span className="font-mono">−{formatKmf(discountKmf)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Fret et Douane Comores</span>
                  <span className="font-semibold text-emerald-700">100% Inclus</span>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-3 flex justify-between items-baseline">
                <div>
                  <span className="font-extrabold text-base text-brand-navy block">
                    Total net à régler
                  </span>
                  <span className="text-[11px] text-slate-400">En Francs Comoriens (KMF)</span>
                </div>
                <span className="text-2xl font-black text-brand-navy font-mono">
                  {formatKmf(finalTotalKmf)}
                </span>
              </div>

              {/* Étape obligatoire : prise de contact avant confirmation */}
              <div className="rounded-2xl border-2 border-[#FF7A00]/45 bg-orange-50/70 p-4 space-y-3">
                <div className="flex items-start gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-cosmic text-[#FFB703]">
                    <PhoneCall className="h-4 w-4" />
                  </div>
                  <div className="space-y-0.5">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-brand-navy">
                      Étape obligatoire avant confirmation
                    </h3>
                    <p className="text-[11px] text-slate-700 leading-relaxed">
                      Avant de valider votre commande, vous devez{" "}
                      <strong>impérativement nous contacter</strong> (WhatsApp ou appel) au{" "}
                      <strong className="font-mono text-brand-navy">
                        {STORE_PHONE_DISPLAY}
                      </strong>{" "}
                      pour confirmer la disponibilité et la livraison.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <a
                    href={buildWhatsAppOrderConfirmationUrl({
                      customerName: customerName.trim() || undefined,
                      customerPhone: customerPhone.trim() || undefined,
                      island,
                      city: city.trim() || undefined,
                      deliveryAddress: deliveryAddress.trim() || undefined,
                      totalFormattedKmf: formatKmf(finalTotalKmf),
                      items: items.map((i) => ({
                        name: i.name,
                        quantity: i.quantity,
                      })),
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setHasInitiatedContact(true)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition-colors"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Confirmer sur WhatsApp
                  </a>

                  <a
                    href={STORE_PHONE_TEL_HREF}
                    onClick={() => setHasInitiatedContact(true)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-cosmic px-3 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-brand-navyLight transition-colors"
                  >
                    <PhoneCall className="h-4 w-4 text-[#FFB703]" />
                    Appeler {STORE_PHONE_DISPLAY}
                  </a>
                </div>

                <label
                  className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs transition-colors ${
                    hasInitiatedContact
                      ? "border-emerald-300 bg-white cursor-pointer text-brand-navy"
                      : "border-slate-200 bg-slate-100/80 cursor-not-allowed text-slate-400"
                  }`}
                >
                  <input
                    type="checkbox"
                    disabled={!hasInitiatedContact}
                    checked={contactConfirmed}
                    onChange={(e) => setContactConfirmed(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-brand-orange"
                  />
                  <span className="leading-snug font-medium">
                    Je confirme avoir contacté l&apos;équipe{" "}
                    <strong>ABD-ECOM</strong> pour valider ma commande avant de
                    l&apos;enregistrer.
                  </span>
                </label>

                {!hasInitiatedContact && (
                  <p className="text-[11px] text-amber-800 flex items-center gap-1.5 font-medium">
                    <Lock className="h-3.5 w-3.5 shrink-0" />
                    Cliquez sur WhatsApp ou Appeler ci-dessus pour débloquer la confirmation.
                  </p>
                )}
              </div>
            </CardContent>

            <CardFooter className="pt-2">
              <Button
                type="submit"
                variant="accent"
                size="lg"
                disabled={loading || !hasInitiatedContact || !contactConfirmed}
                className="w-full shadow-lg shadow-orange-500/25 font-bold text-base"
              >
                {loading
                  ? "Enregistrement en cours..."
                  : !hasInitiatedContact || !contactConfirmed
                  ? "Contactez ABD-ECOM pour débloquer"
                  : "Confirmer ma commande"}
                {hasInitiatedContact && contactConfirmed ? (
                  <ArrowRight className="h-4 w-4 ml-2" />
                ) : (
                  <Lock className="h-4 w-4 ml-2" />
                )}
              </Button>
            </CardFooter>
          </Card>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-brand-navy">
              <Truck className="h-4 w-4 text-brand-orange" />
              Engagement ABD-ECOM Comores
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Expédition sécurisée sous 24h à 48h sur Grande Comore, et acheminement inter-îles direct vers Anjouan et Mohéli.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}