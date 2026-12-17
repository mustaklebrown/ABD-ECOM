import React from "react";
import Link from "next/link";
import {
  ShoppingBag,
  ShieldCheck,
  Truck,
  Coins,
  ArrowRight,
  Package,
  Globe2,
  Plane,
  Ship,
  CheckCircle2,
  Sparkles,
  Smartphone,
  Watch,
  Home as HomeIcon,
  HeartHandshake,
  BadgePercent,
  MapPin,
} from "lucide-react";
import { prisma, DEFAULT_TENANT_ID } from "@/lib/prisma";
import { formatKmf } from "@/lib/currency";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SmartImage } from "@/components/shared/smart-image";
import { PRODUCT_IMAGE_PLACEHOLDER } from "@/lib/image-url";

export const dynamic = "force-dynamic";

export interface CategoryCardData {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string;
  defaultMarginPercent: string;
}

export interface ProductCardData {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  sellingPriceKmf: string;
  promoPriceKmf: string | null;
  isPromoActive: boolean;
  stockQuantity: number;
  categoryName: string | null;
  primaryImageUrl: string;
}

export function getCategoryVisual(slug: string) {
  const normalized = slug.toLowerCase();
  if (normalized.includes("electr")) {
    return {
      icon: Smartphone,
      gradient: "from-blue-600/15 via-indigo-500/10 to-slate-900/5",
      iconBg: "bg-blue-600 text-white",
      tag: "High-Tech & Gadgets",
      image: "/images/categories/electronique.jpg",
    };
  }
  if (normalized.includes("cosmet")) {
    return {
      icon: Sparkles,
      gradient: "from-rose-500/15 via-orange-400/10 to-amber-500/5",
      iconBg: "bg-rose-600 text-white",
      tag: "Soins & Maquillage",
      image: "/images/categories/cosmetiques.jpg",
    };
  }
  if (normalized.includes("beaut")) {
    return {
      icon: HeartHandshake,
      gradient: "from-purple-600/15 via-pink-500/10 to-rose-500/5",
      iconBg: "bg-purple-600 text-white",
      tag: "Parfums & Bien-être",
      image: "/images/categories/beaute.jpg",
    };
  }
  if (normalized.includes("access")) {
    return {
      icon: Watch,
      gradient: "from-amber-500/20 via-orange-500/10 to-yellow-500/5",
      iconBg: "bg-brand-orange text-white",
      tag: "Mode & Montres",
      image: "/images/categories/accessoires.jpg",
    };
  }
  return {
    icon: HomeIcon,
    gradient: "from-emerald-600/15 via-teal-500/10 to-cyan-500/5",
    iconBg: "bg-emerald-600 text-white",
    tag: "Maison & Équipement",
    image: "/images/categories/maison.jpg",
  };
}

export const DEFAULT_CATEGORIES: CategoryCardData[] = [
  {
    id: "cat-cosmetiques",
    name: "Cosmétiques",
    slug: "cosmetiques",
    description: "Soins du visage, crèmes, sérums et maquillage certifiés.",
    imageUrl: "/images/categories/cosmetiques.jpg",
    defaultMarginPercent: "50",
  },
  {
    id: "cat-beaute",
    name: "Beauté",
    slug: "beaute",
    description: "Parfums haut de gamme, soins capillaires et bien-être.",
    imageUrl: "/images/categories/beaute.jpg",
    defaultMarginPercent: "45",
  },
  {
    id: "cat-accessoires",
    name: "Accessoires",
    slug: "accessoires",
    description: "Montres connectées, maroquinerie italienne et lunettes.",
    imageUrl: "/images/categories/accessoires.jpg",
    defaultMarginPercent: "35",
  },
  {
    id: "cat-maison",
    name: "Maison",
    slug: "maison",
    description: "Décoration contemporaine, diffuseurs et confort domestique.",
    imageUrl: "/images/categories/maison.jpg",
    defaultMarginPercent: "30",
  },
  {
    id: "cat-electronique",
    name: "Électronique",
    slug: "electronique",
    description: "Smartphones, écouteurs sans fil, chargeurs et gadgets.",
    imageUrl: "/images/categories/electronique.jpg",
    defaultMarginPercent: "25",
  },
];

export const SHOWCASE_PRODUCTS: ProductCardData[] = [
  {
    id: "prod-smartwatch",
    name: "Smartwatch Ultra Titanium S9 AMOLED",
    slug: "smartwatch-ultra-titanium-s9",
    shortDescription: "Montre connectée étanche IP68, écran AMOLED haute définition, suivi santé et autonomie 7 jours.",
    sellingPriceKmf: "18500",
    promoPriceKmf: "16500",
    isPromoActive: true,
    stockQuantity: 15,
    categoryName: "Électronique",
    primaryImageUrl: "/images/products/smartwatch-ultra.jpg",
  },
  {
    id: "prod-serum",
    name: "Sérum Visage Acide Hyaluronique Pure 30ml",
    slug: "serum-acide-hyaluronique-pure-30ml",
    shortDescription: "Sérum hydratant concentré anti-âge et éclat instantané. Flacon pipette en verre ambré.",
    sellingPriceKmf: "8500",
    promoPriceKmf: null,
    isPromoActive: false,
    stockQuantity: 24,
    categoryName: "Cosmétiques",
    primaryImageUrl: "/images/products/serum-visage.jpg",
  },
  {
    id: "prod-sac",
    name: "Sac à Main Cabas Cuir Grainé Cognac",
    slug: "sac-a-main-cabas-cuir-graine-cognac",
    shortDescription: "Sac à main élégant en cuir véritable finition grainée avec ferrures dorées et bandoulière amovible.",
    sellingPriceKmf: "24500",
    promoPriceKmf: "22000",
    isPromoActive: true,
    stockQuantity: 8,
    categoryName: "Accessoires",
    primaryImageUrl: "/images/products/sac-cuir.jpg",
  },
  {
    id: "prod-diffuseur",
    name: "Diffuseur Ultrasonique Aromathérapie & LED",
    slug: "diffuseur-ultrasonique-aromatherapie-led",
    shortDescription: "Diffuseur d'huiles essentielles silencieux avec brumisation continue, anneau lumineux LED chaud et design céramique.",
    sellingPriceKmf: "11500",
    promoPriceKmf: null,
    isPromoActive: false,
    stockQuantity: 12,
    categoryName: "Maison",
    primaryImageUrl: "/images/products/diffuseur-arome.jpg",
  },
];

export default async function StoreHomePage() {
  let publishedProducts: ProductCardData[] = [];
  let categories: CategoryCardData[] = [];

  try {
    const [prodsRaw, catsRaw] = await Promise.all([
      prisma.product.findMany({
        where: {
          tenantId: DEFAULT_TENANT_ID,
          status: "PUBLISHED",
        },
        include: {
          category: { select: { name: true } },
          images: {
            orderBy: [{ isPrimary: "desc" }, { position: "asc" }],
            take: 1,
          },
        },
        orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
        take: 12,
      }),
      prisma.category.findMany({
        where: {
          tenantId: DEFAULT_TENANT_ID,
          isActive: true,
        },
        orderBy: { name: "asc" },
      }),
    ]);

    if (catsRaw.length > 0) {
      categories = catsRaw.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        imageUrl: c.imageUrl || getCategoryVisual(c.slug).image,
        defaultMarginPercent: c.defaultMarginPercent.toString(),
      }));
    } else {
      categories = DEFAULT_CATEGORIES;
    }

    if (prodsRaw.length > 0) {
      publishedProducts = prodsRaw.map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        shortDescription: p.shortDescription,
        sellingPriceKmf: p.sellingPriceKmf.toString(),
        promoPriceKmf: p.promoPriceKmf ? p.promoPriceKmf.toString() : null,
        isPromoActive: p.isPromoActive,
        stockQuantity: p.stockQuantity,
        categoryName: p.category?.name ?? null,
        primaryImageUrl: p.images[0]?.url || PRODUCT_IMAGE_PLACEHOLDER,
      }));
    } else {
      publishedProducts = SHOWCASE_PRODUCTS;
    }
  } catch {
    categories = DEFAULT_CATEGORIES;
    publishedProducts = SHOWCASE_PRODUCTS;
  }

  return (
    <div className="space-y-20 pb-20">
      {/* =====================================================================
          HERO SECTION : ILLUSTRATION VISUELLE DU PONT ALIBABA -> COMORES (KMF)
      ===================================================================== */}
      <section className="relative overflow-hidden bg-brand-cosmic text-white pt-12 pb-20 lg:py-24 border-b border-[#FF7A00]/25">
        {/* Éléments graphiques de fond inspirés de l'arc lumineux du logo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute -top-28 -left-28 h-96 w-96 rounded-full bg-[#FF7A00]/20 blur-3xl" />
          <div className="absolute top-1/3 right-0 h-[28rem] w-[28rem] rounded-full bg-[#FFB703]/10 blur-3xl" />
          <div className="absolute -bottom-32 left-1/3 h-80 w-80 rounded-full bg-blue-500/15 blur-3xl" />
          <svg
            className="absolute inset-0 h-full w-full opacity-[0.04]"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <pattern
                id="hero-grid"
                width="40"
                height="40"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 40 0 L 0 0 0 40"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#hero-grid)" />
          </svg>
        </div>

        <div className="container relative z-10 mx-auto px-4 grid gap-12 lg:grid-cols-12 items-center">
          {/* Colonne Gauche : Proposition de Valeur */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-3.5 py-1.5 text-xs font-semibold text-orange-300">
              <Globe2 className="h-3.5 w-3.5 text-brand-orange" />
              <span>Sourcing Direct Alibaba</span>
              <span className="text-slate-500">•</span>
              <span>Union des Comores (KMF)</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.15]">
              La puissance du sourcing{" "}
              <span className="text-brand-gradient">Alibaba</span>, livrée chez
              vous en{" "}
              <span className="underline decoration-[#FFB703]/80 decoration-wavy underline-offset-8">
                Franc Comorien
              </span>
              .
            </h1>

            <p className="text-slate-300 text-base sm:text-lg leading-relaxed max-w-xl">
              <strong>ABD-ECOM</strong> connecte directement les meilleures
              usines internationales aux consommateurs de{" "}
              <strong>Grande Comore, Anjouan et Mohéli</strong>. Nos prix en{" "}
              <strong>KMF</strong> incluent déjà le fret, le dédouanement et la
              remise en main propre.
            </p>

            {/* Points forts rapides avec icônes */}
            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="flex items-center gap-2 text-brand-orange font-bold text-sm">
                  <Ship className="h-4 w-4 shrink-0" />
                  <span>Import Direct</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Usines vérifiées
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                  <Coins className="h-4 w-4 shrink-0" />
                  <span>100% en KMF</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Douane & fret inclus
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="flex items-center gap-2 text-sky-400 font-bold text-sm">
                  <Truck className="h-4 w-4 shrink-0" />
                  <span>3 Îles Livrées</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Cash on Delivery
                </p>
              </div>
            </div>

            {/* Boutons d'action */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Button
                asChild
                variant="accent"
                size="lg"
                className="shadow-lg shadow-orange-500/25"
              >
                <Link href="/products">
                  <ShoppingBag className="h-5 w-5" />
                  Explorer le Catalogue KMF
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="border-slate-700 bg-slate-800/80 text-white hover:bg-slate-800 hover:text-white"
              >
                <Link href="/admin/imports">
                  Importer un produit Alibaba
                  <ArrowRight className="h-4 w-4 text-brand-orange" />
                </Link>
              </Button>
            </div>
          </div>

          {/* Colonne Droite : Illustration Visuelle 3D + Pipeline ABD-ECOM */}
          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-3xl border border-slate-700/80 bg-slate-900 shadow-2xl">
              {/* Image d'accueil */}
              <div className="relative aspect-[16/10] w-full overflow-hidden">
                <SmartImage
                  src="/images/hero-abd-ecom.jpg"
                  alt="ABD-ECOM — Importation directe Alibaba vers l'Union des Comores en KMF"
                  priority
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-brand-navy via-brand-navy/35 to-transparent" />

                <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 rounded-full bg-[#050D26]/90 backdrop-blur-md border border-[#FF7A00]/45 px-2.5 py-1 shadow-lg">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/logo-abd-ecom.jpg"
                      alt="ABD-ECOM"
                      className="h-6 w-6 rounded-full object-cover"
                    />
                    <span className="text-[11px] font-bold text-white pr-1">
                      ABD-<span className="text-[#FF9E1B]">ECOM</span> • Comores
                    </span>
                  </div>
                  <Badge variant="success" className="shadow-md">
                    Pipeline Automatisé KMF
                  </Badge>
                </div>
              </div>

              {/* Bandeau explicatif en 3 étapes sous l'illustration */}
              <div className="grid grid-cols-3 gap-2.5 p-4 bg-slate-900/95 border-t border-slate-800">
                <div className="rounded-xl bg-slate-800/80 border border-slate-700/70 p-3">
                  <div className="flex items-center gap-1.5 text-brand-orange text-[11px] font-bold">
                    <Globe2 className="h-3.5 w-3.5 shrink-0" />
                    <span>1. Sourcing</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1">
                    Import URL Alibaba
                  </p>
                </div>

                <div className="rounded-xl bg-slate-800/80 border border-slate-700/70 p-3">
                  <div className="flex items-center gap-1.5 text-sky-400 text-[11px] font-bold">
                    <Plane className="h-3.5 w-3.5 shrink-0" />
                    <span>2. Fret & Calcul</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1">
                    Douane + Taux KMF
                  </p>
                </div>

                <div className="rounded-xl bg-emerald-950/60 border border-emerald-500/30 p-3">
                  <div className="flex items-center gap-1.5 text-emerald-400 text-[11px] font-bold">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>3. Livré Comores</span>
                  </div>
                  <p className="text-[11px] text-slate-200 mt-1">
                    Prix net KMF • Cash
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION VISUELLE : COMMENT FONCTIONNE LA PLATEFORME ABD-ECOM ?
      ===================================================================== */}
      <section className="container mx-auto px-4">
        <div className="text-center max-w-2xl mx-auto space-y-2 mb-10">
          <Badge variant="accent" className="px-3 py-1">
            Écosystème E-Commerce & Importation
          </Badge>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-navy">
            Une plateforme pensée pour les réalités de l&apos;Union des Comores
          </h2>
          <p className="text-sm text-slate-600">
            De la sélection chez le fabricant international jusqu&apos;à la
            remise en main propre en Franc Comorien.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="relative overflow-hidden border-slate-200/90 hover:shadow-md transition-all">
            <CardHeader className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-navy text-brand-orange shadow-xs">
                  <Globe2 className="h-6 w-6" />
                </div>
                <span className="text-2xl font-black text-slate-200">01</span>
              </div>
              <CardTitle className="text-base text-brand-navy">
                Sourcing Direct Usine
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-slate-600 leading-relaxed">
              Nos équipes sélectionnent et importent les meilleurs articles sur{" "}
              <strong>Alibaba</strong> auprès de fournisseurs vérifiés avec
              contrôle qualité avant expédition.
            </CardContent>
          </Card>

          <Card className="relative overflow-hidden border-slate-200/90 hover:shadow-md transition-all">
            <CardHeader className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-orange text-white shadow-xs">
                  <Ship className="h-6 w-6" />
                </div>
                <span className="text-2xl font-black text-slate-200">02</span>
              </div>
              <CardTitle className="text-base text-brand-navy">
                Fret & Dédouanement Gérés
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-slate-600 leading-relaxed">
              Plus besoin de gérer le transit maritime/aérien ni les formalités
              douanières à Moroni ou Mutsamudu : <strong>ABD-ECOM</strong> s&apos;occupe de toute la logistique.
            </CardContent>
          </Card>

          <Card className="relative overflow-hidden border-slate-200/90 hover:shadow-md transition-all">
            <CardHeader className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-xs">
                  <Coins className="h-6 w-6" />
                </div>
                <span className="text-2xl font-black text-slate-200">03</span>
              </div>
              <CardTitle className="text-base text-brand-navy">
                Juste Prix Calculé en KMF
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-slate-600 leading-relaxed">
              Grâce à notre moteur financier <strong>Decimal.js</strong>, chaque
              produit affiche un tarif net et arrondi en{" "}
              <strong>Franc Comorien (KMF)</strong>, sans frais cachés.
            </CardContent>
          </Card>

          <Card className="relative overflow-hidden border-slate-200/90 hover:shadow-md transition-all">
            <CardHeader className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-xs">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <span className="text-2xl font-black text-slate-200">04</span>
              </div>
              <CardTitle className="text-base text-brand-navy">
                Paiement à la Livraison
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-slate-600 leading-relaxed">
              Commandez en ligne avec votre numéro de téléphone comorien et
              réglez en espèces (<strong>Cash on Delivery</strong>) à la
              réception de votre colis.
            </CardContent>
          </Card>
        </div>
      </section>

      {/* =====================================================================
          CATÉGORIES AVEC PHOTOGRAPHIES PROFESSIONNELLES & ICÔNES
      ===================================================================== */}
      <section className="container mx-auto px-4 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-brand-orange">
              Univers & Rayons
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-navy mt-0.5">
              Nos Catégories d&apos;Importation
            </h2>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/categories">
              Voir toutes les catégories
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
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
                  {/* Image de la catégorie avec overlay et icône */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                    <SmartImage
                      src={imageSrc}
                      fallbackSrc={visual.image}
                      alt={cat.name}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/20 to-transparent" />
                    
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-lg shadow-md ${visual.iconBg}`}
                      >
                        <IconComponent className="h-4 w-4" />
                      </div>
                    </div>

                    <span className="absolute bottom-2.5 left-3 rounded-full bg-white/95 backdrop-blur-xs px-2.5 py-0.5 text-[10px] font-bold text-brand-navy shadow-sm">
                      {visual.tag}
                    </span>
                  </div>

                  {/* Corps de la carte */}
                  <div className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <h3 className="text-base font-extrabold text-brand-navy group-hover:text-brand-orange transition-colors">
                        {cat.name}
                      </h3>
                      <span className="text-[11px] font-bold text-brand-orange">
                        +{Number(cat.defaultMarginPercent).toFixed(0)}%
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {cat.description || "Découvrir les articles importés de ce rayon."}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-1 flex items-center justify-between text-xs font-semibold text-brand-navy group-hover:text-brand-orange border-t border-slate-100 mt-2">
                  <span>Explorer le rayon</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* =====================================================================
          PRODUITS PUBLIÉS SUR ABD-ECOM STORE AVEC IMAGES HAUTE RÉSOLUTION
      ===================================================================== */}
      <section className="container mx-auto px-4 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-brand-orange">
              Catalogue Vérifié en KMF
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-navy mt-0.5">
              Nouveautés Importées & Publiées
            </h2>
          </div>
          <Button asChild variant="default" size="sm">
            <Link href="/products">
              Tout le catalogue
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {publishedProducts.map((product) => (
            <Card
              key={product.id}
              className="group overflow-hidden flex flex-col justify-between hover:border-brand-orange hover:shadow-lg transition-all"
            >
              <div>
                <div className="relative aspect-square w-full bg-white flex items-center justify-center overflow-hidden border-b border-slate-100">
                  <SmartImage
                    src={product.primaryImageUrl}
                    alt={product.name}
                    className="h-full w-full object-contain p-2 group-hover:scale-105 transition-transform duration-300"
                  />
                  {product.isPromoActive && (
                    <Badge
                      variant="accent"
                      className="absolute top-3 right-3 gap-1 shadow-sm"
                    >
                      <BadgePercent className="h-3 w-3" />
                      Promo
                    </Badge>
                  )}
                  {product.categoryName && (
                    <span className="absolute bottom-2.5 left-2.5 rounded-md bg-brand-navy/85 backdrop-blur-xs px-2 py-0.5 text-[10px] font-medium text-white">
                      {product.categoryName}
                    </span>
                  )}
                </div>

                <CardHeader className="pb-2 pt-3">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <Badge variant="success" className="w-fit text-[10px]">
                      En stock ({product.stockQuantity})
                    </Badge>
                    <span className="text-[10px] text-slate-400">Union des Comores</span>
                  </div>
                  <CardTitle className="text-base line-clamp-2 group-hover:text-brand-orange transition-colors">
                    {product.name}
                  </CardTitle>
                </CardHeader>

                <CardContent>
                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                    {product.shortDescription ||
                      "Produit importé et disponible à la livraison aux Comores."}
                  </p>
                </CardContent>
              </div>

              <CardFooter className="flex items-center justify-between border-t border-slate-100 pt-3 pb-3">
                <div>
                  <span className="text-[10px] uppercase text-slate-400 block font-semibold">
                    Prix TTC Comores
                  </span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-lg font-extrabold text-brand-navy">
                      {formatKmf(
                        product.isPromoActive && product.promoPriceKmf
                          ? product.promoPriceKmf
                          : product.sellingPriceKmf
                      )}
                    </span>
                    {product.isPromoActive && product.promoPriceKmf && (
                      <span className="text-xs text-slate-400 line-through">
                        {formatKmf(product.sellingPriceKmf)}
                      </span>
                    )}
                  </div>
                </div>
                <Button asChild size="sm" variant="accent">
                  <Link href={`/products/${product.slug}`}>
                    Commander
                  </Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </section>

      {/* =====================================================================
          COUVERTURE GÉOGRAPHIQUE : LES 3 ÎLES DE L'UNION DES COMORES
      ===================================================================== */}
      <section className="container mx-auto px-4">
        <div className="relative overflow-hidden rounded-3xl bg-brand-cosmic border border-[#FF7A00]/25 p-8 sm:p-12 text-white shadow-2xl">
          <div className="grid gap-8 lg:grid-cols-12 items-center">
            <div className="lg:col-span-5 space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-orange">
                <MapPin className="h-4 w-4" />
                Réseau de Distribution National
              </div>
              <h3 className="text-2xl sm:text-3xl font-extrabold">
                Livraison rapide sur les 3 îles de l&apos;Union des Comores
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Que vous soyez à Moroni, Mutsamudu ou Fomboni, vos commandes sont
                préparées, contrôlées et acheminées avec suivi en direct.
              </p>
            </div>

            <div className="lg:col-span-7 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-700/80 bg-slate-800/70 p-5 space-y-2">
                <Badge variant="accent">Ngazidja</Badge>
                <h4 className="font-bold text-base text-white">
                  Grande Comore
                </h4>
                <p className="text-xs text-slate-300">
                  Moroni & régions • Livraison à domicile ou point relais avec
                  paiement en KMF.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-700/80 bg-slate-800/70 p-5 space-y-2">
                <Badge variant="accent">Ndzuwani</Badge>
                <h4 className="font-bold text-base text-white">Anjouan</h4>
                <p className="text-xs text-slate-300">
                  Mutsamudu, Domoni & environs • Expédition inter-îles sécurisée
                  et suivie.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-700/80 bg-slate-800/70 p-5 space-y-2">
                <Badge variant="accent">Mwali</Badge>
                <h4 className="font-bold text-base text-white">Mohéli</h4>
                <p className="text-xs text-slate-300">
                  Fomboni & villages • Acheminement garanti au tarif affiché en
                  Franc Comorien.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}