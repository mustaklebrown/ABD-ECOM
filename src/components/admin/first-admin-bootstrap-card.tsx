"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Loader2, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function FirstAdminBootstrapCard({
  userEmail,
  userName,
}: {
  userEmail: string;
  userName: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handlePromoteFirstAdmin() {
    setLoading(true);
    try {
      const response = await fetch("/api/auth/bootstrap-admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmSetup: true }),
      });

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.error || "Impossible d'initialiser le rôle ADMIN.");
        return;
      }

      toast.success(
        "Votre compte est désormais Administrateur principal ABD-ECOM !"
      );
      router.refresh();
    } catch {
      toast.error("Erreur réseau lors de l'activation du compte ADMIN.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <Card className="max-w-lg w-full border-slate-200 shadow-lg">
        <CardHeader className="space-y-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-navy text-brand-orange">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <CardTitle className="text-xl font-bold text-brand-navy">
            Initialisation du Premier Administrateur ABD-ECOM
          </CardTitle>
          <CardDescription>
            Aucun compte <strong>ADMIN</strong> n&apos;existe encore dans votre base PostgreSQL.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-slate-600">
          <div className="rounded-xl bg-slate-100 p-4 space-y-1">
            <p>
              Utilisateur connecté : <strong>{userName}</strong>
            </p>
            <p>
              Email : <strong>{userEmail}</strong>
            </p>
            <p className="text-xs text-slate-500 pt-1">
              Conformément aux règles de sécurité, l&apos;inscription publique vous a attribué le rôle <code>CUSTOMER</code>. Comme il s&apos;agit du premier déploiement et qu&apos;aucun administrateur n&apos;existe, vous pouvez activer ce compte comme <strong>ADMIN</strong> principal.
            </p>
          </div>

          <Button
            onClick={handlePromoteFirstAdmin}
            disabled={loading}
            variant="accent"
            className="w-full"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Activation en cours...
              </>
            ) : (
              <>
                Activer mon compte Administrateur ABD-ECOM
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
