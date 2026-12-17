"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Globe, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function ProductPublishToggle({
  productId,
  currentStatus,
}: {
  productId: string;
  currentStatus: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const isPublished = currentStatus === "PUBLISHED";

  async function handleToggle() {
    setLoading(true);
    try {
      const nextStatus = isPublished ? "DRAFT" : "PUBLISHED";
      const response = await fetch(`/api/products/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      const res = await response.json();
      if (!response.ok) {
        toast.error(res.error || "Impossible de modifier le statut.");
        return;
      }

      toast.success(res.message);
      router.refresh();
    } catch {
      toast.error("Erreur réseau.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button
      type="button"
      size="sm"
      variant={isPublished ? "outline" : "accent"}
      onClick={handleToggle}
      disabled={loading}
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : isPublished ? (
        <>
          <EyeOff className="h-3.5 w-3.5" />
          Dépublier
        </>
      ) : (
        <>
          <Globe className="h-3.5 w-3.5" />
          Publier
        </>
      )}
    </Button>
  );
}
