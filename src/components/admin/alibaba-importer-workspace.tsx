"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DownloadCloud,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Plus,
  Trash2,
  ExternalLink,
  Calculator,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Image as ImageIcon,
  Layers,
  Building2,
  RotateCcw,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { SmartImage } from "@/components/shared/smart-image";
import { BookmarkletInstallCard } from "@/components/admin/bookmarklet-install-card";
import { decodeBookmarkletPayload } from "@/lib/bookmarklet";
import { normalizeDisplayImageUrl } from "@/lib/image-url";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { calculateProductPricingKmf } from "@/modules/pricing/pricing-engine";
import { formatKmf } from "@/lib/currency";
import { formatDateTimeFr } from "@/lib/utils";
import type { SupportedCurrency } from "@/types";
import type { ImportedVariantInput } from "@/modules/importer/importer.schema";

export interface CategoryOption {
  id: string;
  name: string;
  slug: string;
  defaultMarginPercent: string;
}

export interface ExchangeRateOption {
  baseCurrency: string;
  targetCurrency: string;
  rate: string;
}

export interface ImportJobHistoryItem {
  id: string;
  sourceUrl: string;
  status: string;
  method: string;
  errorMessage: string | null;
  extractedData: Record<string, unknown> | null;
  productId: string | null;
  productName: string | null;
  productSlug: string | null;
  productStatus: string | null;
  sellingPriceKmf: string | null;
  supplierName: string | null;
  createdAt: string;
}

interface PreviewState {
  importJobId: string | null;
  status: "PENDING" | "PROCESSING" | "COMPLETED" | "NEEDS_MANUAL_INPUT" | "FAILED";
  method: string;
  statusMessage: string;
  missingFields: string[];
  sourceUrl: string;
  name: string;
  shortDescription: string;
  description: string;
  images: string[];
  supplierPrice: string;
  supplierCurrency: SupportedCurrency;
  moq: number;
  colors: string[];
  sizes: string[];
  variants: ImportedVariantInput[];
  supplierName: string;
  supplierCountry: string;
  categoryId: string;
  shippingCostKmf: string;
  customsDutyKmf: string;
  otherFeesKmf: string;
  stockQuantity: number;
  publishImmediately: boolean;
}

export function AlibabaImporterWorkspace({
  initialCategories,
  initialRates,
  initialJobs,
}: {
  initialCategories: CategoryOption[];
  initialRates: ExchangeRateOption[];
  initialJobs: ImportJobHistoryItem[];
}) {
  const router = useRouter();

  // Champ URL Alibaba & méthode d'adaptation
  const [alibabaUrl, setAlibabaUrl] = useState("");
  const [preferredMethod, setPreferredMethod] = useState<
    "AUTO" | "OFFICIAL_API" | "AUTHORIZED_EXTRACTOR" | "MANUAL"
  >("AUTO");
  const [isExtracting, setIsExtracting] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [showHtmlFallback, setShowHtmlFallback] = useState(false);
  const [providedHtml, setProvidedHtml] = useState("");

  // État d'aperçu actif
  const [preview, setPreview] = useState<PreviewState | null>(null);

  // Champs temporaires d'ajout (images, couleurs, tailles)
  const [newImageUrl, setNewImageUrl] = useState("");
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [newColor, setNewColor] = useState("");
  const [newSize, setNewSize] = useState("");

  // Produit nouvellement confirmé en DRAFT
  const [confirmedDraft, setConfirmedDraft] = useState<{
    productId: string;
    name: string;
    slug: string;
    status: string;
    sellingPriceKmf: string;
    images?: {
      cloudinaryEnabled: boolean;
      mirroredCount: number;
      failedCount: number;
      total: number;
    };
  } | null>(null);

  // Réception automatique 1-clic depuis le Bookmarklet ABD-ECOM (#abd_import=...)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const decoded = decodeBookmarkletPayload(window.location.hash);
    if (!decoded) return;

    const defaultCategoryId = initialCategories[0]?.id || "";
    setAlibabaUrl(decoded.sourceUrl);
    setConfirmedDraft(null);
    setPreview({
      importJobId: null,
      status:
        decoded.name && decoded.supplierPrice && decoded.images.length > 0
          ? "COMPLETED"
          : "NEEDS_MANUAL_INPUT",
      method: "AUTHORIZED_EXTRACTOR",
      statusMessage: `Fiche reçue en 1 clic via Bookmarklet ABD-ECOM (${decoded.images.length} image(s) HD, ${decoded.colors.length} couleur(s), ${decoded.sizes.length} taille(s)). Vérifiez la catégorie puis cliquez sur Confirm Import.`,
      missingFields: [
        ...(!decoded.name ? ["Nom du produit"] : []),
        ...(!decoded.supplierPrice ? ["Prix fournisseur"] : []),
        ...(!decoded.supplierName ? ["Nom du fournisseur"] : []),
        ...(decoded.images.length === 0 ? ["Images du produit"] : []),
      ],
      sourceUrl: decoded.sourceUrl,
      name: decoded.name,
      shortDescription: decoded.shortDescription,
      description: decoded.description,
      images: decoded.images,
      supplierPrice: decoded.supplierPrice || "0",
      supplierCurrency: decoded.supplierCurrency,
      moq: decoded.moq,
      colors: decoded.colors,
      sizes: decoded.sizes,
      variants: [],
      supplierName: decoded.supplierName,
      supplierCountry: decoded.supplierCountry || "Chine",
      categoryId: defaultCategoryId,
      shippingCostKmf: "2500",
      customsDutyKmf: "1000",
      otherFeesKmf: "500",
      stockQuantity: 10,
      publishImmediately: true,
    });

    // Nettoyer le hash de la barre d'adresse après lecture
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    toast.success(
      "⚡ Produit Alibaba chargé en 1 clic depuis votre navigateur ! Vérifiez et cliquez sur Confirm Import."
    );
  }, [initialCategories]);

  function getRateForCurrency(currency: SupportedCurrency): string {
    if (currency === "KMF") return "1";
    const found = initialRates.find((r) => r.baseCurrency === currency);
    if (found) return found.rate;
    const defaults: Record<SupportedCurrency, string> = {
      USD: "455",
      EUR: "491.96775",
      CNY: "63.5",
      KMF: "1",
    };
    return defaults[currency];
  }

  // Action 1 : Bouton "Import Product"
  async function handleImportProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!alibabaUrl.trim()) {
      toast.error("Veuillez saisir une URL de produit Alibaba.");
      return;
    }

    setIsExtracting(true);
    setConfirmedDraft(null);

    try {
      const response = await fetch("/api/imports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "EXTRACT",
          url: alibabaUrl.trim(),
          preferredMethod,
          providedHtml: providedHtml.trim() || undefined,
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        toast.error(
          payload.error ||
            "URL refusée par le validateur de sécurité Alibaba / SSRF."
        );
        return;
      }

      const data = payload.data;
      const defaultCategoryId = initialCategories[0]?.id || "";
      const extracted = data.preview;

      setPreview({
        importJobId: data.importJobId,
        status: data.status,
        method: data.method,
        statusMessage: data.message,
        missingFields: data.missingFields || [],
        sourceUrl: extracted.sourceUrl || alibabaUrl.trim(),
        name: extracted.name || "",
        shortDescription: extracted.shortDescription || "",
        description: extracted.description || "",
        images: Array.isArray(extracted.images) ? extracted.images : [],
        supplierPrice: extracted.supplierPrice || "0",
        supplierCurrency:
          (extracted.supplierCurrency as SupportedCurrency) || "USD",
        moq: Number(extracted.moq) > 0 ? Number(extracted.moq) : 1,
        colors: Array.isArray(extracted.colors) ? extracted.colors : [],
        sizes: Array.isArray(extracted.sizes) ? extracted.sizes : [],
        variants: Array.isArray(extracted.variants) ? extracted.variants : [],
        supplierName: extracted.supplierName || "",
        supplierCountry: extracted.supplierCountry || "Chine",
        categoryId: defaultCategoryId,
        shippingCostKmf: "2500",
        customsDutyKmf: "1000",
        otherFeesKmf: "500",
        stockQuantity: 10,
        publishImmediately: true,
      });

      if (data.status === "COMPLETED") {
        toast.success("Informations extraites avec succès ! Vérifiez l'aperçu.");
      } else if (data.status === "NEEDS_MANUAL_INPUT") {
        toast.info(
          "Aperçu initialisé en mode assisté (NEEDS_MANUAL_INPUT). Complétez les champs manquants avant de confirmer."
        );
      } else {
        toast.error(data.message || "Échec de l'extraction.");
      }

      router.refresh();
    } catch {
      toast.error(
        "Erreur réseau lors de la communication avec le serveur d'importation."
      );
    } finally {
      setIsExtracting(false);
    }
  }

  // Reprendre une tâche de l'historique dans l'aperçu
  function handleResumeJob(job: ImportJobHistoryItem) {
    const raw = (job.extractedData || {}) as Record<string, unknown>;
    const defaultCategoryId = initialCategories[0]?.id || "";

    setAlibabaUrl(job.sourceUrl);
    setConfirmedDraft(null);
    setPreview({
      importJobId: job.id,
      status: (job.status as PreviewState["status"]) || "NEEDS_MANUAL_INPUT",
      method: job.method,
      statusMessage:
        job.errorMessage ||
        "Reprise de la tâche d'importation pour vérification et sauvegarde en DRAFT.",
      missingFields: [],
      sourceUrl: job.sourceUrl,
      name: typeof raw.name === "string" ? raw.name : "",
      shortDescription:
        typeof raw.shortDescription === "string" ? raw.shortDescription : "",
      description:
        typeof raw.description === "string" ? raw.description : "",
      images: Array.isArray(raw.images) ? (raw.images as string[]) : [],
      supplierPrice:
        raw.supplierPrice !== undefined ? String(raw.supplierPrice) : "0",
      supplierCurrency:
        (raw.supplierCurrency as SupportedCurrency) || "USD",
      moq: Number(raw.moq) > 0 ? Number(raw.moq) : 1,
      colors: Array.isArray(raw.colors) ? (raw.colors as string[]) : [],
      sizes: Array.isArray(raw.sizes) ? (raw.sizes as string[]) : [],
      variants: Array.isArray(raw.variants)
        ? (raw.variants as ImportedVariantInput[])
        : [],
      supplierName:
        typeof raw.supplierName === "string" ? raw.supplierName : "",
      supplierCountry:
        typeof raw.supplierCountry === "string" ? raw.supplierCountry : "Chine",
      categoryId: defaultCategoryId,
      shippingCostKmf: "2500",
      customsDutyKmf: "1000",
      otherFeesKmf: "500",
      stockQuantity: 10,
      publishImmediately: true,
    });
    toast.info("Aperçu chargé depuis l'historique.");
  }

  // Action 2 : Bouton "Confirm Import"
  async function handleConfirmImport() {
    if (!preview) return;

    if (!preview.name.trim() || preview.name.trim().length < 2) {
      toast.error("Veuillez renseigner le nom du produit avant de confirmer.");
      return;
    }

    if (!preview.supplierName.trim() || preview.supplierName.trim().length < 2) {
      toast.error("Veuillez renseigner le nom du fournisseur Alibaba.");
      return;
    }

    if (
      preview.supplierPrice === "" ||
      Number.isNaN(Number(preview.supplierPrice)) ||
      Number(preview.supplierPrice) < 0
    ) {
      toast.error("Veuillez saisir un prix fournisseur valide.");
      return;
    }

    setIsConfirming(true);
    try {
      const rateToKmf = getRateForCurrency(preview.supplierCurrency);

      const response = await fetch("/api/imports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CONFIRM",
          payload: {
            importJobId: preview.importJobId,
            sourceUrl: preview.sourceUrl,
            name: preview.name.trim(),
            shortDescription: preview.shortDescription.trim() || null,
            description: preview.description.trim() || null,
            images: preview.images,
            supplierPrice: preview.supplierPrice,
            supplierCurrency: preview.supplierCurrency,
            exchangeRateToKmf: rateToKmf,
            moq: Number(preview.moq) || 1,
            colors: preview.colors,
            sizes: preview.sizes,
            variants: preview.variants,
            supplierName: preview.supplierName.trim(),
            supplierCountry: preview.supplierCountry.trim() || "Chine",
            categoryId: preview.categoryId || null,
            shippingCostKmf: preview.shippingCostKmf || "0",
            customsDutyKmf: preview.customsDutyKmf || "0",
            otherFeesKmf: preview.otherFeesKmf || "0",
            stockQuantity: Number(preview.stockQuantity) || 0,
            publishImmediately: preview.publishImmediately,
          },
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        toast.error(
          result.error || "Impossible d'enregistrer le produit en DRAFT."
        );
        return;
      }

      toast.success(
        preview.publishImmediately
          ? "Produit importé et publié automatiquement sur l'accueil ABD-ECOM !"
          : "Produit importé et sauvegardé comme DRAFT dans le catalogue ABD-ECOM !"
      );

      const imgReport = result.data?.images;
      if (imgReport && imgReport.total > 0) {
        if (!imgReport.cloudinaryEnabled) {
          toast.warning(
            "Cloudinary non configuré : les images restent hébergées chez Alibaba."
          );
        } else if (imgReport.failedCount > 0) {
          toast.warning(
            `${imgReport.mirroredCount}/${imgReport.total} image(s) copiée(s) sur Cloudinary. ${imgReport.failedCount} image(s) conservée(s) avec l'URL Alibaba.`
          );
        } else {
          toast.success(
            `${imgReport.mirroredCount} image(s) copiée(s) sur Cloudinary.`
          );
        }
      }

      setConfirmedDraft(result.data);
      setPreview(null);
      setAlibabaUrl("");
      router.refresh();
    } catch {
      toast.error("Erreur serveur lors de la confirmation de l'import.");
    } finally {
      setIsConfirming(false);
    }
  }

  // Action 3 : Bouton "Cancel"
  async function handleCancelImport() {
    if (!preview) return;
    setIsCancelling(true);
    try {
      if (preview.importJobId) {
        await fetch("/api/imports", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "CANCEL",
            importJobId: preview.importJobId,
          }),
        });
      }
      setPreview(null);
      toast.info("Importation annulée.");
      router.refresh();
    } catch {
      setPreview(null);
    } finally {
      setIsCancelling(false);
    }
  }

  // Ajout / suppression / upload Cloudinary d'images, couleurs et tailles dans l'aperçu
  function addImageToPreview() {
    if (!preview || !newImageUrl.trim()) return;
    const raw = newImageUrl.trim();
    if (
      /\.html?(\?|$)/i.test(raw) ||
      raw.toLowerCase().includes("/product-detail/")
    ) {
      toast.error(
        "Ceci est un lien de page produit (.html), pas une image. Faites clic droit sur la photo → « Copier l'adresse de l'image » ou utilisez « Fichier → Cloudinary »."
      );
      return;
    }
    const normalized = normalizeDisplayImageUrl(raw);
    if (!normalized) {
      toast.error("URL d'image invalide. Utilisez un lien d'image HTTPS valide.");
      return;
    }
    if (!preview.images.includes(normalized)) {
      setPreview({
        ...preview,
        images: [...preview.images, normalized],
      });
    }
    setNewImageUrl("");
  }

  async function handleUploadImageFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !preview) return;

    setIsUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/uploads", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();

      if (!res.ok || !json.data?.url) {
        toast.error(json.error || "Échec du téléversement de l'image.");
        return;
      }

      if (!preview.images.includes(json.data.url)) {
        setPreview({
          ...preview,
          images: [...preview.images, json.data.url],
        });
      }
      toast.success(
        json.data.storage === "CLOUDINARY"
          ? "Image envoyée sur Cloudinary et ajoutée à l'aperçu !"
          : "Image ajoutée à l'aperçu."
      );
    } catch {
      toast.error("Erreur réseau lors de l'envoi de l'image.");
    } finally {
      setIsUploadingImage(false);
    }
  }

  function setPrimaryImageInPreview(index: number) {
    if (!preview || index <= 0 || index >= preview.images.length) return;
    const next = [...preview.images];
    const [picked] = next.splice(index, 1);
    next.unshift(picked);
    setPreview({ ...preview, images: next });
  }

  function removeImageFromPreview(index: number) {
    if (!preview) return;
    setPreview({
      ...preview,
      images: preview.images.filter((_, i) => i !== index),
    });
  }

  function addColorToPreview() {
    if (!preview || !newColor.trim()) return;
    const val = newColor.trim();
    if (!preview.colors.includes(val)) {
      setPreview({ ...preview, colors: [...preview.colors, val] });
    }
    setNewColor("");
  }

  function addSizeToPreview() {
    if (!preview || !newSize.trim()) return;
    const val = newSize.trim();
    if (!preview.sizes.includes(val)) {
      setPreview({ ...preview, sizes: [...preview.sizes, val] });
    }
    setNewSize("");
  }

  // Calcul en temps réel du prix KMF dans l'aperçu
  const selectedCategory = initialCategories.find(
    (c) => c.id === preview?.categoryId
  );
  const currentMarginPercent = selectedCategory
    ? selectedCategory.defaultMarginPercent
    : "35";
  const currentExchangeRate = preview
    ? getRateForCurrency(preview.supplierCurrency)
    : "455";

  const livePricing = preview
    ? calculateProductPricingKmf({
        supplierPrice: preview.supplierPrice || "0",
        supplierCurrency: preview.supplierCurrency,
        exchangeRateToKmf: currentExchangeRate,
        shippingCostKmf: preview.shippingCostKmf || "0",
        customsDutyKmf: preview.customsDutyKmf || "0",
        otherFeesKmf: preview.otherFeesKmf || "0",
        strategy: selectedCategory ? "CATEGORY" : "PERCENTAGE",
        marginValue: currentMarginPercent,
        roundingMode: "NEAREST_100",
      })
    : null;

  return (
    <div className="space-y-8">
      {/* Bannière de confirmation après sauvegarde d'un produit DRAFT */}
      {confirmedDraft && (
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-5 text-emerald-950 shadow-xs">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <PackageCheck className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-base">
                    Produit importé avec succès : {confirmedDraft.name}
                  </h3>
                  <Badge variant="success">{confirmedDraft.status}</Badge>
                </div>
                <p className="text-xs text-emerald-800 mt-1">
                  Prix de vente initial calculé :{" "}
                  <strong>{formatKmf(confirmedDraft.sellingPriceKmf)}</strong> •
                  Slug : <code className="font-mono">{confirmedDraft.slug}</code>
                </p>
                {confirmedDraft.images && confirmedDraft.images.total > 0 && (
                  <p className="text-xs mt-1 flex items-center gap-1.5">
                    <ImageIcon className="h-3.5 w-3.5" />
                    {confirmedDraft.images.cloudinaryEnabled ? (
                      <span>
                        Images Cloudinary :{" "}
                        <strong>
                          {confirmedDraft.images.mirroredCount}/{confirmedDraft.images.total}
                        </strong>
                        {confirmedDraft.images.failedCount > 0 &&
                          ` (${confirmedDraft.images.failedCount} gardée(s) en URL Alibaba)`}
                      </span>
                    ) : (
                      <span className="text-amber-700">
                        Cloudinary non configuré : images servies depuis Alibaba (renseignez CLOUDINARY_* dans .env).
                      </span>
                    )}
                  </p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {confirmedDraft.status === "PUBLISHED" && (
                <>
                  <Button asChild variant="accent" size="sm">
                    <Link href={`/products/${confirmedDraft.slug}`} target="_blank">
                      Voir la fiche
                      <ExternalLink className="h-3.5 w-3.5 ml-1" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link href="/" target="_blank">
                      Voir sur l&apos;accueil
                    </Link>
                  </Button>
                </>
              )}
              <Button asChild variant="default" size="sm">
                <Link href="/admin/products">Voir dans le Catalogue</Link>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 0. BOOKMARKLET 1-CLIC PRODUIT GAGNANT ALIBABA -> ABD-ECOM */}
      <BookmarkletInstallCard />

      {/* 1. CARTE DE SAISIE URL ALIBABA & LANCEMENT D'IMPORTATION */}
      <Card className="border-slate-200/90 shadow-xs">
        <CardHeader className="border-b border-slate-100 bg-slate-50/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-navy text-brand-orange">
                <DownloadCloud className="h-5 w-5" />
              </div>
              <div>
                <CardTitle>Importer un Produit depuis Alibaba</CardTitle>
                <CardDescription>
                  Collez l&apos;URL HTTPS d&apos;une fiche produit Alibaba.com pour générer un aperçu et l&apos;enregistrer en statut DRAFT
                </CardDescription>
              </div>
            </div>
            <Badge variant="outline" className="gap-1.5 text-xs">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              Protection SSRF & Validation HTTPS actives
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="pt-6">
          <form onSubmit={handleImportProduct} className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-12">
              <div className="lg:col-span-7 space-y-1.5">
                <Label htmlFor="alibaba-url">Champ URL Alibaba (HTTPS)</Label>
                <Input
                  id="alibaba-url"
                  type="url"
                  placeholder="https://www.alibaba.com/product-detail/Wireless-Headphones-Bluetooth_1600987654321.html"
                  value={alibabaUrl}
                  onChange={(e) => setAlibabaUrl(e.target.value)}
                  disabled={isExtracting}
                  required
                />
              </div>

              <div className="lg:col-span-3 space-y-1.5">
                <Label htmlFor="adapter-method">Méthode AlibabaAdapter</Label>
                <select
                  id="adapter-method"
                  value={preferredMethod}
                  onChange={(e) =>
                    setPreferredMethod(
                      e.target.value as
                        | "AUTO"
                        | "OFFICIAL_API"
                        | "AUTHORIZED_EXTRACTOR"
                        | "MANUAL"
                    )
                  }
                  disabled={isExtracting}
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-navy"
                >
                  <option value="AUTO">Automatique (Recommandé)</option>
                  <option value="AUTHORIZED_EXTRACTOR">
                    Extraction Métadonnées Publiques
                  </option>
                  <option value="OFFICIAL_API">API Officielle Alibaba</option>
                  <option value="MANUAL">Saisie Manuelle Directe</option>
                </select>
              </div>

              <div className="lg:col-span-2 flex items-end">
                <Button
                  type="submit"
                  variant="accent"
                  className="w-full"
                  disabled={isExtracting}
                >
                  {isExtracting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Extraction...
                    </>
                  ) : (
                    <>
                      <DownloadCloud className="h-4 w-4" />
                      Import Product
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Option avancée : coller le code source HTML de la page Alibaba ouverte dans le navigateur */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-slate-600">
                  <strong>Extraction complète :</strong> nom, description, spécifications, galerie d&apos;images, prix, devise, MOQ, couleurs, tailles, variantes et fournisseur.
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs font-semibold text-brand-navy hover:text-brand-orange"
                  onClick={() => setShowHtmlFallback((v) => !v)}
                >
                  {showHtmlFallback
                    ? "Masquer le code source HTML"
                    : "Alibaba bloque la requête serveur ? Coller le HTML de la page"}
                </Button>
              </div>

              {showHtmlFallback && (
                <div className="space-y-2 pt-2 border-t border-slate-200">
                  <Label htmlFor="alibaba-html" className="text-xs text-slate-700">
                    Code source HTML de la page produit Alibaba (Optionnel : ouvrez le lien dans votre navigateur, faites{" "}
                    <kbd className="rounded bg-white border border-slate-300 px-1 py-0.5 font-mono text-[10px]">Ctrl+U</kbd>{" "}
                    puis{" "}
                    <kbd className="rounded bg-white border border-slate-300 px-1 py-0.5 font-mono text-[10px]">Ctrl+A</kbd>{" "}
                    et collez ici)
                  </Label>
                  <textarea
                    id="alibaba-html"
                    rows={4}
                    value={providedHtml}
                    onChange={(e) => setProvidedHtml(e.target.value)}
                    disabled={isExtracting}
                    placeholder="<!DOCTYPE html>... (Collez ici le code source de la page Alibaba pour extraire 100% des images, prix, MOQ, variantes, couleurs, tailles et fournisseur)"
                    className="w-full rounded-lg border border-slate-200 bg-white p-2.5 font-mono text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-navy"
                  />
                  {providedHtml.trim().length > 0 && (
                    <div className="flex items-center justify-between text-[11px] text-emerald-700">
                      <span>
                        ✓ Code source prêt ({Math.round(providedHtml.length / 1024)} Ko) — cliquez sur <strong>Import Product</strong> pour tout extraire.
                      </span>
                      <button
                        type="button"
                        onClick={() => setProvidedHtml("")}
                        className="text-slate-500 underline hover:text-rose-600"
                      >
                        Effacer
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Indicateur de chargement détaillé */}
            {isExtracting && (
              <div className="flex items-center gap-3 rounded-xl border border-orange-200 bg-orange-50/70 p-4 text-sm text-orange-950 animate-pulse">
                <Loader2 className="h-5 w-5 animate-spin text-brand-orange shrink-0" />
                <div>
                  <p className="font-semibold">
                    Traitement en cours (Statut : PROCESSING)...
                  </p>
                  <p className="text-xs text-orange-800">
                    Validation anti-SSRF de l&apos;URL, interrogation via AlibabaAdapter et préparation du calcul KMF.
                  </p>
                </div>
              </div>
            )}
          </form>
        </CardContent>
      </Card>

      {/* 2. APERÇU COMPLET DES INFORMATIONS & SIMULATION KMF AVANT CONFIRMATION */}
      {preview && (
        <Card className="border-2 border-brand-navy/20 shadow-md">
          <CardHeader className="border-b border-slate-200 bg-slate-50">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-xl text-brand-navy">
                    Aperçu du Produit avant Importation (Statut cible : DRAFT)
                  </CardTitle>
                  <Badge
                    variant={
                      preview.status === "COMPLETED"
                        ? "success"
                        : preview.status === "NEEDS_MANUAL_INPUT"
                        ? "warning"
                        : "destructive"
                    }
                  >
                    {preview.status}
                  </Badge>
                  <Badge variant="outline">{preview.method}</Badge>
                </div>
                <CardDescription className="text-xs text-slate-600">
                  {preview.statusMessage}
                </CardDescription>
              </div>

              <a
                href={preview.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-brand-navy hover:border-brand-orange"
              >
                Ouvrir l&apos;URL Alibaba originale
                <ExternalLink className="h-3.5 w-3.5 text-brand-orange" />
              </a>
            </div>
          </CardHeader>

          <CardContent className="pt-6 space-y-8">
            <div className="grid gap-8 lg:grid-cols-12">
              {/* Colonne Gauche (7 cols) : Informations Produit, Fournisseur, Images & Variantes */}
              <div className="lg:col-span-7 space-y-6">
                {/* Informations générales */}
                <div className="space-y-4">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-brand-navy flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-brand-orange" />
                    1. Informations générales du produit
                  </h3>

                  <div className="space-y-1.5">
                    <Label htmlFor="prev-name">Nom du produit *</Label>
                    <Input
                      id="prev-name"
                      value={preview.name}
                      onChange={(e) =>
                        setPreview({ ...preview, name: e.target.value })
                      }
                      placeholder="Ex: Montre Connectée Étanche IP68 Sport Bluetooth"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="prev-cat">Catégorie ABD-ECOM</Label>
                      <select
                        id="prev-cat"
                        value={preview.categoryId}
                        onChange={(e) =>
                          setPreview({ ...preview, categoryId: e.target.value })
                        }
                        className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-navy"
                      >
                        <option value="">-- Sans catégorie (Marge Globale 35%) --</option>
                        {initialCategories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name} (Marge cible : +
                            {Number(cat.defaultMarginPercent).toFixed(0)}%)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="prev-stock">Stock initial prévu</Label>
                      <Input
                        id="prev-stock"
                        type="number"
                        min={0}
                        value={preview.stockQuantity}
                        onChange={(e) =>
                          setPreview({
                            ...preview,
                            stockQuantity: Number(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="prev-short-desc">Résumé court</Label>
                    <Input
                      id="prev-short-desc"
                      value={preview.shortDescription}
                      onChange={(e) =>
                        setPreview({
                          ...preview,
                          shortDescription: e.target.value,
                        })
                      }
                      placeholder="Résumé accrocheur affiché sur les cartes du catalogue ABD-ECOM Store"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="prev-desc">Description détaillée</Label>
                    <textarea
                      id="prev-desc"
                      rows={4}
                      value={preview.description}
                      onChange={(e) =>
                        setPreview({ ...preview, description: e.target.value })
                      }
                      placeholder="Caractéristiques techniques, matériaux, contenu du colis..."
                      className="flex w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-navy/20 focus:border-brand-navy"
                    />
                  </div>
                </div>

                {/* Informations Fournisseur & MOQ */}
                <div className="space-y-4 border-t border-slate-100 pt-5">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-brand-navy flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-brand-orange" />
                    2. Fournisseur Alibaba & Conditions d&apos;achat
                  </h3>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="sm:col-span-2 space-y-1.5">
                      <Label htmlFor="prev-supplier">Nom du fournisseur *</Label>
                      <Input
                        id="prev-supplier"
                        value={preview.supplierName}
                        onChange={(e) =>
                          setPreview({
                            ...preview,
                            supplierName: e.target.value,
                          })
                        }
                        placeholder="Ex: Shenzhen SmartTech Industrial Co., Ltd."
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="prev-country">Pays fournisseur</Label>
                      <Input
                        id="prev-country"
                        value={preview.supplierCountry}
                        onChange={(e) =>
                          setPreview({
                            ...preview,
                            supplierCountry: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="prev-price">Prix fournisseur unitaire *</Label>
                      <Input
                        id="prev-price"
                        type="number"
                        step="0.01"
                        min="0"
                        value={preview.supplierPrice}
                        onChange={(e) =>
                          setPreview({
                            ...preview,
                            supplierPrice: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="prev-currency">Devise fournisseur</Label>
                      <select
                        id="prev-currency"
                        value={preview.supplierCurrency}
                        onChange={(e) =>
                          setPreview({
                            ...preview,
                            supplierCurrency: e.target
                              .value as SupportedCurrency,
                          })
                        }
                        className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-navy"
                      >
                        <option value="USD">USD ($ Dollar US)</option>
                        <option value="CNY">CNY (¥ Yuan RMB)</option>
                        <option value="EUR">EUR (€ Euro)</option>
                        <option value="KMF">KMF (Franc Comorien)</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="prev-moq">MOQ (Quantité min.)</Label>
                      <Input
                        id="prev-moq"
                        type="number"
                        min={1}
                        value={preview.moq}
                        onChange={(e) =>
                          setPreview({
                            ...preview,
                            moq: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                      />
                    </div>
                  </div>
                </div>

                {/* Galerie d'Images */}
                <div className="space-y-4 border-t border-slate-100 pt-5">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-brand-navy flex items-center gap-2">
                    <ImageIcon className="h-4 w-4 text-brand-orange" />
                    3. Images du produit ({preview.images.length})
                  </h3>

                  <div className="flex flex-wrap gap-2">
                    <Input
                      type="url"
                      placeholder="https://sc04.alicdn.com/kf/..."
                      value={newImageUrl}
                      onChange={(e) => setNewImageUrl(e.target.value)}
                      className="flex-1 min-w-[200px]"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={addImageToPreview}
                    >
                      <Plus className="h-4 w-4" />
                      Ajouter URL
                    </Button>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-brand-navy hover:border-brand-orange hover:text-brand-orange transition-colors">
                      {isUploadingImage ? (
                        <Loader2 className="h-4 w-4 animate-spin text-brand-orange" />
                      ) : (
                        <Upload className="h-4 w-4 text-brand-orange" />
                      )}
                      <span>{isUploadingImage ? "Envoi..." : "Fichier → Cloudinary"}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        className="hidden"
                        disabled={isUploadingImage}
                        onChange={handleUploadImageFile}
                      />
                    </label>
                  </div>

                  {preview.images.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {preview.images.map((imgUrl, idx) => (
                        <div
                          key={`${imgUrl}-${idx}`}
                          className="group relative rounded-xl border border-slate-200 bg-slate-50 p-2 flex flex-col justify-between"
                        >
                          <div className="aspect-square w-full overflow-hidden rounded-lg bg-white flex items-center justify-center p-1">
                            <SmartImage
                              src={imgUrl}
                              alt={`Aperçu ${idx + 1}`}
                              className="h-full w-full object-contain"
                            />
                          </div>
                          <div className="mt-2 flex items-center justify-between gap-1">
                            {idx === 0 ? (
                              <Badge variant="accent" className="text-[10px]">
                                Principale
                              </Badge>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setPrimaryImageInPreview(idx)}
                                className="text-[10px] font-semibold text-slate-500 hover:text-brand-orange underline"
                                title="Définir comme image principale"
                              >
                                Définir principale
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => removeImageFromPreview(idx)}
                              className="text-slate-400 hover:text-red-600"
                              title="Retirer cette image"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Variantes : Couleurs & Tailles */}
                <div className="space-y-4 border-t border-slate-100 pt-5">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-brand-navy flex items-center gap-2">
                    <Layers className="h-4 w-4 text-brand-orange" />
                    4. Variantes (Couleurs & Tailles)
                  </h3>

                  <div className="grid gap-4 sm:grid-cols-2">
                    {/* Couleurs */}
                    <div className="space-y-2">
                      <Label>Couleurs disponibles</Label>
                      <div className="flex gap-2">
                        <Input
                          placeholder="Ex: Noir, Argent, Or..."
                          value={newColor}
                          onChange={(e) => setNewColor(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              addColorToPreview();
                            }
                          }}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={addColorToPreview}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {preview.colors.map((c) => (
                          <Badge
                            key={c}
                            variant="secondary"
                            className="gap-1.5 pr-1.5"
                          >
                            {c}
                            <button
                              type="button"
                              onClick={() =>
                                setPreview({
                                  ...preview,
                                  colors: preview.colors.filter(
                                    (item) => item !== c
                                  ),
                                })
                              }
                              className="hover:text-red-600"
                            >
                              ×
                            </button>
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {/* Tailles */}
                    <div className="space-y-2">
                      <Label>Tailles / Capacités</Label>
                      <div className="flex gap-2">
                        <Input
                          placeholder="Ex: S, M, L, XL, 128 Go..."
                          value={newSize}
                          onChange={(e) => setNewSize(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              addSizeToPreview();
                            }
                          }}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={addSizeToPreview}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {preview.sizes.map((s) => (
                          <Badge
                            key={s}
                            variant="secondary"
                            className="gap-1.5 pr-1.5"
                          >
                            {s}
                            <button
                              type="button"
                              onClick={() =>
                                setPreview({
                                  ...preview,
                                  sizes: preview.sizes.filter(
                                    (item) => item !== s
                                  ),
                                })
                              }
                              className="hover:text-red-600"
                            >
                              ×
                            </button>
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Colonne Droite (5 cols) : Simulation Financière KMF (Decimal.js) */}
              <div className="lg:col-span-5 space-y-6">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-brand-navy flex items-center gap-2">
                      <Calculator className="h-4 w-4 text-brand-orange" />
                      Calcul Automatique en KMF
                    </h3>
                    <Badge variant="accent">Decimal.js</Badge>
                  </div>

                  <div className="grid gap-3">
                    <div className="space-y-1">
                      <Label htmlFor="prev-ship">
                        Transport & Fret vers les Comores (KMF)
                      </Label>
                      <Input
                        id="prev-ship"
                        type="number"
                        step="100"
                        min="0"
                        value={preview.shippingCostKmf}
                        onChange={(e) =>
                          setPreview({
                            ...preview,
                            shippingCostKmf: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="prev-cust">
                        Douane & Taxes d&apos;importation (KMF)
                      </Label>
                      <Input
                        id="prev-cust"
                        type="number"
                        step="100"
                        min="0"
                        value={preview.customsDutyKmf}
                        onChange={(e) =>
                          setPreview({
                            ...preview,
                            customsDutyKmf: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="prev-other">
                        Autres frais logistiques (KMF)
                      </Label>
                      <Input
                        id="prev-other"
                        type="number"
                        step="100"
                        min="0"
                        value={preview.otherFeesKmf}
                        onChange={(e) =>
                          setPreview({
                            ...preview,
                            otherFeesKmf: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>

                  {livePricing && (
                    <div className="rounded-xl bg-brand-navy p-5 text-white space-y-3 shadow-sm">
                      <div className="flex justify-between text-xs text-slate-300">
                        <span>
                          Taux appliqué (1 {preview.supplierCurrency}) :
                        </span>
                        <span className="font-mono font-semibold text-white">
                          {Number(currentExchangeRate).toFixed(2)} KMF
                        </span>
                      </div>

                      <div className="flex justify-between text-xs text-slate-300">
                        <span>Prix fournisseur converti :</span>
                        <span className="font-mono text-white">
                          {formatKmf(livePricing.supplierCostKmf)}
                        </span>
                      </div>

                      <div className="flex justify-between text-xs text-slate-300 border-b border-slate-700 pb-2">
                        <span>Marge appliquée :</span>
                        <span className="font-mono text-orange-300">
                          +{Number(currentMarginPercent).toFixed(0)}% (Arrondi 100 KMF)
                        </span>
                      </div>

                      <div className="flex justify-between text-sm font-medium pt-1">
                        <span>Coût de revient complet :</span>
                        <span className="font-mono text-orange-300">
                          {formatKmf(livePricing.totalLandedCostKmf)}
                        </span>
                      </div>

                      <div className="rounded-lg bg-slate-800 p-3.5 border border-slate-700">
                        <span className="text-[11px] uppercase tracking-wider text-slate-400">
                          Prix de vente KMF calculé
                        </span>
                        <div className="text-2xl font-extrabold text-brand-orange mt-0.5">
                          {formatKmf(livePricing.finalSellingPriceKmf)}
                        </div>
                      </div>

                      <div className="flex justify-between text-xs text-emerald-300 font-semibold pt-1">
                        <span>Marge brute unitaire :</span>
                        <span>
                          +{formatKmf(livePricing.grossMarginKmf)} (
                          {livePricing.grossMarginPercent}%)
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>

          <CardFooter className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 bg-slate-50 px-6 py-4">
            <div className="flex flex-wrap items-center gap-4">
              <Button
                type="button"
                variant="outline"
                onClick={handleCancelImport}
                disabled={isConfirming || isCancelling}
              >
                <XCircle className="h-4 w-4 text-slate-500" />
                Cancel
              </Button>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-brand-navy">
                <input
                  type="checkbox"
                  checked={preview.publishImmediately}
                  onChange={(e) =>
                    setPreview({
                      ...preview,
                      publishImmediately: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded border-slate-300 accent-brand-orange"
                />
                Publier automatiquement sur l&apos;accueil et la boutique
              </label>
            </div>

            <Button
              type="button"
              variant="accent"
              size="lg"
              onClick={handleConfirmImport}
              disabled={isConfirming || isCancelling}
            >
              {isConfirming ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Envoi Cloudinary &amp; publication...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-5 w-5" />
                  {preview.publishImmediately
                    ? "Confirm Import (Publier sur l'accueil)"
                    : "Confirm Import (Enregistrer en DRAFT)"}
                </>
              )}
            </Button>
          </CardFooter>
        </Card>
      )}

      {/* 3. HISTORIQUE DES IMPORTATIONS ALIBABA (ImportJob) */}
      <Card>
        <CardHeader>
          <CardTitle>Historique des Tâches d&apos;Importation Alibaba</CardTitle>
          <CardDescription>
            Suivi de toutes les extractions (PENDING, PROCESSING, COMPLETED, NEEDS_MANUAL_INPUT, FAILED)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {initialJobs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
              Aucune tâche d&apos;importation enregistrée pour le moment. Collez une URL Alibaba ci-dessus et cliquez sur <strong>Import Product</strong>.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Méthode</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Produit / Fournisseur</TableHead>
                  <TableHead>Prix Vente (KMF)</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {initialJobs.map((job) => (
                  <TableRow key={job.id}>
                    <TableCell className="text-xs text-slate-500 whitespace-nowrap">
                      {formatDateTimeFr(job.createdAt)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[11px]">
                        {job.method}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          job.status === "COMPLETED"
                            ? "success"
                            : job.status === "NEEDS_MANUAL_INPUT"
                            ? "warning"
                            : job.status === "FAILED"
                            ? "destructive"
                            : "secondary"
                        }
                      >
                        {job.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {job.productName ? (
                        <div>
                          <span className="font-semibold text-brand-navy">
                            {job.productName}
                          </span>
                          {job.supplierName && (
                            <p className="text-xs text-slate-500">
                              Fournisseur : {job.supplierName}
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="text-xs text-slate-500 max-w-xs truncate">
                          {job.errorMessage || job.sourceUrl}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs font-bold text-brand-navy">
                      {job.sellingPriceKmf
                        ? formatKmf(job.sellingPriceKmf)
                        : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-2">
                        {!job.productId &&
                          job.status === "NEEDS_MANUAL_INPUT" && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleResumeJob(job)}
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Reprendre
                            </Button>
                          )}
                        <a
                          href={job.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-brand-orange"
                        >
                          Alibaba <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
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

