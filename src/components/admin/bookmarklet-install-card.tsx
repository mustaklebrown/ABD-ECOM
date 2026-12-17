"use client";

import React, { useEffect, useRef, useState } from "react";
import { Zap, Copy, Check, BookmarkPlus } from "lucide-react";
import { toast } from "sonner";
import { buildAlibabaBookmarkletHref } from "@/lib/bookmarklet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function BookmarkletInstallCard() {
  const linkRef = useRef<HTMLAnchorElement | null>(null);
  const [bookmarkletCode, setBookmarkletCode] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const origin = window.location.origin;
    const href = buildAlibabaBookmarkletHref(origin);
    setBookmarkletCode(href);
    if (linkRef.current) {
      linkRef.current.setAttribute("href", href);
    }
  }, []);

  async function handleCopy() {
    if (!bookmarkletCode) return;
    try {
      await navigator.clipboard.writeText(bookmarkletCode);
      setCopied(true);
      toast.success(
        "Code Bookmarklet copié ! Créez un favori dans Chrome/Edge et collez-le dans le champ URL."
      );
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error("Impossible de copier automatiquement.");
    }
  }

  return (
    <div className="relative overflow-hidden rounded-2xl bg-brand-cosmic border border-[#FF7A00]/35 p-5 text-white shadow-lg">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-[#FF7A00]/20 blur-3xl"
      />

      <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-[#FF7A00]/20 text-[#FFD166] border-[#FF7A00]/40 gap-1">
              <Zap className="h-3 w-3 text-[#FFB703]" />
              Import 1-Clic (0 blocage Alibaba)
            </Badge>
            <span className="text-[11px] text-slate-300">
              Chrome • Edge • Brave • Firefox
            </span>
          </div>

          <h2 className="text-base sm:text-lg font-extrabold tracking-tight">
            Bookmarklet Produit Gagnant : envoyez une fiche Alibaba vers{" "}
            <span className="text-brand-gradient">ABD-ECOM</span> en 1 clic
          </h2>

          <ol className="text-xs text-slate-300 space-y-1 list-decimal list-inside">
            <li>
              <strong>Glissez-déposez</strong> le bouton orange ci-contre dans votre{" "}
              <strong className="text-white">barre de favoris</strong> (touche{" "}
              <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px]">
                Ctrl+Shift+B
              </kbd>{" "}
              pour l&apos;afficher).
            </li>
            <li>
              Ouvrez n&apos;importe quel produit gagnant sur{" "}
              <strong className="text-white">Alibaba.com / 1688 / AliExpress</strong>.
            </li>
            <li>
              Cliquez sur le favori : le titre, les photos HD, le prix, le MOQ, les variantes et le fournisseur arrivent{" "}
              <strong className="text-[#FFD166]">déjà pré-remplis ici</strong>.
            </li>
          </ol>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
          <a
            ref={linkRef}
            href="#bookmarklet"
            onClick={(e) => {
              e.preventDefault();
              toast.info(
                "Glissez ce bouton vers votre barre de favoris (ne cliquez pas dessus ici)."
              );
            }}
            draggable
            className="inline-flex cursor-grab active:cursor-grabbing items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#FF9E1B] px-4 py-3 text-xs font-extrabold text-white shadow-lg shadow-orange-500/30 hover:from-[#E66A00] hover:to-[#FF8800] transition-all"
            title="Glissez-moi dans votre barre de favoris !"
          >
            <BookmarkPlus className="h-4 w-4" />
            ⚡ Envoyer vers ABD-ECOM
          </a>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopy}
            className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white text-xs"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Code copié !
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#FFB703]" />
                Copier le lien Bookmarklet
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
