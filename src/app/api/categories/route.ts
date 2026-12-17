import { NextResponse } from "next/server";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      where: { tenantId: DEFAULT_TENANT_ID, isActive: true },
      orderBy: { name: "asc" },
    });
    return NextResponse.json({ data: categories });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Impossible de charger les catégories.",
      },
      { status: 500 }
    );
  }
}
