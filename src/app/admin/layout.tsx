import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { getCurrentUser, canAccessAdminSpace } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/admin/admin-shell";
import { FirstAdminBootstrapCard } from "@/components/admin/first-admin-bootstrap-card";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login?callbackUrl=/admin/dashboard");
  }

  if (!canAccessAdminSpace(user.role)) {
    // Vérifie s'il existe déjà au moins un compte ADMIN en base
    let adminCount = 1;
    try {
      adminCount = await prisma.user.count({ where: { role: "ADMIN" } });
    } catch {
      adminCount = 1;
    }

    if (adminCount === 0) {
      return (
        <FirstAdminBootstrapCard
          userEmail={user.email}
          userName={user.name}
        />
      );
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md w-full rounded-2xl border border-red-200 bg-white p-8 text-center shadow-md space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">
            Accès Administrateur Restreint
          </h1>
          <p className="text-sm text-slate-600">
            Votre compte (<strong>{user.email}</strong>) possède le rôle{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold">
              {user.role}
            </code>
            . Seuls les utilisateurs <strong>ADMIN</strong> et{" "}
            <strong>STAFF</strong> sont autorisés à accéder à{" "}
            <strong>ABD-ECOM Import Manager</strong>.
          </p>
          <div className="pt-2">
            <Button asChild variant="default">
              <Link href="/">
                <ArrowLeft className="h-4 w-4" />
                Retourner sur ABD-ECOM Store
              </Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return <AdminShell user={user}>{children}</AdminShell>;
}
