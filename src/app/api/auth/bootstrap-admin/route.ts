import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/permissions";

const bootstrapSchema = z.object({
  confirmSetup: z.literal(true),
});

/**
 * Endpoint d'initialisation du tout premier administrateur.
 * SÉCURITÉ : Ne fonctionne QUE s'il n'existe strictement AUCUN compte ADMIN en base.
 * Dès qu'un compte ADMIN existe, cet endpoint est définitivement verrouillé (403).
 */
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Vous devez être connecté pour initialiser l'administrateur." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = bootstrapSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Requête d'initialisation invalide." },
        { status: 400 }
      );
    }

    const existingAdminCount = await prisma.user.count({
      where: { role: "ADMIN" },
    });

    if (existingAdminCount > 0) {
      return NextResponse.json(
        {
          error:
            "Opération refusée : un administrateur existe déjà sur la plateforme ABD-ECOM.",
        },
        { status: 403 }
      );
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { role: "ADMIN" },
    });

    await prisma.auditLog.create({
      data: {
        tenantId: DEFAULT_TENANT_ID,
        actorId: updatedUser.id,
        actorEmail: updatedUser.email,
        action: "BOOTSTRAP_FIRST_ADMIN",
        entityType: "User",
        entityId: updatedUser.id,
        metadata: { previousRole: user.role, newRole: "ADMIN" },
      },
    });

    return NextResponse.json({
      success: true,
      message: "Compte promu Administrateur principal ABD-ECOM avec succès.",
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erreur serveur lors de l'initialisation.",
      },
      { status: 500 }
    );
  }
}
