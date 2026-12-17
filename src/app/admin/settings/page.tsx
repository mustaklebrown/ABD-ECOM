import React from "react";
import { Coins, Settings } from "lucide-react";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import { formatDateTimeFr } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  let rates: Array<{
    id: string;
    baseCurrency: string;
    targetCurrency: string;
    rate: string;
    effectiveFrom: Date;
    isActive: boolean;
    source: string;
    notes: string | null;
  }> = [];

  try {
    const raw = await prisma.exchangeRate.findMany({
      where: { tenantId: DEFAULT_TENANT_ID },
      orderBy: [{ isActive: "desc" }, { effectiveFrom: "desc" }],
      take: 30,
    });
    rates = raw.map((r) => ({
      id: r.id,
      baseCurrency: r.baseCurrency,
      targetCurrency: r.targetCurrency,
      rate: r.rate.toString(),
      effectiveFrom: r.effectiveFrom,
      isActive: r.isActive,
      source: r.source,
      notes: r.notes,
    }));
  } catch {
    rates = [];
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-navy">
          Paramètres & Gestion des Devises (KMF)
        </h1>
        <p className="text-sm text-slate-600">
          Taux de conversion dynamiques (USD, EUR, CNY vers KMF) avec historique de validité et configuration multi-boutiques.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Coins className="h-5 w-5 text-brand-orange" />
            Taux de Change vers Franc Comorien (KMF)
          </CardTitle>
          <CardDescription>
            Les taux de change ne sont jamais considérés comme fixes : chaque modification est historisée.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {rates.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
              Aucun taux de change initialisé. Exécutez <code>npm run db:seed</code>.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Paire</TableHead>
                  <TableHead>Taux (en KMF)</TableHead>
                  <TableHead>Date de validité</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead>Statut</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rates.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-bold text-brand-navy">
                      1 {r.baseCurrency} → {r.targetCurrency}
                    </TableCell>
                    <TableCell className="font-mono font-semibold text-brand-orange">
                      {Number(r.rate).toFixed(4)} KMF
                    </TableCell>
                    <TableCell className="text-xs">
                      {formatDateTimeFr(r.effectiveFrom)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{r.source}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-slate-500">
                      {r.notes || "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={r.isActive ? "success" : "secondary"}>
                        {r.isActive ? "Actif" : "Historique"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-brand-navy" />
            Identifiant Tenant SaaS Multi-Boutiques
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-slate-600 space-y-2">
          <p>
            Tenant actif :{" "}
            <code className="rounded bg-slate-100 px-2 py-0.5 font-mono font-semibold text-brand-navy">
              {DEFAULT_TENANT_ID}
            </code>
          </p>
          <p className="text-xs text-slate-500">
            Toutes les tables Prisma incluent la clé de partitionnement <code>tenantId</code> afin de permettre l&apos;évolution native d&apos;ABD-ECOM vers un SaaS multi-boutiques aux Comores.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
