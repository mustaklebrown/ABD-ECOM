import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/permissions";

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
    const parsed = z.object({ isActive: z.boolean() }).safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides." }, { status: 400 });
    }

    const updated = await prisma.coupon.update({
      where: { id, tenantId: user.tenantId || DEFAULT_TENANT_ID },
      data: { isActive: parsed.data.isActive },
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "STAFF")) {
      return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
    }

    const { id } = await context.params;
    await prisma.coupon.delete({
      where: { id, tenantId: user.tenantId || DEFAULT_TENANT_ID },
    });

    return NextResponse.json({ data: { deleted: true } });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Impossible de supprimer." },
      { status: 500 }
    );
  }
}
