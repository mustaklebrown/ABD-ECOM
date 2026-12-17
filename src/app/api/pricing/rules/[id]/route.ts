import { NextResponse } from "next/server";
import { getCurrentUser, hasPermission } from "@/lib/permissions";
import { deletePricingRule } from "@/modules/pricing/pricing.service";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || !hasPermission(user.role, "pricing:manage")) {
      return NextResponse.json(
        { error: "Permission pricing:manage requise." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const result = await deletePricingRule(id, user);
    return NextResponse.json({ data: result });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Impossible de supprimer la règle de tarification.",
      },
      { status: 400 }
    );
  }
}
