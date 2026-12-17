import React from "react";
import { Truck } from "lucide-react";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

export default async function AdminSuppliersPage() {
  let suppliers: Array<{
    id: string;
    name: string;
    country: string;
    platform: string;
    email: string | null;
    phone: string | null;
    isVerified: boolean;
    productsCount: number;
  }> = [];

  try {
    const raw = await prisma.supplier.findMany({
      where: { tenantId: DEFAULT_TENANT_ID },
      include: { _count: { select: { products: true } } },
      orderBy: { name: "asc" },
    });
    suppliers = raw.map((s) => ({
      id: s.id,
      name: s.name,
      country: s.country,
      platform: s.platform,
      email: s.email,
      phone: s.phone,
      isVerified: s.isVerified,
      productsCount: s._count.products,
    }));
  } catch {
    suppliers = [];
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-navy">
          Gestion des Fournisseurs (Alibaba & Internationaux)
        </h1>
        <p className="text-sm text-slate-600">
          Répertoire des fournisseurs partenaires et suivi des produits associés.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Truck className="h-5 w-5 text-brand-orange" />
            Fournisseurs enregistrés ({suppliers.length})
          </CardTitle>
          <CardDescription>
            Table PostgreSQL <code>supplier</code>
          </CardDescription>
        </CardHeader>
        <CardContent>
          {suppliers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
              Aucun fournisseur enregistré pour le moment. Les fournisseurs seront automatiquement liés lors des imports Alibaba.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fournisseur</TableHead>
                  <TableHead>Pays</TableHead>
                  <TableHead>Plateforme</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Produits</TableHead>
                  <TableHead>Vérifié</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {suppliers.map((sup) => (
                  <TableRow key={sup.id}>
                    <TableCell className="font-semibold text-brand-navy">
                      {sup.name}
                    </TableCell>
                    <TableCell>{sup.country}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{sup.platform}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-slate-500">
                      {sup.email || sup.phone || "—"}
                    </TableCell>
                    <TableCell className="font-semibold">
                      {sup.productsCount}
                    </TableCell>
                    <TableCell>
                      <Badge variant={sup.isVerified ? "success" : "secondary"}>
                        {sup.isVerified ? "Vérifié" : "Standard"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
