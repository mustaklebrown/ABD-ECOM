import React from "react";
import Link from "next/link";
import { ArrowRight, FolderTree } from "lucide-react";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SmartImage } from "@/components/shared/smart-image";
import { DEFAULT_CATEGORIES, getCategoryVisual } from "@/lib/store-showcase";

export const dynamic = "force-dynamic";

export default async function StoreCategoriesPage() {
  let categories: Array<{
    id: string;
    name: string;
    slug: string;
    description: string | null;
    imageUrl: string;
    defaultMarginPercent: string;
    productsCount: number;
  }> = [];

  try {
    const raw = await prisma.category.findMany({
      where: { tenantId: DEFAULT_TENANT_ID, isActive: true },
      include: {
        _count: {
          select: { products: { where: { status: "PUBLISHED" } } },
        },
      },
      orderBy: { name: "asc" },
    });

    if (raw.length > 0) {
      categories = raw.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        imageUrl: c.imageUrl || getCategoryVisual(c.slug).image,
        defaultMarginPercent: c.defaultMarginPercent.toString(),
        productsCount: c._count.products,
      }));
    } else {
      categories = DEFAULT_CATEGORIES.map((c) => ({
        ...c,
        productsCount: 1,
      }));
    }
  } catch {
    categories = DEFAULT_CATEGORIES.map((c) => ({
      ...c,
      productsCount: 1,
    }));
  }

  return (
    <div className="container mx-auto px-4 py-10 space-y-8">
      <div>
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-orange mb-1">
          <FolderTree className="h-4 w-4" />
          Sourcing & Catalogues Spécialisés
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-brand-navy">
          Rayons & Catégories ABD-ECOM
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">
          Découvrez nos sélections directes d&apos;usines certifiées. Tous les prix affichés dans nos rayons sont garantis en <strong>Franc Comorien (KMF)</strong>, frais de douane et fret inclus.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => {
          const visual = getCategoryVisual(cat.slug);
          const IconComponent = visual.icon;
          const imageSrc = cat.imageUrl || visual.image;

          return (
            <Link
              key={cat.id}
              href={`/products?category=${cat.slug}`}
              className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs hover:border-brand-orange hover:shadow-xl transition-all flex flex-col justify-between"
            >
              <div>
                {/* Image de couverture du rayon */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                  <SmartImage
                    src={imageSrc}
                    fallbackSrc={visual.image}
                    alt={cat.name}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />

                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-lg shadow-md ${visual.iconBg}`}
                    >
                      <IconComponent className="h-4 w-4" />
                    </div>
                  </div>

                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                    <span className="rounded-full bg-white/95 backdrop-blur-xs px-2.5 py-0.5 text-[11px] font-bold text-brand-navy shadow-sm">
                      {visual.tag}
                    </span>
                    <Badge variant="accent" className="text-[10px]">
                      +{Number(cat.defaultMarginPercent).toFixed(0)}% marge
                    </Badge>
                  </div>
                </div>

                {/* Contenu textuel */}
                <CardHeader className="pb-2 pt-4">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-xl font-bold text-brand-navy group-hover:text-brand-orange transition-colors">
                      {cat.name}
                    </CardTitle>
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      {cat.productsCount} produit(s)
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                    {cat.description || "Gamme de produits importés avec livraison garantie aux Comores."}
                  </p>
                </CardContent>
              </div>

              <div className="px-6 pb-4 pt-2 flex items-center justify-between text-xs font-semibold text-brand-navy group-hover:text-brand-orange border-t border-slate-100">
                <span>Voir les articles du rayon</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}