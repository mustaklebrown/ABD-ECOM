"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Coins, RefreshCw, Loader2, CheckCircle2, History } from "lucide-react";
import { toast } from "sonner";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTimeFr } from "@/lib/utils";
import type { ExchangeRateItem } from "@/modules/pricing/currency.service";

export function CurrencyWorkspace({
  activeRates,
  history,
}: {
  activeRates: ExchangeRateItem[];
  history: ExchangeRateItem[];
}) {
  const router = useRouter();
  const [baseCurrency, setBaseCurrency] = useState<"USD" | "EUR" | "CNY">("USD");
  const [rateValue, setRateValue] = useState<string>(
    activeRates.find((r) => r.baseCurrency === "USD")?.rate || "455.00"
  );
  const [effectiveFrom, setEffectiveFrom] = useState<string>(
    new Date().toISOString().slice(0, 16)
  );
  const [notes, setNotes] = useState<string>("");
  const [recalculateProducts, setRecalculateProducts] =
    useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  function handleCurrencySelect(next: "USD" | "EUR" | "CNY") {
    setBaseCurrency(next);
    const current = activeRates.find((r) => r.baseCurrency === next);
    if (current) {
      setRateValue(current.rate);
    }
  }

  async function handleUpdateRate(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/currencies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseCurrency,
          rate: rateValue,
          effectiveFrom: effectiveFrom
            ? new Date(effectiveFrom).toISOString()
            : undefined,
          notes: notes.trim() || null,
          recalculateProducts,
        }),
      });

      const res = await response.json();
      if (!response.ok) {
        toast.error(
          res.error || "Impossible d'enregistrer le nouveau taux de change."
        );
        return;
      }

      toast.success(
        res.message || "Taux de change mis à jour et historisé avec succès !"
      );
      setNotes("");
      router.refresh();
    } catch {
      toast.error("Erreur réseau lors de la mise à jour de la devise.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Cartes des 3 Devises Fournisseurs Actives */}
      <div className="grid gap-4 sm:grid-cols-3">
        {(["USD", "EUR", "CNY"] as const).map((curr) => {
          const active = activeRates.find((r) => r.baseCurrency === curr);
          return (
            <Card
              key={curr}
              className="border-slate-200/90 hover:border-brand-orange transition-colors"
            >
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base font-extrabold text-brand-navy">
                    1 {curr} → KMF
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {curr === "USD"
                      ? "Dollar Américain (Alibaba)"
                      : curr === "EUR"
                      ? "Euro (Zone Franc Comorien)"
                      : "Yuan Chinois (RMB)"}
                  </CardDescription>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-brand-orange">
                  <Coins className="h-5 w-5" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-extrabold text-brand-navy font-mono">
                  {active ? `${Number(active.rate).toFixed(2)} KMF` : "Non défini"}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  {active
                    ? `Valide depuis le ${formatDateTimeFr(active.effectiveFrom)}`
                    : "Veuillez configurer ce taux"}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Formulaire de mise à jour manuelle du taux global */}
      <Card>
        <CardHeader className="border-b border-slate-100 bg-slate-50/60">
          <CardTitle className="text-lg text-brand-navy">
            Saisie Manuelle & Mise à Jour Globale d&apos;un Taux de Change
          </CardTitle>
          <CardDescription>
            Chaque modification archive l&apos;ancien taux avec sa date de fin de
            validité et conserve l&apos;historique complet.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={handleUpdateRate} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1.5">
                <Label htmlFor="curr-base">Devise fournisseur</Label>
                <select
                  id="curr-base"
                  value={baseCurrency}
                  onChange={(e) =>
                    handleCurrencySelect(
                      e.target.value as "USD" | "EUR" | "CNY"
                    )
                  }
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900"
                >
                  <option value="USD">USD ($ Dollar US)</option>
                  <option value="EUR">EUR (€ Euro)</option>
                  <option value="CNY">CNY (¥ Yuan Chinois)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="curr-rate">
                  Nouveau taux (1 {baseCurrency} en KMF)
                </Label>
                <Input
                  id="curr-rate"
                  type="number"
                  step="0.0001"
                  min="0.01"
                  value={rateValue}
                  onChange={(e) => setRateValue(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="curr-date">Date de validité</Label>
                <Input
                  id="curr-date"
                  type="datetime-local"
                  value={effectiveFrom}
                  onChange={(e) => setEffectiveFrom(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="curr-notes">Notes / Justification</Label>
                <Input
                  id="curr-notes"
                  placeholder="Ex: Cours Banque Centrale des Comores"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-100">
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={recalculateProducts}
                  onChange={(e) => setRecalculateProducts(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-brand-orange"
                />
                <RefreshCw className="h-4 w-4 text-brand-orange" />
                Recalculer automatiquement tous les produits du catalogue avec
                ce nouveau taux (sans modifier les commandes passées)
              </label>

              <Button type="submit" variant="accent" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Mise à jour...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Enregistrer le nouveau taux KMF
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Historique complet des taux de change */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5 text-brand-navy" />
            Historique des Taux de Change ({history.length})
          </CardTitle>
          <CardDescription>
            Traçabilité des taux utilisés pour le calcul des prix ABD-ECOM.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Paire</TableHead>
                <TableHead>Taux (KMF)</TableHead>
                <TableHead>Valide à partir du</TableHead>
                <TableHead>Fin de validité</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Notes</TableHead>
                <TableHead>Statut</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {history.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-bold text-brand-navy">
                    1 {item.baseCurrency} → {item.targetCurrency}
                  </TableCell>
                  <TableCell className="font-mono font-bold text-brand-orange">
                    {Number(item.rate).toFixed(4)} KMF
                  </TableCell>
                  <TableCell className="text-xs">
                    {formatDateTimeFr(item.effectiveFrom)}
                  </TableCell>
                  <TableCell className="text-xs text-slate-500">
                    {item.effectiveTo
                      ? formatDateTimeFr(item.effectiveTo)
                      : "En cours"}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[10px]">
                      {item.source}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-slate-500">
                    {item.notes || "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={item.isActive ? "success" : "secondary"}>
                      {item.isActive ? "Actif" : "Archivé"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
