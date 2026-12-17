import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import { getCurrentUser, hasPermission } from "@/lib/permissions";
import {
  cancelAlibabaImportJob,
  confirmAlibabaProductImport,
  startAlibabaProductExtraction,
} from "@/modules/importer/importer.service";
import {
  confirmAlibabaImportSchema,
  extractAlibabaUrlInputSchema,
} from "@/modules/importer/importer.schema";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || !hasPermission(user.role, "imports:manage")) {
      return NextResponse.json(
        { error: "Accès non autorisé. Permission imports:manage requise." },
        { status: 403 }
      );
    }

    const tenantId = user.tenantId || DEFAULT_TENANT_ID;

    const [jobs, categories, exchangeRates] = await Promise.all([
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
              id: true,
              name: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 25,
      }),
      prisma.category.findMany({
        where: { tenantId, isActive: true },
        select: {
          id: true,
          name: true,
          slug: true,
          defaultMarginPercent: true,
        },
        orderBy: { name: "asc" },
      }),
      prisma.exchangeRate.findMany({
        where: { tenantId, isActive: true },
        select: {
          baseCurrency: true,
          targetCurrency: true,
          rate: true,
        },
      }),
    ]);

    return NextResponse.json({
      data: {
        jobs,
        categories,
        exchangeRates,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Impossible de charger les données d'importation.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || !hasPermission(user.role, "imports:manage")) {
      return NextResponse.json(
        { error: "Accès refusé. Rôle ADMIN ou STAFF requis." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const action = body?.action || "EXTRACT";

    // ACTION 1 : EXTRACTION DEPUIS L'URL ALIBABA (Import Product)
    if (action === "EXTRACT") {
      const parsed = extractAlibabaUrlInputSchema.safeParse(body);
      if (!parsed.success) {
        const firstIssue =
          parsed.error.issues[0]?.message || "URL Alibaba invalide.";
        return NextResponse.json(
          {
            error: firstIssue,
            details: parsed.error.flatten(),
          },
          { status: 400 }
        );
      }

      const extractionResult = await startAlibabaProductExtraction(
        parsed.data,
        user
      );

      return NextResponse.json({
        data: extractionResult,
      });
    }

    // ACTION 2 : CONFIRMATION DE L'APERÇU & SAUVEGARDE EN DRAFT (Confirm Import)
    if (action === "CONFIRM") {
      const parsed = confirmAlibabaImportSchema.safeParse(body.payload ?? body);
      if (!parsed.success) {
        const firstIssue =
          parsed.error.issues[0]?.message ||
          "Veuillez vérifier les champs obligatoires de l'aperçu.";
        return NextResponse.json(
          {
            error: firstIssue,
            details: parsed.error.flatten(),
          },
          { status: 400 }
        );
      }

      const savedProduct = await confirmAlibabaProductImport(
        parsed.data,
        user
      );

      return NextResponse.json(
        {
          data: savedProduct,
          message:
            "Produit importé et enregistré avec succès en statut DRAFT dans ABD-ECOM.",
        },
        { status: 201 }
      );
    }

    // ACTION 3 : ANNULATION DE L'APERÇU (Cancel)
    if (action === "CANCEL") {
      const cancelSchema = z.object({
        importJobId: z.string().min(1),
      });
      const parsed = cancelSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ data: { cancelled: true } });
      }

      const result = await cancelAlibabaImportJob(
        parsed.data.importJobId,
        user
      );
      return NextResponse.json({ data: result });
    }

    return NextResponse.json(
      { error: "Action d'importation non reconnue." },
      { status: 400 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erreur serveur lors du traitement de l'importation Alibaba.",
      },
      { status: 500 }
    );
  }
}
