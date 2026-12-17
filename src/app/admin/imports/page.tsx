import React from "react";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import { requireAdminAccess } from "@/lib/permissions";
import {
  AlibabaImporterWorkspace,
  type CategoryOption,
  type ExchangeRateOption,
  type ImportJobHistoryItem,
} from "@/components/admin/alibaba-importer-workspace";

export const dynamic = "force-dynamic";

export default async function AdminImportsPage() {
  const user = await requireAdminAccess("imports:manage");
  const tenantId = user.tenantId || DEFAULT_TENANT_ID;

  let categories: CategoryOption[] = [];
  let exchangeRates: ExchangeRateOption[] = [];
  let jobs: ImportJobHistoryItem[] = [];

  try {
    const [catsRaw, ratesRaw, jobsRaw] = await Promise.all([
      prisma.category.findMany({
        where: { tenantId, isActive: true },
        orderBy: { name: "asc" },
      }),
      prisma.exchangeRate.findMany({
        where: { tenantId, isActive: true },
        orderBy: { baseCurrency: "asc" },
      }),
      prisma.importJob.findMany({
        where: { tenantId },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              status: true,
              sellingPriceKmf: true,
            },
          },
          supplier: {
            select: {
              name: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 25,
      }),
    ]);

    categories = catsRaw.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      defaultMarginPercent: c.defaultMarginPercent.toString(),
    }));

    exchangeRates = ratesRaw.map((r) => ({
      baseCurrency: r.baseCurrency,
      targetCurrency: r.targetCurrency,
      rate: r.rate.toString(),
    }));

    jobs = jobsRaw.map((j) => ({
      id: j.id,
      sourceUrl: j.sourceUrl,
      status: j.status,
      method: j.method,
      errorMessage: j.errorMessage,
      extractedData:
        j.extractedData && typeof j.extractedData === "object"
          ? (j.extractedData as Record<string, unknown>)
          : null,
      productId: j.product?.id ?? null,
      productName: j.product?.name ?? null,
      productSlug: j.product?.slug ?? null,
      productStatus: j.product?.status ?? null,
      sellingPriceKmf: j.product?.sellingPriceKmf
        ? j.product.sellingPriceKmf.toString()
        : null,
      supplierName: j.supplier?.name ?? null,
      createdAt: j.createdAt.toISOString(),
    }));
  } catch {
    categories = [];
    exchangeRates = [];
    jobs = [];
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-brand-navy">
          Module Alibaba Importer
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Importation sécurisée par URL Alibaba, extraction des informations via{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-brand-navy">
            AlibabaAdapter
          </code>
          , calcul automatique du prix KMF et enregistrement en brouillon (
          <strong>DRAFT</strong>).
        </p>
      </div>

      <AlibabaImporterWorkspace
        initialCategories={categories}
        initialRates={exchangeRates}
        initialJobs={jobs}
      />
    </div>
  );
}
