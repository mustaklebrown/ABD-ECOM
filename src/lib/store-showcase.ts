import {
  Sparkles,
  Smartphone,
  Watch,
  Home as HomeIcon,
  HeartHandshake,
} from "lucide-react";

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
    shortDescription:
      "Montre connectée étanche IP68, écran AMOLED haute définition, suivi santé et autonomie 7 jours.",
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
    shortDescription:
      "Sérum hydratant concentré anti-âge et éclat instantané. Flacon pipette en verre ambré.",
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
    shortDescription:
      "Sac à main élégant en cuir véritable finition grainée avec ferrures dorées et bandoulière amovible.",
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
    shortDescription:
      "Diffuseur d'huiles essentielles silencieux avec brumisation continue, anneau lumineux LED chaud et design céramique.",
    sellingPriceKmf: "11500",
    promoPriceKmf: null,
    isPromoActive: false,
    stockQuantity: 12,
    categoryName: "Maison",
    primaryImageUrl: "/images/products/diffuseur-arome.jpg",
  },
];
