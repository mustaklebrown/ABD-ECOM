"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  PackageSearch,
  Search,
  Truck,
  CheckCircle2,
  Clock,
  MapPin,
  AlertCircle,
  RefreshCw,
  ShoppingBag,
  Coins,
  RotateCcw,
} from "lucide-react";
import { formatKmf } from "@/lib/currency";
import { formatDateTimeFr } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ORDER_STATUS_META,
  ORDER_TIMELINE_STEPS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
  type OrderStatusCode,
  type OrderStatusHistoryEntry,
  type PaymentStatusCode,
} from "@/modules/orders/order-status";

interface TrackedOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  island: string;
  city: string;
  deliveryAddress: string;
  deliveryNotes: string | null;
  totalAmountKmf: string;
  paymentMethod: string;
  paymentStatus: PaymentStatusCode;
  status: OrderStatusCode;
  statusHistory: OrderStatusHistoryEntry[];
  createdAt: string;
  items: Array<{
    id: string;
    productNameSnapshot: string;
    variantNameSnapshot: string | null;
    quantity: number;
    unitPriceKmf: string;
    totalPriceKmf: string;
  }>;
}

export function OrdersLookupView() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";

  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [isAutoMyOrders, setIsAutoMyOrders] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orders, setOrders] = useState<TrackedOrder[]>([]);

  const runSearch = useCallback(async (query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;

    setLoading(true);
    setError(null);
    setSearched(true);
    setIsAutoMyOrders(false);

    try {
      const res = await fetch(
        `/api/orders/lookup?q=${encodeURIComponent(trimmed)}`
      );
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || "Erreur de recherche.");
      }

      setOrders(json.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de connexion.");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMyOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/orders/lookup?mine=1");
      if (!res.ok) return;
      const json = await res.json();
      if (Array.isArray(json.data) && json.data.length > 0) {
        setOrders(json.data);
        setIsAutoMyOrders(true);
      }
    } catch {
      // Ignore si visiteur non connecté
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialQuery) {
      setSearchTerm(initialQuery);
      runSearch(initialQuery);
    } else {
      loadMyOrders();
    }
  }, [initialQuery, runSearch, loadMyOrders]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(searchTerm);
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Bannière cosmique Suivi de commande */}
      <section className="relative overflow-hidden bg-brand-cosmic text-white py-12 border-b border-[#FF7A00]/25">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 right-10 h-64 w-64 rounded-full bg-[#FF7A00]/15 blur-3xl"
        />
        <div className="container relative z-10 mx-auto px-4 max-w-4xl space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#FF7A00]/15 border border-[#FF7A00]/35 px-3 py-1 text-xs font-semibold text-[#FFD166]">
              <Truck className="h-3.5 w-3.5 text-[#FF9E1B]" />
              Suivi de livraison en temps réel • Union des Comores
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Suivre ma commande{" "}
              <span className="text-brand-gradient">ABD-ECOM</span>
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl">
              Saisissez votre <strong>numéro de commande</strong> (ex.{" "}
              <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-xs text-[#FFD166]">
                AE-123456-789
              </code>
              ) ou votre <strong>numéro de téléphone comorien</strong> pour
              consulter l&apos;avancement de votre colis.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex flex-col sm:flex-row gap-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-3"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Ex: AE-648291-304 ou +269 321 45 67"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 h-11 bg-white text-slate-900 border-0"
              />
            </div>
            <Button
              type="submit"
              variant="accent"
              size="lg"
              disabled={loading || !searchTerm.trim()}
              className="font-bold h-11"
            >
              {loading ? "Recherche..." : "Suivre mon colis"}
            </Button>
          </form>
        </div>
      </section>

      {/* Résultats */}
      <div className="container mx-auto px-4 max-w-4xl space-y-6">
        {isAutoMyOrders && orders.length > 0 && (
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              Vos commandes récentes ({orders.length})
            </h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={loadMyOrders}
              disabled={loading}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Actualiser
            </Button>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {searched && !loading && orders.length === 0 && (
          <Card className="border-dashed bg-white text-center py-12">
            <CardContent className="space-y-3">
              <PackageSearch className="mx-auto h-12 w-12 text-slate-300" />
              <h3 className="text-lg font-bold text-brand-navy">
                Aucune commande trouvée pour &quot;{searchTerm}&quot;
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Vérifiez le numéro de commande reçu lors de votre validation ou
                essayez avec votre numéro de téléphone comorien.
              </p>
              <div className="pt-2">
                <Button asChild variant="accent" size="sm">
                  <Link href="/products">
                    <ShoppingBag className="h-4 w-4 mr-1.5" />
                    Parcourir le catalogue
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {!searched && !loading && orders.length === 0 && (
          <Card className="border-dashed bg-white text-center py-12">
            <CardContent className="space-y-3">
              <Truck className="mx-auto h-12 w-12 text-[#FF9E1B]" />
              <h3 className="text-lg font-bold text-brand-navy">
                Suivez vos livraisons sur les 3 îles
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                Entrez votre numéro de commande ou votre téléphone ci-dessus, ou
                connectez-vous à votre compte client pour voir tout votre
                historique automatiquement.
              </p>
              <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                <Button asChild variant="default" size="sm">
                  <Link href="/login?callbackUrl=/orders">Se connecter</Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link href="/products">Découvrir la boutique</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="space-y-6">
          {orders.map((ord) => {
            const statusMeta =
              ORDER_STATUS_META[ord.status] || ORDER_STATUS_META.PENDING;
            const payMeta =
              PAYMENT_STATUS_META[ord.paymentStatus] ||
              PAYMENT_STATUS_META.PENDING;
            const currentStepIdx = ORDER_TIMELINE_STEPS.indexOf(ord.status);
            const isCancelled = ord.status === "CANCELLED";
            const isReturned = ord.status === "RETURNED";

            return (
              <Card
                key={ord.id}
                className="overflow-hidden bg-white shadow-md border-slate-200"
              >
                <CardHeader className="bg-brand-cosmic text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 py-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-extrabold text-white text-lg">
                        #{ord.orderNumber}
                      </span>
                      <Badge variant={statusMeta.badgeVariant}>
                        {statusMeta.label}
                      </Badge>
                      <Badge variant={payMeta.badgeVariant}>
                        {payMeta.label}
                      </Badge>
                    </div>
                    <span className="text-xs text-slate-300 mt-1 block">
                      Commandée le {formatDateTimeFr(ord.createdAt)}
                    </span>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="sm:text-right">
                      <span className="text-[10px] text-slate-400 block uppercase font-semibold">
                        Total TTC (KMF)
                      </span>
                      <span className="font-mono font-black text-[#FFB703] text-xl">
                        {formatKmf(ord.totalAmountKmf)}
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => runSearch(ord.orderNumber)}
                      disabled={loading}
                      className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                      title="Actualiser le statut"
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                      />
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="p-6 space-y-6">
                  {/* Barre de progression 5 étapes */}
                  {!isCancelled && !isReturned ? (
                    <div className="py-2">
                      <div className="relative grid grid-cols-5 gap-2 text-center">
                        {ORDER_TIMELINE_STEPS.map((stepCode, idx) => {
                          const stepMeta = ORDER_STATUS_META[stepCode];
                          const isDone =
                            currentStepIdx >= 0 && idx <= currentStepIdx;
                          const isCurrent = idx === currentStepIdx;

                          return (
                            <div
                              key={stepCode}
                              className="space-y-1.5 flex flex-col items-center relative z-10"
                            >
                              <div
                                className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold transition-all ${
                                  isDone
                                    ? "bg-gradient-to-r from-[#FF7A00] to-[#FF9E1B] text-white shadow-md shadow-orange-500/30"
                                    : "bg-slate-100 text-slate-400 border border-slate-200"
                                } ${
                                  isCurrent
                                    ? "ring-4 ring-[#FF7A00]/25 scale-105"
                                    : ""
                                }`}
                              >
                                {isDone ? (
                                  <CheckCircle2 className="h-4 w-4" />
                                ) : (
                                  idx + 1
                                )}
                              </div>
                              <span
                                className={`text-[11px] font-bold block ${
                                  isDone ? "text-brand-navy" : "text-slate-400"
                                }`}
                              >
                                {stepMeta.shortLabel}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                      <p className="mt-4 text-center text-xs text-slate-600 rounded-xl bg-slate-50 border border-slate-100 py-2 px-3">
                        {statusMeta.description}
                      </p>
                    </div>
                  ) : isCancelled ? (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700 flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>
                        Cette commande a été annulée. Contactez notre équipe
                        ABD-ECOM pour toute question.
                      </span>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 flex items-center gap-2">
                      <RotateCcw className="h-4 w-4 shrink-0 text-slate-500" />
                      <span>
                        Cette commande a été marquée comme retournée à
                        l&apos;entrepôt ABD-ECOM.
                      </span>
                    </div>
                  )}

                  {/* Chronologie détaillée (statusHistory) */}
                  {ord.statusHistory && ord.statusHistory.length > 0 && (
                    <div className="space-y-2.5">
                      <span className="text-xs font-bold text-brand-navy uppercase tracking-wider flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-brand-orange" />
                        Historique des étapes
                      </span>
                      <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 space-y-3">
                        {[...ord.statusHistory].reverse().map((ev, idx) => (
                          <div
                            key={`${ev.at}-${idx}`}
                            className="flex items-start gap-3 text-xs border-l-2 border-[#FF7A00] pl-3"
                          >
                            <div className="flex-1">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold text-brand-navy">
                                  {ORDER_STATUS_META[ev.status]?.label ||
                                    ev.status}
                                </span>
                                <span className="text-[11px] text-slate-400">
                                  {formatDateTimeFr(ev.at)}
                                </span>
                              </div>
                              {ev.note && (
                                <p className="text-slate-600 mt-0.5">
                                  {ev.note}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Coordonnées & Paiement */}
                  <div className="grid gap-4 sm:grid-cols-3 rounded-2xl border border-slate-100 bg-slate-50 p-4 text-xs">
                    <div className="space-y-1">
                      <span className="font-semibold text-slate-500 block uppercase tracking-wider text-[10px]">
                        Destinataire
                      </span>
                      <p className="font-bold text-slate-900">
                        {ord.customerName}
                      </p>
                      <p className="text-slate-600">{ord.customerPhone}</p>
                    </div>

                    <div className="space-y-1">
                      <span className="font-semibold text-slate-500 uppercase tracking-wider text-[10px] flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-brand-orange" />
                        Livraison
                      </span>
                      <p className="font-bold text-slate-900">
                        {ord.city} ({ord.island})
                      </p>
                      <p className="text-slate-600">{ord.deliveryAddress}</p>
                    </div>

                    <div className="space-y-1">
                      <span className="font-semibold text-slate-500 uppercase tracking-wider text-[10px] flex items-center gap-1">
                        <Coins className="h-3 w-3 text-emerald-600" />
                        Paiement
                      </span>
                      <p className="font-bold text-slate-900">
                        {PAYMENT_METHOD_LABELS[ord.paymentMethod] ||
                          ord.paymentMethod}
                      </p>
                      <p className="text-slate-600">Statut : {payMeta.label}</p>
                    </div>
                  </div>

                  {/* Liste des articles */}
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-brand-navy uppercase tracking-wider block">
                      Articles dans ce colis ({ord.items.length})
                    </span>
                    <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
                      {ord.items.map((item) => (
                        <div
                          key={item.id}
                          className="p-3.5 flex items-center justify-between text-xs bg-white"
                        >
                          <div className="space-y-0.5">
                            <p className="font-semibold text-brand-navy">
                              {item.productNameSnapshot}
                            </p>
                            <p className="text-slate-400">
                              Quantité : {item.quantity} ×{" "}
                              {formatKmf(item.unitPriceKmf)}
                            </p>
                          </div>
                          <span className="font-bold font-mono text-brand-navy">
                            {formatKmf(item.totalPriceKmf)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
