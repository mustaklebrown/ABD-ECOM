"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Trash2,
  Upload,
  Loader2,
  ExternalLink,
  BadgePercent,
  Coins,
} from "lucide-react";
import { toast } from "sonner";
import { formatKmf } from "@/lib/currency";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SmartImage } from "@/components/shared/smart-image";

export interface EditableProductDTO {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  status: "DRAFT" | "REVIEW" | "PUBLISHED" | "ARCHIVED";
  categoryId: string;
  totalLandedCostKmf: string;
  sellingPriceKmf: string;
  promoPriceKmf: string;
  isPromoActive: boolean;
  stockQuantity: number;
  lowStockAlert: number;
  isFeatured: boolean;
  images: Array<{ id: string; url: string; isPrimary: boolean; cloudinaryPublicId: string | null }>;
}

export function ProductEditor({
  product,
  categories,
}: {
  product: EditableProductDTO;
  categories: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const [name, setName] = useState(product.name);
  const [shortDescription, setShortDescription] = useState(product.shortDescription);
  const [description, setDescription] = useState(product.description);
  const [status, setStatus] = useState(product.status);
  const [categoryId, setCategoryId] = useState(product.categoryId);
  const [sellingPriceKmf, setSellingPriceKmf] = useState(product.sellingPriceKmf);
  const [promoPriceKmf, setPromoPriceKmf] = useState(product.promoPriceKmf);
  const [isPromoActive, setIsPromoActive] = useState(product.isPromoActive);
  const [stockQuantity, setStockQuantity] = useState(product.stockQuantity);
  const [lowStockAlert, setLowStockAlert] = useState(product.lowStockAlert);
  const [isFeatured, setIsFeatured] = useState(product.isFeatured);
  const [images, setImages] = useState(product.images);

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [uploading, setUploading] = useState(false);

  const costNum = Number(product.totalLandedCostKmf) || 0;
  const sellNum = Number(sellingPriceKmf) || 0;
  const marginKmf = sellNum - costNum;
  const marginPct = costNum > 0 ? ((marginKmf / costNum) * 100).toFixed(1) : "0";

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          shortDescription,
          description,
          status,
          categoryId: categoryId || null,
          sellingPriceKmf,
          promoPriceKmf: promoPriceKmf.trim() ? promoPriceKmf : null,
          isPromoActive,
          stockQuantity,
          lowStockAlert,
          isFeatured,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Erreur lors de l'enregistrement.");
        return;
      }
      toast.success("Produit mis à jour avec succès !");
      router.refresh();
    } catch {
      toast.error("Erreur réseau lors de la sauvegarde.");
    } finally {
      setSaving(false);
    }
  }

  async function handleUploadNewPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const upRes = await fetch("/api/uploads", { method: "POST", body: formData });
      const upJson = await upRes.json();
      if (!upRes.ok || !upJson.data?.url) {
        toast.error(upJson.error || "Échec Cloudinary.");
        return;
      }

      const patchRes = await fetch(`/api/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          primaryImageUrl: upJson.data.url,
          cloudinaryPublicId: upJson.data.publicId ?? null,
        }),
      });
      if (!patchRes.ok) {
        toast.error("Impossible d'associer l'image au produit.");
        return;
      }

      setImages((prev) => [
        {
          id: `new-${Date.now()}`,
          url: upJson.data.url,
          isPrimary: true,
          cloudinaryPublicId: upJson.data.publicId ?? null,
        },
        ...prev.map((img) => ({ ...img, isPrimary: false })),
      ]);
      toast.success("Nouvelle photo principale envoyée sur Cloudinary !");
      router.refresh();
    } catch {
      toast.error("Erreur lors du téléversement.");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Supprimer définitivement « ${name} » ?`)) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/products/${product.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Suppression impossible.");
        return;
      }
      toast.success(json.message || "Produit supprimé.");
      router.push("/admin/products");
      router.refresh();
    } catch {
      toast.error("Erreur réseau.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/products">
              <ArrowLeft className="h-4 w-4" />
              Retour au catalogue
            </Link>
          </Button>
          <Badge variant={status === "PUBLISHED" ? "success" : "secondary"}>
            {status}
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          {status === "PUBLISHED" && (
            <Button asChild variant="outline" size="sm">
              <Link href={`/products/${product.slug}`} target="_blank">
                <ExternalLink className="h-3.5 w-3.5 text-brand-orange" />
                Voir sur la boutique
              </Link>
            </Button>
          )}
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={handleDelete}
            disabled={deleting || saving}
          >
            <Trash2 className="h-4 w-4" />
            {deleting ? "Suppression..." : "Supprimer"}
          </Button>
          <Button type="submit" variant="accent" size="sm" disabled={saving}>
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Enregistrer les modifications
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Colonne Gauche : Infos & Description */}
        <div className="lg:col-span-7 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Informations générales</CardTitle>
              <CardDescription>Nom, catégorie, description et visibilité boutique</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-name">Nom du produit</Label>
                <Input
                  id="edit-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-cat">Catégorie</Label>
                  <select
                    id="edit-cat"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="">-- Sans catégorie --</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-status">Statut de publication</Label>
                  <select
                    id="edit-status"
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as EditableProductDTO["status"])
                    }
                    className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold"
                  >
                    <option value="PUBLISHED">PUBLISHED (En ligne)</option>
                    <option value="DRAFT">DRAFT (Brouillon)</option>
                    <option value="REVIEW">REVIEW (En révision)</option>
                    <option value="ARCHIVED">ARCHIVED (Archivé)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-short">Résumé court</Label>
                <Input
                  id="edit-short"
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-desc">Description complète</Label>
                <textarea
                  id="edit-desc"
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="flex w-full rounded-lg border border-slate-200 bg-white p-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                />
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-brand-navy">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 accent-brand-orange"
                />
                Mettre en avant sur la page d&apos;accueil ABD-ECOM Store
              </label>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Galerie d&apos;images ({images.length})</CardTitle>
                <CardDescription>Hébergement Cloudinary sécurisé</CardDescription>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-brand-cosmic px-3 py-2 text-xs font-bold text-white hover:bg-brand-navyLight">
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FFB703]" />
                ) : (
                  <Upload className="h-3.5 w-3.5 text-[#FFB703]" />
                )}
                {uploading ? "Envoi..." : "Ajouter photo → Cloudinary"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="hidden"
                  disabled={uploading}
                  onChange={handleUploadNewPhoto}
                />
              </label>
            </CardHeader>
            <CardContent>
              {images.length === 0 ? (
                <p className="text-xs text-slate-500">Aucune image enregistrée.</p>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                  {images.map((img, i) => (
                    <div
                      key={img.id}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-2 space-y-1.5"
                    >
                      <div className="aspect-square overflow-hidden rounded-lg bg-white p-1">
                        <SmartImage
                          src={img.url}
                          alt={`${name} ${i + 1}`}
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <Badge
                        variant={img.isPrimary ? "accent" : "secondary"}
                        className="text-[10px]"
                      >
                        {img.isPrimary ? "Principale" : `#${i + 1}`}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Colonne Droite : Tarification KMF, Promo & Stock */}
        <div className="lg:col-span-5 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Coins className="h-5 w-5 text-brand-orange" />
                Tarification &amp; Promotion (KMF)
              </CardTitle>
              <CardDescription>
                Coût de revient actuel :{" "}
                <strong>{formatKmf(product.totalLandedCostKmf)}</strong>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-price">Prix de vente TTC (KMF)</Label>
                <Input
                  id="edit-price"
                  type="number"
                  step="100"
                  min="0"
                  value={sellingPriceKmf}
                  onChange={(e) => setSellingPriceKmf(e.target.value)}
                  required
                />
              </div>

              <div className="rounded-xl bg-brand-cosmic p-4 text-white flex items-center justify-between text-xs">
                <span>Marge brute estimée</span>
                <span className="font-mono font-bold text-[#FFB703]">
                  +{formatKmf(marginKmf)} ({marginPct}%)
                </span>
              </div>

              <div className="border-t border-slate-100 pt-4 space-y-3">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-brand-navy">
                  <input
                    type="checkbox"
                    checked={isPromoActive}
                    onChange={(e) => setIsPromoActive(e.target.checked)}
                    className="h-4 w-4 accent-brand-orange"
                  />
                  <BadgePercent className="h-4 w-4 text-brand-orange" />
                  Activer un prix promotionnel
                </label>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-promo">Prix promotionnel (KMF)</Label>
                  <Input
                    id="edit-promo"
                    type="number"
                    step="100"
                    min="0"
                    placeholder="Ex: 15000"
                    value={promoPriceKmf}
                    onChange={(e) => setPromoPriceKmf(e.target.value)}
                    disabled={!isPromoActive}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Gestion du Stock</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="edit-stock">Quantité en stock</Label>
                <Input
                  id="edit-stock"
                  type="number"
                  min="0"
                  value={stockQuantity}
                  onChange={(e) => setStockQuantity(Number(e.target.value) || 0)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-alert">Seuil d&apos;alerte stock bas</Label>
                <Input
                  id="edit-alert"
                  type="number"
                  min="0"
                  value={lowStockAlert}
                  onChange={(e) => setLowStockAlert(Number(e.target.value) || 0)}
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
}
