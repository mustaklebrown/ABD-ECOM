import React from "react";
import { Users } from "lucide-react";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import { formatDateFr } from "@/lib/utils";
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

export default async function AdminCustomersPage() {
  let users: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    phone: string | null;
    isActive: boolean;
    createdAt: Date;
    ordersCount: number;
  }> = [];

  try {
    const raw = await prisma.user.findMany({
      where: { tenantId: DEFAULT_TENANT_ID },
      include: { _count: { select: { orders: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    users = raw.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      phone: u.phone,
      isActive: u.isActive,
      createdAt: u.createdAt,
      ordersCount: u._count.orders,
    }));
  } catch {
    users = [];
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-navy">
          Clients & Comptes Utilisateurs ABD-ECOM
        </h1>
        <p className="text-sm text-slate-600">
          Gestion des comptes clients (CUSTOMER) et membres de l&apos;équipe (STAFF, ADMIN).
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-brand-navy" />
            Utilisateurs inscrits ({users.length})
          </CardTitle>
          <CardDescription>
            Contrôle des rôles RBAC via Better Auth & Prisma
          </CardDescription>
        </CardHeader>
        <CardContent>
          {users.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
              Aucun utilisateur trouvé.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nom</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Rôle</TableHead>
                  <TableHead>Téléphone</TableHead>
                  <TableHead>Commandes</TableHead>
                  <TableHead>Inscription</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-semibold">{u.name}</TableCell>
                    <TableCell className="text-xs text-slate-600">
                      {u.email}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          u.role === "ADMIN"
                            ? "accent"
                            : u.role === "STAFF"
                            ? "default"
                            : "secondary"
                        }
                      >
                        {u.role}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs">{u.phone || "—"}</TableCell>
                    <TableCell className="font-semibold">
                      {u.ordersCount}
                    </TableCell>
                    <TableCell className="text-xs text-slate-500">
                      {formatDateFr(u.createdAt)}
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
