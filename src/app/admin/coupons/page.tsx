import React from "react";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import {
  AdminCouponsWorkspace,
  type AdminCouponDTO,
} from "@/components/admin/admin-coupons-workspace";

export const dynamic = "force-dynamic";

export default async function AdminCouponsPage() {
  let coupons: AdminCouponDTO[] = [];

  try {
    const raw = await prisma.coupon.findMany({
      where: { tenantId: DEFAULT_TENANT_ID },
      orderBy: { createdAt: "desc" },
    });
    coupons = raw.map((c) => ({
      id: c.id,
      code: c.code,
      description: c.description,
      discountType: c.discountType,
      discountValue: c.discountValue.toString(),
      minOrderKmf: c.minOrderKmf.toString(),
      maxUses: c.maxUses,
      usedCount: c.usedCount,
      isActive: c.isActive,
      expiresAt: c.expiresAt ? c.expiresAt.toISOString() : null,
    }));
  } catch {
    coupons = [];
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-brand-navy">
          Codes Promo &amp; Campagnes Marketing
        </h1>
        <p className="text-sm text-slate-600">
          Créez des remises en pourcentage ou montant fixe KMF pour dynamiser vos ventes aux Comores.
        </p>
      </div>

      <AdminCouponsWorkspace initialCoupons={coupons} />
    </div>
  );
}
