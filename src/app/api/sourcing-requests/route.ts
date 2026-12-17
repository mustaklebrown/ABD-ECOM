import { NextResponse } from "next/server";
import { CurrencyCode, SourcingRequestStatus } from "@/generated/prisma/client";
import Decimal from "decimal.js";
import { z } from "zod";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/permissions";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { isSafeAlibabaUrl } from "@/modules/importer/url-validator";
import {
  estimateChinaToComorosShippingKmf,
  type ShippingMethodCode,
} from "@/modules/logistics/shipping-estimator";
import {
  getActiveExchangeRatesMap,
  getSourcingEstimatorSettings,
} from "@/modules/logistics/sourcing-config.server";
import type { SupportedCurrency } from "@/types";

const createRequestSchema = z.object({
  sourceUrl: z
    .string()
    .trim()
    .refine((val) => isSafeAlibabaUrl(val).valid, {
      message:
        "Veuillez coller un lien HTTPS officiel Alibaba.com, 1688.com ou AliExpress.com.",
    }),
  productName: z.string().trim().min(2, "Nom du produit requis.").max(200),
  quantity: z.coerce.number().int().min(1).max(10000).default(1),
  variantNotes: z.string().trim().max(300).optional(),
  estimatedUnitPrice: z.union([z.string(), z.number()]).default("0"),
  currency: z.nativeEnum(CurrencyCode).default(CurrencyCode.USD),
  shippingMethod: z.enum(["AIR_EXPRESS", "SEA_CARGO"]).default("AIR_EXPRESS"),
  estimatedWeightKg: z.union([z.string(), z.number()]).default("1"),
  customerName: z.string().trim().min(2, "Votre nom complet est requis."),
  customerPhone: z.string().trim().min(6, "Votre numéro de téléphone est requis."),
  island: z.string().trim().default("Grande Comore (Ngazidja)"),
  city: z.string().trim().min(2, "Votre ville est requise."),
  customerNotes: z.string().trim().max(500).optional(),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "STAFF")) {
      return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
    }

    const requests = await prisma.sourcingRequest.findMany({
      where: { tenantId: user.tenantId || DEFAULT_TENANT_ID },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json({ data: requests });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`sourcing:create:${ip}`, 10, 10 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Trop de demandes envoyées. Veuillez patienter quelques minutes." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = createRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Formulaire invalide." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const urlCheck = isSafeAlibabaUrl(d.sourceUrl);
    const hostname = urlCheck.hostname || "";
    const platform = hostname.includes("1688")
      ? "1688"
      : hostname.includes("aliexpress")
      ? "ALIEXPRESS"
      : "ALIBABA";

    const [estimatorConfig, exchangeRates] = await Promise.all([
      getSourcingEstimatorSettings(DEFAULT_TENANT_ID),
      getActiveExchangeRatesMap(DEFAULT_TENANT_ID),
    ]);

    const estimate = estimateChinaToComorosShippingKmf({
      unitPrice: d.estimatedUnitPrice,
      currency: d.currency as SupportedCurrency,
      quantity: d.quantity,
      weightKg: d.estimatedWeightKg,
      shippingMethod: d.shippingMethod as ShippingMethodCode,
      island: d.island,
      exchangeRateToKmf: exchangeRates[d.currency as SupportedCurrency],
      config: estimatorConfig,
    });

    const requestNumber = `SR-${Date.now().toString().slice(-6)}-${Math.floor(
      100 + Math.random() * 900
    )}`;

    const created = await prisma.sourcingRequest.create({
      data: {
        tenantId: DEFAULT_TENANT_ID,
        requestNumber,
        sourceUrl: urlCheck.normalizedUrl || d.sourceUrl,
        platform,
        productName: d.productName,
        quantity: d.quantity,
        variantNotes: d.variantNotes || null,
        estimatedUnitPrice: new Decimal(d.estimatedUnitPrice || 0).toFixed(4),
        currency: d.currency,
        shippingMethod: d.shippingMethod,
        estimatedWeightKg: new Decimal(d.estimatedWeightKg || 1).toFixed(2),
        estimatedTotalKmf: estimate.estimatedTotalKmf,
        customerName: d.customerName,
        customerPhone: d.customerPhone,
        island: d.island,
        city: d.city,
        customerNotes: d.customerNotes || null,
        status: SourcingRequestStatus.PENDING,
      },
    });

    return NextResponse.json(
      {
        data: {
          id: created.id,
          requestNumber: created.requestNumber,
          estimatedTotalKmf: created.estimatedTotalKmf.toString(),
          status: created.status,
        },
        message: `Demande d'achat sur mesure #${created.requestNumber} enregistrée !`,
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Impossible d'enregistrer votre demande.",
      },
      { status: 500 }
    );
  }
}
