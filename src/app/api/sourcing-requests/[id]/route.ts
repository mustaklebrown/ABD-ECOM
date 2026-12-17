import { NextResponse } from "next/server";
import { SourcingRequestStatus } from "@/generated/prisma/client";
import Decimal from "decimal.js";
import { z } from "zod";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/permissions";

const patchSchema = z.object({
  status: z.nativeEnum(SourcingRequestStatus).optional(),
  quotedPriceKmf: z.union([z.string(), z.number()]).nullable().optional(),
  adminNotes: z.string().trim().max(500).nullable().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "STAFF")) {
      return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides." }, { status: 400 });
    }

    const data: Record<string, unknown> = {};
    if (parsed.data.status !== undefined) data.status = parsed.data.status;
    if (parsed.data.adminNotes !== undefined) data.adminNotes = parsed.data.adminNotes;
    if (parsed.data.quotedPriceKmf !== undefined) {
      data.quotedPriceKmf =
        parsed.data.quotedPriceKmf !== null && parsed.data.quotedPriceKmf !== ""
          ? new Decimal(parsed.data.quotedPriceKmf).toFixed(2)
          : null;
    }

    const updated = await prisma.sourcingRequest.update({
      where: { id, tenantId: user.tenantId || DEFAULT_TENANT_ID },
      data,
    });

    return NextResponse.json({
      data: {
        id: updated.id,
        status: updated.status,
        quotedPriceKmf: updated.quotedPriceKmf?.toString() ?? null,
        adminNotes: updated.adminNotes,
      },
      message: `Demande #${updated.requestNumber} mise à jour.`,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur." },
      { status: 500 }
    );
  }
}
