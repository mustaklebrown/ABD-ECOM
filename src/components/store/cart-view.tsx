"use client";

import React from "react";
import Link from "next/link";
import { ShoppingBag, Trash2, Plus, Minus, ArrowRight, ShieldCheck, Truck, Coins } from "lucide-react";
import { useCart } from "@/lib/cart";
import { formatKmf } from "@/lib/currency";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SmartImage } from "@/components/shared/smart-image";

export function CartView() {
  const { items, mounted, updateQuantity, removeItem, clearCart, totalAmountKmf, totalItemsCount } = useCart();

  if (!mounted) {
    return (
      <div className="container mx-auto px-4 py-16 flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-orange border-t-transparent" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16">
        <Card className="max-w-2xl mx-auto border-dashed bg-white">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center space-y-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-100 text-brand-orange">
              <ShoppingBag className="h-8 w-8" />
            </div>
            <h1 className="text-2xl font-extrabold text-brand-navy">
              Votre panier est actuellement vide
            </h1>
            <p className="text-sm text-slate-500 max-w-md leading-relaxed">
              Explorez notre catalogue pour découvrir des produits importés avec fret et taxes douanières inclus en Franc Comorien (KMF).
            </p>
            <Button asChild variant="accent" size="lg" className="shadow-lg shadow-orange-500/25">
              <Link href="/products">
                Parcourir le catalogue
                <ArrowRight className="h-4 w-4 ml-2" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-brand-navy">
          Votre Panier ABD-ECOM
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          {totalItemsCount} article(s) • Tarifs en <strong>Franc Comorien (KMF)</strong>, frais de douane inclus.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Liste des articles */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Articles sélectionnés
            </span>
            <Button variant="ghost" size="sm" onClick={clearCart} className="text-xs text-rose-600 hover:text-rose-700">
              Vider le panier
            </Button>
          </div>

          <div className="space-y-3">
            {items.map((item) => (
              <Card key={item.id} className="overflow-hidden bg-white">
                <CardContent className="p-4 flex flex-col sm:flex-row items-center gap-4">
                  {/* Miniature produit */}
                  <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-white p-2">
                    <SmartImage
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-contain"
                    />
                  </div>

                  {/* Infos article */}
                  <div className="flex-1 min-w-0 space-y-1 text-center sm:text-left">
                    <Link
                      href={`/products/${item.slug}`}
                      className="font-bold text-brand-navy hover:text-brand-orange transition-colors text-base line-clamp-1"
                    >
                      {item.name}
                    </Link>
                    {item.categoryName && (
                      <span className="text-xs text-slate-400 block">
                        Rayon : {item.categoryName}
                      </span>
                    )}
                    <span className="font-extrabold text-brand-orange text-sm block">
                      {formatKmf(item.priceKmf)}
                    </span>
                  </div>

                  {/* Boutons Quantité */}
                  <div className="flex items-center gap-2 border border-slate-200 rounded-lg p-1 bg-slate-50">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-slate-600"
                      onClick={() => updateQuantity(item.id, -1)}
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="w-8 text-center font-bold text-sm text-brand-navy">
                      {item.quantity}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-slate-600"
                      onClick={() => updateQuantity(item.id, 1)}
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>

                  {/* Sous-total article */}
                  <div className="text-right min-w-[100px]">
                    <span className="font-extrabold text-brand-navy text-base block font-mono">
                      {formatKmf((Number(item.priceKmf) || 0) * item.quantity)}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeItem(item.id)}
                      className="h-7 text-xs text-slate-400 hover:text-rose-600 px-2"
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1" />
                      Supprimer
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <Truck className="h-4 w-4 text-brand-orange" />
              Livraison sur Grande Comore, Anjouan et Mohéli
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Coins className="h-4 w-4 text-emerald-600" />
              Paiement à la livraison en espèces (KMF)
            </span>
          </div>
        </div>

        {/* Résumé de commande */}
        <div className="lg:col-span-4 space-y-4">
          <Card className="bg-white shadow-md">
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-lg text-brand-navy">
                Récapitulatif de la commande
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Sous-total articles</span>
                <span className="font-semibold font-mono">{formatKmf(totalAmountKmf)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Frais d&apos;expédition locale</span>
                <span className="font-semibold text-emerald-700">Inclus</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Taxes & Douanes Comores</span>
                <span className="font-semibold text-emerald-700">100% Inclus</span>
              </div>

              <div className="border-t border-slate-200 pt-3 flex justify-between items-baseline">
                <div>
                  <span className="font-extrabold text-base text-brand-navy block">
                    Total TTC à payer
                  </span>
                  <span className="text-[11px] text-slate-400">À la réception en espèces</span>
                </div>
                <span className="text-2xl font-black text-brand-navy font-mono">
                  {formatKmf(totalAmountKmf)}
                </span>
              </div>
            </CardContent>

            <CardFooter className="pt-2">
              <Button asChild variant="accent" size="lg" className="w-full shadow-lg shadow-orange-500/25 font-bold">
                <Link href="/checkout">
                  Passer la commande
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Link>
              </Button>
            </CardFooter>
          </Card>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-brand-navy">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Garantie Sécurité ABD-ECOM
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Vos articles sont inspectés à l&apos;arrivée à Moroni avant d&apos;être livrés chez vous. Vous ne payez qu&apos;une fois le colis en main.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}