"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShoppingCart,
  Search,
  ChevronDown,
  ChevronUp,
  MapPin,
  Phone,
  Clock,
  CheckCircle2,
  Truck,
  Coins,
  ExternalLink,
  Loader2,
  Send,
  Package,
  MessageCircle,
  Printer,
} from "lucide-react";
import { toast } from "sonner";
import { formatKmf } from "@/lib/currency";
import { formatDateTimeFr } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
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
import {
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
  type OrderStatusCode,
  type OrderStatusHistoryEntry,
  type PaymentStatusCode,
} from "@/modules/orders/order-status";

export interface AdminOrderItemDTO {
  id: string;
  productNameSnapshot: string;
  variantNameSnapshot: string | null;
  quantity: number;
  unitPriceKmf: string;
  totalPriceKmf: string;
}

export interface AdminOrderDTO {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string;
  island: string;
  city: string;
  deliveryAddress: string;
  deliveryNotes: string | null;
  subtotalKmf: string;
  shippingFeeKmf: string;
  totalAmountKmf: string;
  totalGrossMarginKmf: string;
  paymentMethod: string;
  paymentStatus: PaymentStatusCode;
  status: OrderStatusCode;
  statusHistory: OrderStatusHistoryEntry[];
  createdAt: string;
  items: AdminOrderItemDTO[];
}

const ALL_STATUSES: OrderStatusCode[] = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "RETURNED",
];

const ALL_PAYMENT_STATUSES: PaymentStatusCode[] = [
  "PENDING",
  "PAID",
  "FAILED",
  "REFUNDED",
];

export function AdminOrdersWorkspace({
  initialOrders,
}: {
  initialOrders: AdminOrderDTO[];
}) {
  const router = useRouter();
  const [orders, setOrders] = useState<AdminOrderDTO[]>(initialOrders);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [expandedId, setExpandedId] = useState<string | null>(
    initialOrders[0]?.id ?? null
  );
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [noteByOrder, setNoteByOrder] = useState<Record<string, string>>({});

  const stats = useMemo(() => {
    let pending = 0;
    let inProgress = 0;
    let delivered = 0;
    let revenue = 0;

    for (const o of orders) {
      if (o.status === "PENDING") pending++;
      if (["CONFIRMED", "PROCESSING", "SHIPPED"].includes(o.status)) inProgress++;
      if (o.status === "DELIVERED") delivered++;
      if (o.status !== "CANCELLED" && o.status !== "RETURNED") {
        revenue += Number(o.totalAmountKmf) || 0;
      }
    }

    return { total: orders.length, pending, inProgress, delivered, revenue };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== "ALL" && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        o.city.toLowerCase().includes(q) ||
        o.island.toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter]);

  async function updateOrder(
    orderId: string,
    payload: {
      status?: OrderStatusCode;
      paymentStatus?: PaymentStatusCode;
      note?: string;
    }
  ) {
    setUpdatingId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (!res.ok) {
        toast.error(json.error || "Impossible de mettre à jour la commande.");
        return;
      }

      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: json.data.status as OrderStatusCode,
                paymentStatus: json.data.paymentStatus as PaymentStatusCode,
                statusHistory: json.data.statusHistory || o.statusHistory,
              }
            : o
        )
      );

      if (payload.note) {
        setNoteByOrder((prev) => ({ ...prev, [orderId]: "" }));
      }

      toast.success(json.message || "Commande mise à jour !");
      router.refresh();
    } catch {
      toast.error("Erreur réseau lors de la mise à jour.");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Cartes KPI Commandes */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Commandes
            </CardTitle>
            <ShoppingCart className="h-4 w-4 text-brand-navy" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-brand-navy">
              {stats.total}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              CA actif : <strong>{formatKmf(stats.revenue)}</strong>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              En Attente
            </CardTitle>
            <Clock className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-amber-600">
              {stats.pending}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">À confirmer par téléphone</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              En Préparation / Livraison
            </CardTitle>
            <Truck className="h-4 w-4 text-brand-orange" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-brand-orange">
              {stats.inProgress}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Confirmées, préparées ou expédiées</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Livrées
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-emerald-700">
              {stats.delivered}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Remises aux clients aux Comores</p>
          </CardContent>
        </Card>
      </div>

      {/* Filtres & Recherche */}
      <Card>
        <CardHeader className="border-b border-slate-100 pb-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 text-brand-orange" />
                Suivi &amp; Pilotage des Commandes ({filteredOrders.length})
              </CardTitle>
              <CardDescription>
                Modifiez le statut en temps réel : le client voit immédiatement la mise à jour sur sa page de suivi.
              </CardDescription>
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                placeholder="N° commande, client, téléphone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-3">
            <Button
              type="button"
              size="sm"
              variant={statusFilter === "ALL" ? "accent" : "outline"}
              onClick={() => setStatusFilter("ALL")}
            >
              Toutes ({orders.length})
            </Button>
            {ALL_STATUSES.map((st) => {
              const count = orders.filter((o) => o.status === st).length;
              return (
                <Button
                  key={st}
                  type="button"
                  size="sm"
                  variant={statusFilter === st ? "accent" : "outline"}
                  onClick={() => setStatusFilter(st)}
                >
                  {ORDER_STATUS_META[st].shortLabel} ({count})
                </Button>
              );
            })}
          </div>
        </CardHeader>

        <CardContent className="pt-4">
          {filteredOrders.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-500">
              Aucune commande ne correspond à votre filtre.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8"></TableHead>
                  <TableHead>N° Commande</TableHead>
                  <TableHead>Client &amp; Destination</TableHead>
                  <TableHead>Paiement</TableHead>
                  <TableHead>Statut Livraison</TableHead>
                  <TableHead className="text-right">Total (KMF)</TableHead>
                  <TableHead className="text-right">Suivi Client</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOrders.map((ord) => {
                  const isExpanded = expandedId === ord.id;
                  const isBusy = updatingId === ord.id;
                  const statusMeta = ORDER_STATUS_META[ord.status];
                  const payMeta = PAYMENT_STATUS_META[ord.paymentStatus];

                  return (
                    <React.Fragment key={ord.id}>
                      <TableRow className={isExpanded ? "bg-slate-50/80" : undefined}>
                        <TableCell>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedId(isExpanded ? null : ord.id)
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:border-brand-orange hover:text-brand-orange"
                            title="Afficher les détails et l'historique"
                          >
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </button>
                        </TableCell>

                        <TableCell className="font-mono font-bold text-brand-navy">
                          #{ord.orderNumber}
                          <div className="text-[11px] font-sans font-normal text-slate-400">
                            {formatDateTimeFr(ord.createdAt)}
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="font-semibold text-slate-900 text-sm">
                            {ord.customerName}
                          </div>
                          <div className="text-xs text-slate-500 flex items-center gap-1.5">
                            <span>{ord.customerPhone}</span>
                            <span>•</span>
                            <span>
                              {ord.city} ({ord.island})
                            </span>
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="space-y-1">
                            <span className="text-[11px] text-slate-500 block">
                              {PAYMENT_METHOD_LABELS[ord.paymentMethod] ||
                                ord.paymentMethod}
                            </span>
                            <select
                              value={ord.paymentStatus}
                              disabled={isBusy}
                              onChange={(e) =>
                                updateOrder(ord.id, {
                                  paymentStatus: e.target
                                    .value as PaymentStatusCode,
                                })
                              }
                              className="h-7 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-orange"
                            >
                              {ALL_PAYMENT_STATUSES.map((ps) => (
                                <option key={ps} value={ps}>
                                  {PAYMENT_STATUS_META[ps].label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="flex items-center gap-2">
                            <select
                              value={ord.status}
                              disabled={isBusy}
                              onChange={(e) =>
                                updateOrder(ord.id, {
                                  status: e.target.value as OrderStatusCode,
                                })
                              }
                              className="h-8 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-bold text-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-orange"
                            >
                              {ALL_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {ORDER_STATUS_META[st].label}
                                </option>
                              ))}
                            </select>
                            {isBusy ? (
                              <Loader2 className="h-4 w-4 animate-spin text-brand-orange" />
                            ) : (
                              <Badge variant={statusMeta.badgeVariant} className="hidden xl:inline-flex">
                                {statusMeta.shortLabel}
                              </Badge>
                            )}
                          </div>
                        </TableCell>

                        <TableCell className="text-right font-mono">
                          <div className="font-bold text-brand-navy">
                            {formatKmf(ord.totalAmountKmf)}
                          </div>
                          <Badge variant={payMeta.badgeVariant} className="text-[10px] mt-0.5">
                            {payMeta.label}
                          </Badge>
                        </TableCell>

                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <a
                              href={`https://wa.me/${ord.customerPhone.replace(/[^\d]/g, "").replace(/^0+/, "").replace(/^(\d{7})$/, "269$1")}?text=${encodeURIComponent(
                                `Bonjour ${ord.customerName}, mise à jour de votre commande ABD-ECOM #${ord.orderNumber} : statut « ${statusMeta.label} ». Total : ${formatKmf(ord.totalAmountKmf)}. Suivez votre colis ici : ${typeof window !== "undefined" ? window.location.origin : ""}/orders?q=${ord.orderNumber}`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex h-8 items-center gap-1 rounded-md bg-emerald-600 px-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
                              title="Envoyer la mise à jour au client sur WhatsApp"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              <span className="hidden xl:inline">WhatsApp</span>
                            </a>
                            <Button asChild variant="outline" size="sm" title="Reçu / Bon de livraison PDF">
                              <Link href={`/admin/orders/${ord.id}/receipt`}>
                                <Printer className="h-3.5 w-3.5 text-brand-navy" />
                              </Link>
                            </Button>
                            <Button asChild variant="outline" size="sm" title="Ouvrir la page de suivi client">
                              <Link
                                href={`/orders?q=${encodeURIComponent(ord.orderNumber)}`}
                                target="_blank"
                              >
                                <ExternalLink className="h-3.5 w-3.5 text-brand-orange" />
                              </Link>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>

                      {isExpanded && (
                        <TableRow className="bg-slate-50/60 hover:bg-slate-50/60">
                          <TableCell colSpan={7} className="p-5">
                            <div className="grid gap-6 lg:grid-cols-12">
                              {/* Colonne 1 : Adresse & Articles */}
                              <div className="lg:col-span-6 space-y-4">
                                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2 text-xs">
                                  <div className="font-bold uppercase tracking-wider text-brand-navy flex items-center gap-1.5">
                                    <MapPin className="h-3.5 w-3.5 text-brand-orange" />
                                    Coordonnées &amp; Livraison
                                  </div>
                                  <p className="text-slate-700">
                                    <strong>Adresse :</strong> {ord.deliveryAddress},{" "}
                                    {ord.city} ({ord.island})
                                  </p>
                                  <p className="text-slate-700 flex items-center gap-1.5">
                                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                                    <strong>Tél :</strong> {ord.customerPhone}
                                    {ord.customerEmail && ` • ${ord.customerEmail}`}
                                  </p>
                                  {ord.deliveryNotes && (
                                    <p className="rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-amber-900">
                                      <strong>Note client :</strong> {ord.deliveryNotes}
                                    </p>
                                  )}
                                </div>

                                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                                  <div className="text-xs font-bold uppercase tracking-wider text-brand-navy flex items-center gap-1.5">
                                    <Package className="h-3.5 w-3.5 text-brand-orange" />
                                    Articles commandés ({ord.items.length})
                                  </div>
                                  <div className="divide-y divide-slate-100">
                                    {ord.items.map((item) => (
                                      <div
                                        key={item.id}
                                        className="py-2 flex items-center justify-between text-xs"
                                      >
                                        <div>
                                          <p className="font-semibold text-slate-900">
                                            {item.productNameSnapshot}
                                          </p>
                                          <p className="text-slate-400">
                                            {item.quantity} × {formatKmf(item.unitPriceKmf)}
                                          </p>
                                        </div>
                                        <span className="font-mono font-bold text-brand-navy">
                                          {formatKmf(item.totalPriceKmf)}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                  <div className="border-t border-slate-100 pt-2 flex justify-between text-xs">
                                    <span className="text-slate-500 flex items-center gap-1">
                                      <Coins className="h-3.5 w-3.5 text-emerald-600" />
                                      Marge brute enregistrée :
                                    </span>
                                    <span className="font-mono font-bold text-emerald-700">
                                      +{formatKmf(ord.totalGrossMarginKmf)}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Colonne 2 : Historique & Ajout de note de suivi */}
                              <div className="lg:col-span-6 space-y-4">
                                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                                  <div className="text-xs font-bold uppercase tracking-wider text-brand-navy flex items-center gap-1.5">
                                    <Clock className="h-3.5 w-3.5 text-brand-orange" />
                                    Journal de suivi (visible par le client)
                                  </div>

                                  <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                                    {ord.statusHistory.map((ev, idx) => (
                                      <div
                                        key={`${ev.at}-${idx}`}
                                        className="flex items-start gap-2.5 text-xs border-l-2 border-[#FF7A00] pl-3 py-0.5"
                                      >
                                        <div className="flex-1">
                                          <div className="flex items-center justify-between gap-2">
                                            <span className="font-bold text-brand-navy">
                                              {ORDER_STATUS_META[ev.status]?.label ||
                                                ev.status}
                                            </span>
                                            <span className="text-[10px] text-slate-400">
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

                                  <div className="flex gap-2 pt-2 border-t border-slate-100">
                                    <Input
                                      placeholder="Ajouter une note de suivi (ex: Livreur en route vers Moroni...)"
                                      value={noteByOrder[ord.id] || ""}
                                      onChange={(e) =>
                                        setNoteByOrder((prev) => ({
                                          ...prev,
                                          [ord.id]: e.target.value,
                                        }))
                                      }
                                      className="text-xs h-9"
                                    />
                                    <Button
                                      type="button"
                                      variant="accent"
                                      size="sm"
                                      disabled={
                                        isBusy || !(noteByOrder[ord.id] || "").trim()
                                      }
                                      onClick={() =>
                                        updateOrder(ord.id, {
                                          note: (noteByOrder[ord.id] || "").trim(),
                                        })
                                      }
                                    >
                                      <Send className="h-3.5 w-3.5" />
                                      Publier
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </React.Fragment>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
