import { NextResponse } from "next/server";
import { RoundingMode } from "@/generated/prisma/client";
import Decimal from "decimal.js";
import { z } from "zod";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/permissions";
import {
  getActiveExchangeRatesMap,
  getSourcingEstimatorSettings,
  mapConfigRowToSettings,
} from "@/modules/logistics/sourcing-config.server";

const configUpdateSchema = z.object({
  airRatePerKgKmf: z.coerce.number().min(0).max(500000),
  airMinFreightKmf: z.coerce.number().min(0).max(500000),
  airEstimatedDays: z.string().trim().min(2).max(60),
  seaRatePerKgKmf: z.coerce.number().min(0).max(500000),
  seaMinFreightKmf: z.coerce.number().min(0).max(500000),
  seaEstimatedDays: z.string().trim().min(2).max(60),
  ngazidjaSurchargeKmf: z.coerce.number().min(0).max(500000),
  anjouanSurchargeKmf: z.coerce.number().min(0).max(500000),
  moheliSurchargeKmf: z.coerce.number().min(0).max(500000),
  customsPercent: z.coerce.number().min(0).max(100),
  serviceFeePercent: z.coerce.number().min(0).max(100),
  serviceFeeMinKmf: z.coerce.number().min(0).max(500000),
  otherFixedFeeKmf: z.coerce.number().min(0).max(500000),
  otherFeeLabel: z.string().trim().min(2).max(80),
  roundingMode: z.nativeEnum(RoundingMode),
});

export async function GET() {
  try {
    const [settings, exchangeRates] = await Promise.all([
      getSourcingEstimatorSettings(DEFAULT_TENANT_ID),
      getActiveExchangeRatesMap(DEFAULT_TENANT_ID),
    ]);

    return NextResponse.json({ data: settings, exchangeRates });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "STAFF")) {
      return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
    }

    const body = await request.json();
    const parsed = configUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Paramètres invalides." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const tenantId = user.tenantId || DEFAULT_TENANT_ID;

    const payload = {
      airRatePerKgKmf: new Decimal(d.airRatePerKgKmf).toFixed(2),
      airMinFreightKmf: new Decimal(d.airMinFreightKmf).toFixed(2),
      airEstimatedDays: d.airEstimatedDays,
      seaRatePerKgKmf: new Decimal(d.seaRatePerKgKmf).toFixed(2),
      seaMinFreightKmf: new Decimal(d.seaMinFreightKmf).toFixed(2),
      seaEstimatedDays: d.seaEstimatedDays,
      ngazidjaSurchargeKmf: new Decimal(d.ngazidjaSurchargeKmf).toFixed(2),
      anjouanSurchargeKmf: new Decimal(d.anjouanSurchargeKmf).toFixed(2),
      moheliSurchargeKmf: new Decimal(d.moheliSurchargeKmf).toFixed(2),
      customsPercent: new Decimal(d.customsPercent).toFixed(2),
      serviceFeePercent: new Decimal(d.serviceFeePercent).toFixed(2),
      serviceFeeMinKmf: new Decimal(d.serviceFeeMinKmf).toFixed(2),
      otherFixedFeeKmf: new Decimal(d.otherFixedFeeKmf).toFixed(2),
      otherFeeLabel: d.otherFeeLabel,
      roundingMode: d.roundingMode,
    };

    const saved = await prisma.sourcingEstimatorConfig.upsert({
      where: { tenantId },
      update: payload,
      create: {
        tenantId,
        ...payload,
      },
    });

    await prisma.auditLog.create({
      data: {
        tenantId,
        actorId: user.id,
        actorEmail: user.email,
        action: "UPDATE_SOURCING_ESTIMATOR_CONFIG",
        entityType: "SourcingEstimatorConfig",
        entityId: saved.id,
        metadata: payload,
      },
    });

    return NextResponse.json({
      data: mapConfigRowToSettings(saved),
      message: "Tarifs de fret et frais d'achat sur mesure enregistrés !",
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur." },
      { status: 500 }
    );
  }
}
