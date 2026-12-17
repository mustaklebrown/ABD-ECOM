"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { SmartImage } from "@/components/shared/smart-image";

interface ProductImageUploaderProps {
  productId: string;
  productName: string;
  currentImageUrl: string;
}

export function ProductImageUploader({
  productId,
  productName,
  currentImageUrl,
}: ProductImageUploaderProps) {
  const router = useRouter();
  const [imageUrl, setImageUrl] = useState(currentImageUrl);
  const [uploading, setUploading] = useState(false);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const uploadRes = await fetch("/api/uploads", {
        method: "POST",
        body: formData,
      });
      const uploadJson = await uploadRes.json();

      if (!uploadRes.ok || !uploadJson.data?.url) {
        toast.error(uploadJson.error || "Échec de l'envoi vers Cloudinary.");
        return;
      }

      const patchRes = await fetch(`/api/products/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          primaryImageUrl: uploadJson.data.url,
          cloudinaryPublicId: uploadJson.data.publicId ?? null,
        }),
      });
      const patchJson = await patchRes.json();

      if (!patchRes.ok) {
        toast.error(patchJson.error || "Impossible d'associer l'image au produit.");
        return;
      }

      setImageUrl(uploadJson.data.url);
      toast.success("Image mise à jour sur Cloudinary !");
      router.refresh();
    } catch {
      toast.error("Erreur réseau lors de la mise à jour de l'image.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <label
      className="group relative block h-12 w-12 cursor-pointer overflow-hidden rounded-lg border border-slate-200 bg-white p-1 hover:border-brand-orange transition-colors"
      title="Cliquer pour téléverser une nouvelle photo vers Cloudinary"
    >
      <SmartImage
        src={imageUrl}
        alt={productName}
        className="h-full w-full object-contain"
      />
      <div className="absolute inset-0 flex items-center justify-center bg-brand-navy/60 opacity-0 group-hover:opacity-100 transition-opacity">
        {uploading ? (
          <Loader2 className="h-4 w-4 animate-spin text-white" />
        ) : (
          <Upload className="h-4 w-4 text-white" />
        )}
      </div>
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="hidden"
        disabled={uploading}
        onChange={handleFileChange}
      />
    </label>
  );
}
