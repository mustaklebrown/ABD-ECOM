"use client";

import React from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart3, PieChart } from "lucide-react";
import type { CategoryDistributionPoint, MonthlySalesPoint } from "@/types";

export function DashboardCharts({
  monthlySales,
  categoryDistribution,
}: {
  monthlySales: MonthlySalesPoint[];
  categoryDistribution: CategoryDistributionPoint[];
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-7">
      {/* Graphique 1 : Évolution des ventes et des marges en KMF */}
      <Card className="lg:col-span-4">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Évolution du Chiffre d&apos;Affaires & Marges (KMF)</CardTitle>
              <CardDescription>
                Données réelles issues des commandes validées en base PostgreSQL
              </CardDescription>
            </div>
            <BarChart3 className="h-5 w-5 text-brand-orange" />
          </div>
        </CardHeader>
        <CardContent>
          {monthlySales.length === 0 ? (
            <div className="flex h-[280px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center">
              <BarChart3 className="h-10 w-10 text-slate-300 mb-2" />
              <p className="text-sm font-medium text-slate-700">
                Aucune commande enregistrée pour le moment
              </p>
              <p className="text-xs text-slate-500 max-w-md mt-1">
                Conformément à la politique zéro donnée fictive, ce graphique s&apos;alimentera automatiquement dès la première commande client en KMF.
              </p>
            </div>
          ) : (
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlySales}>
                  <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0F172A" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#0F172A" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorMargin" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F97316" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#F97316" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" stroke="#64748B" fontSize={12} />
                  <YAxis stroke="#64748B" fontSize={12} />
                  <Tooltip
                    formatter={(value: number) => [
                      `${new Intl.NumberFormat("fr-FR").format(value)} KMF`,
                    ]}
                  />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="revenueKmf"
                    name="Chiffre d'affaires (KMF)"
                    stroke="#0F172A"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorRev)"
                  />
                  <Area
                    type="monotone"
                    dataKey="marginKmf"
                    name="Marge brute (KMF)"
                    stroke="#F97316"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorMargin)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Graphique 2 : Répartition par catégorie et marges cibles */}
      <Card className="lg:col-span-3">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Répartition par Catégorie</CardTitle>
              <CardDescription>
                Produits par catégorie et taux de marge configuré (%)
              </CardDescription>
            </div>
            <PieChart className="h-5 w-5 text-brand-navy" />
          </div>
        </CardHeader>
        <CardContent>
          {categoryDistribution.length === 0 ? (
            <div className="flex h-[280px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center">
              <PieChart className="h-10 w-10 text-slate-300 mb-2" />
              <p className="text-sm font-medium text-slate-700">
                Aucune catégorie initialisée
              </p>
              <p className="text-xs text-slate-500 max-w-xs mt-1">
                Exécutez <code className="rounded bg-slate-200 px-1.5 py-0.5 text-slate-800">npm run db:seed</code> pour créer les catégories officielles (Cosmétiques 50%, Beauté 45%, Accessoires 35%, Maison 30%, Électronique 25%).
              </p>
            </div>
          ) : (
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryDistribution} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" stroke="#64748B" fontSize={12} />
                  <YAxis
                    dataKey="categoryName"
                    type="category"
                    width={100}
                    stroke="#334155"
                    fontSize={12}
                  />
                  <Tooltip />
                  <Legend />
                  <Bar
                    dataKey="productCount"
                    name="Produits"
                    fill="#0F172A"
                    radius={[0, 4, 4, 0]}
                  />
                  <Bar
                    dataKey="defaultMarginPercent"
                    name="Marge cible (%)"
                    fill="#F97316"
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
