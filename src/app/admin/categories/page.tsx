import React from "react";
import { FolderTree } from "lucide-react";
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
import { SmartImage } from "@/components/shared/smart-image";
import { getCategoryVisual } from "@/lib/store-showcase";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  let categories: Array<{
    id: string;
    name: string;
    slug: string;
    description: string | null;
    imageUrl: string;
    defaultMarginPercent: string;
    isActive: boolean;
    productsCount: number;
  }> = [];

  try {
    const raw = await prisma.category.findMany({
      where: { tenantId: DEFAULT_TENANT_ID },
      include: { _count: { select: { products: true } } },
      orderBy: { name: "asc" },
    });
    categories = raw.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      imageUrl: c.imageUrl || getCategoryVisual(c.slug).image,
      defaultMarginPercent: c.defaultMarginPercent.toString(),
      isActive: c.isActive,
      productsCount: c._count.products,
    }));
  } catch {
    categories = [];
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-navy">
          Catégories & Marges par Catégorie
        </h1>
        <p className="text-sm text-slate-600">
          Configuration des catégories et de leurs taux de marge par défaut (Cosmétiques 50%, Beauté 45%, Accessoires 35%, Maison 30%, Électronique 25%).
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FolderTree className="h-5 w-5 text-brand-orange" />
            Catégories ABD-ECOM ({categories.length})
          </CardTitle>
          <CardDescription>
            Exécutez <code>npm run db:seed</code> pour initialiser les 5 catégories par défaut.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {categories.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
              Aucune catégorie en base. Lancez <code>npm run db:seed</code>.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[72px]">Visuel</TableHead>
                  <TableHead>Nom</TableHead>
                  <TableHead>Slug</TableHead>
                  <TableHead>Marge par défaut</TableHead>
                  <TableHead>Produits</TableHead>
                  <TableHead>Statut</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.map((cat) => {
                  const visual = getCategoryVisual(cat.slug);
                  return (
                    <TableRow key={cat.id}>
                      <TableCell>
                        <div className="relative h-11 w-14 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                          <SmartImage
                            src={cat.imageUrl}
                            fallbackSrc={visual.image}
                            alt={cat.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      </TableCell>
                      <TableCell className="font-semibold text-brand-navy">
                        {cat.name}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-slate-500">
                        {cat.slug}
                      </TableCell>
                      <TableCell>
                        <Badge variant="accent">
                          +{Number(cat.defaultMarginPercent).toFixed(0)} %
                        </Badge>
                      </TableCell>
                      <TableCell>{cat.productsCount}</TableCell>
                      <TableCell>
                        <Badge variant={cat.isActive ? "success" : "secondary"}>
                          {cat.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
