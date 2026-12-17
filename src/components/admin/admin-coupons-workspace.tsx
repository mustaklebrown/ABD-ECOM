"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { BadgePercent, Plus, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { formatKmf } from "@/lib/currency";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export interface AdminCouponDTO {
  id: string;
  code: string;
  description: string | null;
  discountType: "PERCENTAGE" | "FIXED_KMF";
  discountValue: string;
  minOrderKmf: string;
  maxUses: number | null;
  usedCount: number;
  isActive: boolean;
  expiresAt: string | null;
}

export function AdminCouponsWorkspace({
  initialCoupons,
}: {
  initialCoupons: AdminCouponDTO[];
}) {
  const router = useRouter();
  const [coupons, setCoupons] = useState(initialCoupons);
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENTAGE" | "FIXED_KMF">("PERCENTAGE");
  const [discountValue, setDiscountValue] = useState("10");
  const [minOrderKmf, setMinOrderKmf] = useState("0");
  const [maxUses, setMaxUses] = useState("");
  const [creating, setCreating] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          description: description || null,
          discountType,
          discountValue,
          minOrderKmf,
          maxUses: maxUses ? Number(maxUses) : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Erreur lors de la création.");
        return;
      }
      setCoupons((prev) => [
        {
          id: json.data.id,
          code: json.data.code,
          description: json.data.description,
          discountType: json.data.discountType,
          discountValue: String(json.data.discountValue),
          minOrderKmf: String(json.data.minOrderKmf),
          maxUses: json.data.maxUses,
          usedCount: json.data.usedCount,
          isActive: json.data.isActive,
          expiresAt: json.data.expiresAt,
        },
        ...prev,
      ]);
      setCode("");
      setDescription("");
      toast.success(json.message || "Code promo créé !");
      router.refresh();
    } catch {
      toast.error("Erreur réseau.");
    } finally {
      setCreating(false);
    }
  }

  async function toggleActive(coupon: AdminCouponDTO) {
    const res = await fetch(`/api/coupons/${coupon.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !coupon.isActive }),
    });
    if (res.ok) {
      setCoupons((prev) =>
        prev.map((c) =>
          c.id === coupon.id ? { ...c, isActive: !c.isActive } : c
        )
      );
      toast.success("Statut du code promo mis à jour.");
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/coupons/${id}`, { method: "DELETE" });
    if (res.ok) {
      setCoupons((prev) => prev.filter((c) => c.id !== id));
      toast.success("Code promo supprimé.");
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Plus className="h-4 w-4 text-brand-orange" />
            Créer un code promo
          </CardTitle>
          <CardDescription>
            Codes utilisables immédiatement par les clients sur la page Checkout.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-6 items-end">
            <div className="sm:col-span-2 space-y-1">
              <Label htmlFor="cp-code">Code *</Label>
              <Input
                id="cp-code"
                placeholder="Ex: COMORES10"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="font-mono uppercase"
                required
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="cp-type">Type</Label>
              <select
                id="cp-type"
                value={discountType}
                onChange={(e) =>
                  setDiscountType(e.target.value as "PERCENTAGE" | "FIXED_KMF")
                }
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold"
              >
                <option value="PERCENTAGE">Pourcentage (%)</option>
                <option value="FIXED_KMF">Montant fixe (KMF)</option>
              </select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="cp-val">Valeur *</Label>
              <Input
                id="cp-val"
                type="number"
                min="1"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="cp-min">Min. panier (KMF)</Label>
              <Input
                id="cp-min"
                type="number"
                min="0"
                step="500"
                value={minOrderKmf}
                onChange={(e) => setMinOrderKmf(e.target.value)}
              />
            </div>

            <Button type="submit" variant="accent" disabled={creating}>
              {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : "Créer"}
            </Button>

            <div className="sm:col-span-4 space-y-1">
              <Label htmlFor="cp-desc">Description campagne (optionnel)</Label>
              <Input
                id="cp-desc"
                placeholder="Ex: Offre de bienvenue -10% sur toute la boutique"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="sm:col-span-2 space-y-1">
              <Label htmlFor="cp-max">Limite d&apos;utilisations (optionnel)</Label>
              <Input
                id="cp-max"
                type="number"
                min="1"
                placeholder="Illimité"
                value={maxUses}
                onChange={(e) => setMaxUses(e.target.value)}
              />
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BadgePercent className="h-5 w-5 text-brand-orange" />
            Codes promo actifs &amp; historique ({coupons.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {coupons.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
              Aucun code promo créé pour le moment.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Remise</TableHead>
                  <TableHead>Min. commande</TableHead>
                  <TableHead>Utilisations</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {coupons.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-mono font-bold text-brand-navy">
                      {c.code}
                      {c.description && (
                        <span className="block font-sans text-[11px] font-normal text-slate-400">
                          {c.description}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="font-semibold text-emerald-700">
                      {c.discountType === "PERCENTAGE"
                        ? `−${Number(c.discountValue).toFixed(0)} %`
                        : `−${formatKmf(c.discountValue)}`}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {Number(c.minOrderKmf) > 0
                        ? formatKmf(c.minOrderKmf)
                        : "Aucun"}
                    </TableCell>
                    <TableCell className="text-xs">
                      {c.usedCount} / {c.maxUses ?? "∞"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={c.isActive ? "success" : "secondary"}>
                        {c.isActive ? "Actif" : "Désactivé"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => toggleActive(c)}
                        >
                          {c.isActive ? "Désactiver" : "Activer"}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(c.id)}
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
