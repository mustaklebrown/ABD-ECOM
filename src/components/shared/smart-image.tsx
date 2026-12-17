"use client";

import React, { useEffect, useState } from "react";
import {
  buildProxiedImageUrl,
  isHotlinkProtectedImage,
  normalizeDisplayImageUrl,
  PRODUCT_IMAGE_PLACEHOLDER,
} from "@/lib/image-url";

export interface SmartImageProps {
  src: string | null | undefined;
  alt: string;
  fallbackSrc?: string;
  className?: string;
  priority?: boolean;
}

/**
 * Composant d'image résilient pour ABD-ECOM :
 * 1. Normalise les URLs (//sc04.alicdn.com -> https://, suppression des suffixes miniatures)
 * 2. Applique `referrerPolicy="no-referrer"` pour éviter le blocage anti-hotlink des CDN externes
 * 3. Bascule automatiquement sur `/api/images/proxy` si un CDN Alibaba refuse l'accès direct
 * 4. Bascule sur `fallbackSrc` (ou l'illustration SVG produit) si l'image est introuvable
 */
export function SmartImage({
  src,
  alt,
  fallbackSrc = PRODUCT_IMAGE_PLACEHOLDER,
  className = "",
  priority = false,
}: SmartImageProps) {
  const normalized = normalizeDisplayImageUrl(src);
  const initialSrc = normalized || fallbackSrc;

  const [currentSrc, setCurrentSrc] = useState<string>(initialSrc);
  const [triedProxy, setTriedProxy] = useState(false);

  useEffect(() => {
    const nextNormalized = normalizeDisplayImageUrl(src);
    setCurrentSrc(nextNormalized || fallbackSrc);
    setTriedProxy(false);
  }, [src, fallbackSrc]);

  function handleError() {
    if (
      !triedProxy &&
      normalized &&
      isHotlinkProtectedImage(normalized)
    ) {
      setTriedProxy(true);
      setCurrentSrc(buildProxiedImageUrl(normalized));
      return;
    }

    if (currentSrc !== fallbackSrc) {
      setCurrentSrc(fallbackSrc);
    }
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={currentSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      onError={handleError}
      className={className}
    />
  );
}
