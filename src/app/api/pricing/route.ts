import { NextResponse } from "next/server";
import { DEFAULT_TENANT_ID } from "@/lib/prisma";
import { getCurrentUser, hasPermission } from "@/lib/permissions";
import { calculateProductPricingKmf } from "@/modules/pricing/pricing-engine";
import {
  applyProductPricingSchema,
  bulkRecalculatePricingSchema,
  pricingSimulationInputSchema,
  upsertPricingRuleSchema,
} from "@/modules/pricing/pricing.schema";
import {
  applyPricingToProduct,
  getPricingOverview,
  recalculateAllProductsPricing,
  upsertPricingRule,
} from "@/modules/pricing/pricing.service";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || !hasPermission(user.role, "pricing:view")) {
      return NextResponse.json(
        { error: "Accès non autorisé au moteur de tarification." },
        { status: 403 }
      );
    }

    const overview = await getPricingOverview(
      user.tenantId || DEFAULT_TENANT_ID
    );
    return NextResponse.json({ data: overview });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors du chargement des données de tarification.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentification requise." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const action = body?.action || "SIMULATE";

    // 1. Simulation sans écriture en base
    if (action === "SIMULATE") {
      if (!hasPermission(user.role, "pricing:view")) {
        return NextResponse.json(
          { error: "Permission pricing:view requise." },
          { status: 403 }
        );
      }

      const parsed = pricingSimulationInputSchema.safeParse(
        body.payload ?? body
      );
      if (!parsed.success) {
        return NextResponse.json(
          {
            error:
              parsed.error.issues[0]?.message ||
              "Paramètres de simulation invalides.",
            details: parsed.error.flatten(),
          },
          { status: 400 }
        );
      }

      const calculation = calculateProductPricingKmf(parsed.data);
      return NextResponse.json({ data: calculation });
    }

    // Toutes les actions d'écriture nécessitent pricing:manage (ADMIN)
    if (!hasPermission(user.role, "pricing:manage")) {
      return NextResponse.json(
        {
          error:
            "Permission pricing:manage requise (réservée à l'administrateur).",
        },
        { status: 403 }
      );
    }

    // 2. Créer ou modifier une règle de tarification
    if (action === "UPSERT_RULE") {
      const parsed = upsertPricingRuleSchema.safeParse(body.payload ?? body);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error:
              parsed.error.issues[0]?.message ||
              "Règle de tarification invalide.",
            details: parsed.error.flatten(),
          },
          { status: 400 }
        );
      }

      const rule = await upsertPricingRule(parsed.data, user);
      return NextResponse.json({
        data: rule,
        message: "Règle de tarification enregistrée avec succès.",
      });
    }

    // 3. Appliquer un calcul précis (et option promo) sur un produit + créer PricingSnapshot
    if (action === "APPLY_PRODUCT") {
      const parsed = applyProductPricingSchema.safeParse(body.payload ?? body);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error:
              parsed.error.issues[0]?.message ||
              "Paramètres de tarification produit invalides.",
            details: parsed.error.flatten(),
          },
          { status: 400 }
        );
      }

      const result = await applyPricingToProduct(parsed.data, user);
      return NextResponse.json({
        data: result,
        message:
          "Prix KMF mis à jour et snapshot financier enregistré dans l'historique.",
      });
    }

    // 4. Recalcul automatique sur demande en masse
    if (action === "BULK_RECALCULATE") {
      const parsed = bulkRecalculatePricingSchema.safeParse(
        body.payload ?? body
      );
      if (!parsed.success) {
        return NextResponse.json(
          {
            error:
              parsed.error.issues[0]?.message ||
              "Paramètres de recalcul global invalides.",
          },
          { status: 400 }
        );
      }

      const result = await recalculateAllProductsPricing(parsed.data, user);
      return NextResponse.json({
        data: result,
        message: `${result.updatedCount} produit(s) recalculé(s) avec succès en KMF.`,
      });
    }

    return NextResponse.json(
      { error: "Action de tarification non reconnue." },
      { status: 400 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors du traitement de la tarification.",
      },
      { status: 500 }
    );
  }
}
