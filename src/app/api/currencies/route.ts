import { NextResponse } from "next/server";
import { DEFAULT_TENANT_ID } from "@/lib/prisma";
import { getCurrentUser, hasPermission } from "@/lib/permissions";
import { createExchangeRateSchema } from "@/modules/pricing/pricing.schema";
import {
  getExchangeRatesOverview,
  updateGlobalExchangeRate,
} from "@/modules/pricing/currency.service";
import { recalculateAllProductsPricing } from "@/modules/pricing/pricing.service";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || !hasPermission(user.role, "pricing:view")) {
      return NextResponse.json(
        { error: "Accès non autorisé aux taux de change." },
        { status: 403 }
      );
    }

    const data = await getExchangeRatesOverview(
      user.tenantId || DEFAULT_TENANT_ID
    );
    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors du chargement des devises.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || !hasPermission(user.role, "currencies:manage")) {
      return NextResponse.json(
        { error: "Permission currencies:manage requise." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = createExchangeRateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Paramètres de taux de change invalides.",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const createdRate = await updateGlobalExchangeRate(parsed.data, user);

    let recalculatedCount = 0;
    if (parsed.data.recalculateProducts) {
      const bulkResult = await recalculateAllProductsPricing(
        {
          onlyDraftAndReview: false,
          note: `Recalcul suite à mise à jour du taux ${parsed.data.baseCurrency} -> KMF (${createdRate.rate})`,
        },
        user
      );
      recalculatedCount = bulkResult.updatedCount;
    }

    return NextResponse.json(
      {
        data: {
          rate: createdRate,
          recalculatedCount,
        },
        message: parsed.data.recalculateProducts
          ? `Taux ${createdRate.baseCurrency} -> KMF mis à jour et ${recalculatedCount} produit(s) recalculé(s).`
          : `Taux ${createdRate.baseCurrency} -> KMF mis à jour avec succès.`,
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Impossible de mettre à jour le taux de change.",
      },
      { status: 500 }
    );
  }
}
