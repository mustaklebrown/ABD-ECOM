import React from "react";
import Link from "next/link";
import {
  Package,
  DownloadCloud,
  CheckCircle2,
  ShoppingCart,
  TrendingUp,
  Wallet,
  Coins,
  Truck,
  AlertTriangle,
  ArrowUpRight,
  Calculator,
  FolderTree,
  Globe2,
  Ship,
  Store,
  ArrowRight,
} from "lucide-react";
import { getDashboardAnalyticsData } from "@/modules/orders/dashboard-analytics.service";
import { formatKmf } from "@/lib/currency";
import { formatDateTimeFr } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DashboardCharts } from "@/components/admin/dashboard-charts";
import { QuickPricingSimulator } from "@/components/admin/quick-pricing-simulator";
import { BrandLogo } from "@/components/shared/brand-logo";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const data = await getDashboardAnalyticsData();
  const { metrics } = data;

  return (
    <div className="space-y-8">
      {/* =====================================================================
          HERO BANNER ADMINISTRATEUR : PIPELINE VISUEL ABD-ECOM IMPORT MANAGER
      ===================================================================== */}
      <div className="relative overflow-hidden rounded-3xl bg-brand-cosmic border border-[#FF7A00]/25 p-6 sm:p-8 text-white shadow-xl">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#FF7A00]/20 blur-3xl"
        />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-3">
              <BrandLogo variant="dark" size="sm" showWordmark={false} />
              <div className="inline-flex items-center gap-2 rounded-full bg-[#FF7A00]/15 border border-[#FF7A00]/35 px-3 py-1 text-xs font-semibold text-[#FFD166]">
                <Globe2 className="h-3.5 w-3.5 text-[#FF9E1B]" />
                Centre de Commande • Union des Comores (KMF)
              </div>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              ABD-<span className="text-brand-gradient">ECOM</span> Import Manager
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Importez vos produits depuis <strong>Alibaba.com</strong>,
              calculez automatiquement leur coût de revient complet (Fret +
              Douane + Taux de change) avec <strong>Decimal.js</strong>, et
              publiez vos tarifs en <strong>Franc Comorien (KMF)</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="border-slate-700 bg-slate-800/80 text-white hover:bg-slate-800 hover:text-white"
            >
              <Link href="/admin/pricing">
                <Calculator className="h-4 w-4 text-brand-orange" />
                Moteur de Prix KMF
              </Link>
            </Button>
            <Button asChild variant="accent" size="sm">
              <Link href="/admin/imports">
                <DownloadCloud className="h-4 w-4" />
                Importer depuis Alibaba
              </Link>
            </Button>
          </div>
        </div>

        {/* Barre visuelle des 4 étapes du flux métier ABD-ECOM */}
        <div className="relative z-10 mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 border-t border-slate-800 pt-6">
          <Link
            href="/admin/imports"
            className="group flex items-start gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5 hover:border-brand-orange transition-colors"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-500/15 text-brand-orange">
              <DownloadCloud className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-bold uppercase text-orange-400">
                1. URL Alibaba
              </span>
              <p className="text-xs font-semibold text-white group-hover:text-orange-300 flex items-center gap-1">
                Extraction & Brouillon DRAFT
                <ArrowRight className="h-3 w-3" />
              </p>
            </div>
          </Link>

          <Link
            href="/admin/settings"
            className="group flex items-start gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5 hover:border-brand-orange transition-colors"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <Ship className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-bold uppercase text-sky-400">
                2. Devises & Fret
              </span>
              <p className="text-xs font-semibold text-white group-hover:text-sky-300 flex items-center gap-1">
                Conversion USD/CNY → KMF
                <ArrowRight className="h-3 w-3" />
              </p>
            </div>
          </Link>

          <Link
            href="/admin/pricing"
            className="group flex items-start gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5 hover:border-brand-orange transition-colors"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Calculator className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-bold uppercase text-emerald-400">
                3. Pricing Engine
              </span>
              <p className="text-xs font-semibold text-white group-hover:text-emerald-300 flex items-center gap-1">
                Marge & Arrondi 100/500 KMF
                <ArrowRight className="h-3 w-3" />
              </p>
            </div>
          </Link>

          <Link
            href="/"
            className="group flex items-start gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5 hover:border-brand-orange transition-colors"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-500/15 text-purple-400">
              <Store className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-bold uppercase text-purple-400">
                4. ABD-ECOM Store
              </span>
              <p className="text-xs font-semibold text-white group-hover:text-purple-300 flex items-center gap-1">
                Publication & Vente Comores
                <ArrowRight className="h-3 w-3" />
              </p>
            </div>
          </Link>
        </div>
      </div>

      {/* Alerte si PostgreSQL n'est pas encore connecté ou migré */}
      {!data.dbConnected && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900 shadow-xs">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
            <div className="space-y-1 text-sm">
              <p className="font-semibold">
                Connexion PostgreSQL en attente d&apos;initialisation
              </p>
              <p className="text-xs text-amber-800">
                La base de données PostgreSQL n&apos;est pas encore joignable ou
                les tables n&apos;ont pas encore été créées. Exécutez{" "}
                <code className="rounded bg-amber-200/70 px-1.5 py-0.5 font-mono">
                  npm run db:push
                </code>{" "}
                puis{" "}
                <code className="rounded bg-amber-200/70 px-1.5 py-0.5 font-mono">
                  npm run db:seed
                </code>{" "}
                après avoir vérifié votre variable{" "}
                <code className="font-mono">DATABASE_URL</code> dans{" "}
                <code className="font-mono">.env</code>.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Grille des 8 Cartes Statistiques (Données 100% réelles PostgreSQL) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Chiffre d&apos;Affaires (KMF)
            </CardTitle>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-navy/10 text-brand-navy">
              <Coins className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-brand-navy">
              {formatKmf(metrics.revenueKmf)}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Sur {metrics.totalOrders} commande(s) enregistrée(s)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Marge Brute Réelle
            </CardTitle>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
              <TrendingUp className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-emerald-700">
              {formatKmf(metrics.grossMarginKmf)}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Taux de marge moyen :{" "}
              <strong className="text-emerald-700">
                {metrics.grossMarginPercent}%
              </strong>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Coût Marchandises (COGS)
            </CardTitle>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-100 text-brand-orange">
              <Wallet className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-slate-900">
              {formatKmf(metrics.cogsKmf)}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Fournisseur + Transport + Douane
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Commandes Clients
            </CardTitle>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
              <ShoppingCart className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-slate-900">
              {metrics.totalOrders}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Dont{" "}
              <strong className="text-amber-600">
                {metrics.pendingOrdersCount} en attente
              </strong>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Produits
            </CardTitle>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <Package className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-slate-900">
              {metrics.totalProducts}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Dont {metrics.draftProductsCount} en brouillon (DRAFT)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Produits Importés (Alibaba)
            </CardTitle>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-100 text-brand-orange">
              <DownloadCloud className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-slate-900">
              {metrics.importedProductsCount}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Imports Alibaba complétés
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Produits Publiés (Store)
            </CardTitle>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-emerald-700">
              {metrics.publishedProductsCount}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              En ligne sur ABD-ECOM Store
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Fournisseurs & Catégories
            </CardTitle>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-100 text-purple-700">
              <Truck className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-slate-900">
              {metrics.activeSuppliersCount} / {metrics.categoriesCount}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Fournisseurs actifs • Catégories
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Simulateur interactif de tarification en KMF */}
      <QuickPricingSimulator />

      {/* Graphiques Recharts */}
      <DashboardCharts
        monthlySales={data.monthlySales}
        categoryDistribution={data.categoryDistribution}
      />

      {/* Tableaux Opérationnels : Produits Rentables & Taux de Change KMF */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Produits les plus rentables / plus vendus */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Performance et Rentabilité des Produits</CardTitle>
              <CardDescription>
                Comparaison coût de revient complet vs prix de vente et marge
                brute en KMF
              </CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/products">
                Gérer le catalogue
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {data.mostProfitableProducts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
                <Package className="mx-auto h-8 w-8 text-slate-300 mb-2" />
                <p className="text-sm font-medium text-slate-700">
                  Aucun produit enregistré dans le catalogue
                </p>
                <p className="text-xs text-slate-500 mt-1 mb-4">
                  Importez votre premier produit depuis Alibaba ou ajoutez un
                  produit manuellement.
                </p>
                <Button asChild variant="accent" size="sm">
                  <Link href="/admin/imports">Importer un produit Alibaba</Link>
                </Button>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Produit</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead>Coût Total</TableHead>
                    <TableHead>Prix Vente</TableHead>
                    <TableHead>Marge Brute</TableHead>
                    <TableHead className="text-right">Ventes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.mostProfitableProducts.map((prod) => (
                    <TableRow key={prod.id}>
                      <TableCell className="font-medium text-slate-900">
                        {prod.name}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            prod.status === "PUBLISHED"
                              ? "success"
                              : prod.status === "DRAFT"
                              ? "secondary"
                              : "warning"
                          }
                        >
                          {prod.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {formatKmf(prod.totalLandedCostKmf)}
                      </TableCell>
                      <TableCell className="font-mono text-xs font-semibold text-brand-navy">
                        {formatKmf(prod.sellingPriceKmf)}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-emerald-700 font-semibold">
                        +{formatKmf(prod.grossMarginKmf)} (
                        {prod.grossMarginPercent}%)
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {prod.unitsSold}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Taux de change actifs vers KMF */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Taux de Change KMF</CardTitle>
              <CardDescription>
                Devises fournisseurs actives (USD, EUR, CNY)
              </CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin/settings">Modifier</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.activeExchangeRates.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                Aucun taux actif en base. Lancez{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5 text-slate-800">
                  npm run db:seed
                </code>{" "}
                pour initialiser les taux USD, EUR et CNY vers KMF.
              </div>
            ) : (
              data.activeExchangeRates.map((rate) => (
                <div
                  key={rate.baseCurrency}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                >
                  <div>
                    <span className="text-sm font-bold text-brand-navy">
                      1 {rate.baseCurrency} → {rate.targetCurrency}
                    </span>
                    <p className="text-[11px] text-slate-500">
                      Valide depuis le {formatDateTimeFr(rate.effectiveFrom)}
                    </p>
                  </div>
                  <Badge variant="default" className="font-mono text-xs">
                    {Number(rate.rate).toFixed(2)} KMF
                  </Badge>
                </div>
              ))
            )}

            <div className="pt-2">
              <Button asChild variant="outline" size="sm" className="w-full">
                <Link href="/admin/categories">
                  <FolderTree className="h-4 w-4" />
                  Voir les marges par catégorie
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
