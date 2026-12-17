import type { SupportedCurrency } from "@/types";
import type { ImportedVariantInput } from "./importer.schema";
import type { AlibabaProductPreviewData } from "./alibaba-adapter";

const MAX_EXTRACTED_IMAGES = 12;
const MAX_EXTRACTED_VARIANTS = 40;

const COLOR_ATTR_REGEX = /^(color|colour|colors|couleur|couleurs|颜色|颜色分类)$/i;
const SIZE_ATTR_REGEX =
  /^(size|sizes|taille|tailles|dimension|dimensions|capacity|capacit[ée]|memory|storage|尺码|尺寸|规格)$/i;

const IGNORED_IMAGE_KEYWORDS = [
  "favicon",
  "logo",
  "sprite",
  "icon",
  "avatar",
  "badge",
  "flag",
  "loading",
  "placeholder",
  "1x1",
  "pixel",
  "trustpass",
  "trade-assurance",
  "verified-supplier",
];

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&nbsp;/gi, " ")
    .replace(/&#(\d+);/g, (_, code) => {
      const n = Number(code);
      return Number.isFinite(n) ? String.fromCharCode(n) : "";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const n = parseInt(hex, 16);
      return Number.isFinite(n) ? String.fromCharCode(n) : "";
    })
    .replace(/\s+/g, " ")
    .trim();
}

export function cleanAlibabaTitle(raw: string): string {
  return decodeHtmlEntities(raw)
    .replace(/\s*-\s*Buy\s+.*$/i, "")
    .replace(/\s*-\s*Acheter\s+.*$/i, "")
    .replace(/\s*\|\s*Alibaba\.com.*$/i, "")
    .replace(/\s*-\s*Alibaba\.com.*$/i, "")
    .replace(/\s*on\s+Alibaba\.com.*$/i, "")
    .trim();
}

export function normalizeAlibabaImageUrl(
  raw: string | null | undefined
): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw
    .trim()
    .replace(/\\u002F/gi, "/")
    .replace(/\\\//g, "/");
  if (!trimmed || trimmed.startsWith("data:")) return null;

  const candidate = trimmed.startsWith("//") ? `https:${trimmed}` : trimmed;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    // Forcer HTTPS
    parsed.protocol = "https:";

    // Nettoyer les suffixes de miniatures Alibaba pour obtenir l'image haute résolution
    // Ex: H12345.jpg_50x50.jpg -> H12345.jpg, H12345.jpg_220x220xz.jpg -> H12345.jpg
    parsed.pathname = parsed.pathname
      .replace(/(\.(?:jpe?g|png|webp))_\d+x\d+[^/]*$/i, "$1")
      .replace(/(\.(?:jpe?g|png|webp))_q\d+[^/]*$/i, "$1");

    const finalUrl = parsed.toString();
    const lower = finalUrl.toLowerCase();

    if (lower.endsWith(".svg") || lower.endsWith(".gif") || lower.endsWith(".ico")) {
      return null;
    }
    if (IGNORED_IMAGE_KEYWORDS.some((kw) => lower.includes(kw))) {
      return null;
    }

    return finalUrl;
  } catch {
    return null;
  }
}

function addUniqueImage(list: string[], rawUrl: string | null | undefined) {
  if (list.length >= MAX_EXTRACTED_IMAGES) return;
  const clean = normalizeAlibabaImageUrl(rawUrl);
  if (clean && !list.includes(clean)) {
    list.push(clean);
  }
}

function addUniqueText(list: string[], rawValue: string | null | undefined, max = 30) {
  if (!rawValue || typeof rawValue !== "string" || list.length >= max) return;
  const cleaned = decodeHtmlEntities(rawValue).trim();
  if (!cleaned || cleaned.length > 80) return;
  const exists = list.some((v) => v.toLowerCase() === cleaned.toLowerCase());
  if (!exists) {
    list.push(cleaned);
  }
}

export function mapCurrencyCode(raw: string | null | undefined): SupportedCurrency | null {
  if (!raw || typeof raw !== "string") return null;
  const upper = raw.trim().toUpperCase();
  if (upper === "USD" || upper === "US$" || upper === "US $" || upper === "$") return "USD";
  if (upper === "EUR" || upper === "€") return "EUR";
  if (upper === "CNY" || upper === "RMB" || upper === "¥" || upper === "CN¥") return "CNY";
  if (upper === "KMF" || upper === "FC") return "KMF";
  return null;
}

export function parseNumericPrice(raw: unknown): string | null {
  if (typeof raw === "number") {
    return Number.isFinite(raw) && raw > 0 ? raw.toString() : null;
  }
  if (typeof raw !== "string") return null;

  // Extraire le premier montant numérique valide (ex: "$4.50 - $8.90" -> "4.50", "US$ 12,50" -> "12.50")
  const match = raw.replace(/\s+/g, " ").match(/(\d+(?:[.,]\d{1,4})?)/);
  if (!match?.[1]) return null;

  const normalized = match[1].replace(",", ".");
  const num = Number(normalized);
  if (!Number.isFinite(num) || num <= 0) return null;
  return num.toString();
}

export function parsePositiveInt(raw: unknown): number | null {
  if (typeof raw === "number") {
    return Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : null;
  }
  if (typeof raw !== "string") return null;
  const match = raw.match(/(\d{1,7})/);
  if (!match?.[1]) return null;
  const n = parseInt(match[1], 10);
  return Number.isFinite(n) && n >= 1 ? n : null;
}

function normalizeCountryName(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = decodeHtmlEntities(raw).trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (lower === "cn" || lower === "china" || lower === "prc" || lower === "china (mainland)") {
    return "Chine";
  }
  if (lower === "hk" || lower === "hong kong") return "Hong Kong";
  if (lower === "tr" || lower === "turkey") return "Turquie";
  if (lower === "ae" || lower === "uae" || lower === "united arab emirates") {
    return "Émirats arabes unis";
  }
  return trimmed;
}

function extractMetaContent(html: string, key: string): string | null {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(
      `<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["'][^>]*>`,
      "i"
    ),
    new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["'][^>]*>`,
      "i"
    ),
  ];

  for (const regex of patterns) {
    const match = html.match(regex);
    if (match?.[1]) {
      return decodeHtmlEntities(match[1]);
    }
  }
  return null;
}

/**
 * Extrait un objet JSON équilibré à partir d'un index de départ `{` dans une chaîne.
 */
function extractBalancedJsonAt(source: string, startIndex: number): string | null {
  if (source[startIndex] !== "{") return null;
  let depth = 0;
  let inString = false;
  let escapeNext = false;
  const maxLen = Math.min(source.length, startIndex + 400_000);

  for (let i = startIndex; i < maxLen; i++) {
    const ch = source[i];
    if (escapeNext) {
      escapeNext = false;
      continue;
    }
    if (ch === "\\") {
      if (inString) escapeNext = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;

    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) {
        return source.slice(startIndex, i + 1);
      }
    }
  }
  return null;
}

/**
 * Localise et parse les blocs JSON publics d'hydratation Alibaba (window.detailData, __INITIAL_DATA__, etc.).
 */
function extractEmbeddedAlibabaJsonPayloads(html: string): Record<string, unknown>[] {
  const payloads: Record<string, unknown>[] = [];
  const markers = [
    /window\.detailData\s*=\s*/gi,
    /window\.__INITIAL_DATA__\s*=\s*/gi,
    /window\.__INIT_DATA__\s*=\s*/gi,
    /window\.runParams\s*=\s*/gi,
    /"globalData"\s*:\s*/gi,
  ];

  for (const marker of markers) {
    let match: RegExpExecArray | null;
    while ((match = marker.exec(html)) !== null) {
      const braceStart = html.indexOf("{", match.index + match[0].length);
      if (braceStart === -1 || braceStart - (match.index + match[0].length) > 30) {
        continue;
      }
      const rawJson = extractBalancedJsonAt(html, braceStart);
      if (!rawJson) continue;
      try {
        const parsed = JSON.parse(rawJson);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          payloads.push(parsed as Record<string, unknown>);
        }
      } catch {
        // Ignorer si ce bloc n'est pas du JSON strict (ex: JS literal avec fonctions)
      }
    }
  }

  return payloads;
}

/**
 * Parcourt récursivement les objets JSON d'hydratation Alibaba pour extraire
 * toutes les données produit réelles (titre, description, spécifications, images,
 * prix, devise, MOQ, couleurs, tailles, variantes SKU, fournisseur et pays).
 */
function populateFromAlibabaJsonObject(
  root: Record<string, unknown>,
  result: AlibabaProductPreviewData,
  specsCollector: Map<string, string>
) {
  const visited = new Set<unknown>();

  function walk(node: unknown, depth: number) {
    if (!node || typeof node !== "object" || depth > 12 || visited.has(node)) {
      return;
    }
    visited.add(node);

    if (Array.isArray(node)) {
      for (const item of node) {
        walk(item, depth + 1);
      }
      return;
    }

    const obj = node as Record<string, unknown>;

    // 1. Nom / Titre du produit
    for (const key of ["subject", "productTitle", "productName"]) {
      if (typeof obj[key] === "string" && obj[key].trim().length >= 3) {
        const cleaned = cleanAlibabaTitle(obj[key] as string);
        if (cleaned && (!result.name || cleaned.length > result.name.length)) {
          result.name = cleaned;
        }
      }
    }

    // 2. Description texte
    if (
      typeof obj.description === "string" &&
      obj.description.trim().length > result.description.length
    ) {
      const cleanedDesc = decodeHtmlEntities(
        obj.description.replace(/<[^>]+>/g, " ")
      );
      if (cleanedDesc.length > result.description.length) {
        result.description = cleanedDesc;
        if (!result.shortDescription) {
          result.shortDescription = cleanedDesc.slice(0, 220);
        }
      }
    }

    // 3. Spécifications / Attributs techniques (productBasicProperties, keyAttributes, specifications)
    for (const propKey of [
      "productBasicProperties",
      "keyAttributes",
      "specifications",
      "productAttributes",
    ]) {
      const props = obj[propKey];
      if (Array.isArray(props)) {
        for (const p of props) {
          if (p && typeof p === "object") {
            const rec = p as Record<string, unknown>;
            const attrName = String(
              rec.attrName ?? rec.name ?? rec.key ?? ""
            ).trim();
            const attrValue = String(
              rec.attrValue ?? rec.value ?? ""
            ).trim();
            if (attrName && attrValue && attrName.length <= 60 && attrValue.length <= 150) {
              specsCollector.set(
                decodeHtmlEntities(attrName),
                decodeHtmlEntities(attrValue)
              );
            }
          }
        }
      }
    }

    // 4. Galerie d'images (mediaItems, imageList, productImages, images, multiImage)
    for (const imgKey of [
      "mediaItems",
      "imageList",
      "productImages",
      "images",
      "multiImage",
      "gallery",
    ]) {
      const media = obj[imgKey];
      if (Array.isArray(media)) {
        for (const entry of media) {
          if (typeof entry === "string") {
            addUniqueImage(result.images, entry);
          } else if (entry && typeof entry === "object") {
            const m = entry as Record<string, unknown>;
            // mediaItems Alibaba: { type: "image", imageUrl: { big: "...", normal: "..." } }
            if (m.imageUrl && typeof m.imageUrl === "object") {
              const imgObj = m.imageUrl as Record<string, unknown>;
              addUniqueImage(
                result.images,
                (imgObj.big as string) ||
                  (imgObj.normal as string) ||
                  (imgObj.thumb as string)
              );
            }
            for (const uKey of ["big", "bigUrl", "normal", "url", "src", "imageUrl", "image"]) {
              if (typeof m[uKey] === "string") {
                addUniqueImage(result.images, m[uKey] as string);
              }
            }
          }
        }
      }
    }

    // 5. Prix fournisseur & Devise
    if (!result.supplierPrice || Number(result.supplierPrice) <= 0) {
      // ladderPrice: [{ price: 4.5, minQuantity: 10 }, ...]
      if (Array.isArray(obj.ladderPrice) && obj.ladderPrice.length > 0) {
        const firstLadder = obj.ladderPrice[0] as Record<string, unknown>;
        if (firstLadder && typeof firstLadder === "object") {
          const lp = parseNumericPrice(
            firstLadder.price ?? firstLadder.dollarPrice ?? firstLadder.formatPrice
          );
          if (lp) result.supplierPrice = lp;

          const lMoq = parsePositiveInt(
            firstLadder.minQuantity ?? firstLadder.min ?? firstLadder.startQuantity
          );
          if (lMoq && result.moq <= 1) result.moq = lMoq;
        }
      }

      // priceRange: { min: 4.5, max: 8.0 } ou "US $4.50 - $8.00"
      if (obj.priceRange) {
        if (typeof obj.priceRange === "object") {
          const pr = obj.priceRange as Record<string, unknown>;
          const pMin = parseNumericPrice(pr.min ?? pr.minPrice ?? pr.lowPrice);
          if (pMin) result.supplierPrice = pMin;
        } else if (typeof obj.priceRange === "string") {
          const pMin = parseNumericPrice(obj.priceRange);
          if (pMin) result.supplierPrice = pMin;
        }
      }

      for (const priceKey of [
        "promotionPrice",
        "minPrice",
        "supplierPrice",
        "formatPrice",
        "price",
      ]) {
        if (obj[priceKey] !== undefined && (!result.supplierPrice || Number(result.supplierPrice) <= 0)) {
          const p = parseNumericPrice(obj[priceKey]);
          if (p) {
            result.supplierPrice = p;
          }
        }
      }
    }

    for (const currKey of ["currency", "currencyCode", "priceCurrency", "currencySymbol"]) {
      if (typeof obj[currKey] === "string") {
        const mapped = mapCurrencyCode(obj[currKey] as string);
        if (mapped) {
          result.supplierCurrency = mapped;
        }
      }
    }

    // 6. MOQ (Quantité minimale de commande)
    if (result.moq <= 1) {
      for (const moqKey of [
        "minOrderQuantity",
        "moq",
        "minOrder",
        "startQuantity",
        "minOrderQty",
      ]) {
        if (obj[moqKey] !== undefined) {
          const parsedMoq = parsePositiveInt(obj[moqKey]);
          if (parsedMoq && parsedMoq > 1) {
            result.moq = parsedMoq;
            break;
          }
        }
      }
    }

    // 7. Fournisseur & Pays
    if (!result.supplierName) {
      for (const supKey of ["companyName", "supplierName", "sellerName"]) {
        if (typeof obj[supKey] === "string" && obj[supKey].trim().length >= 2) {
          result.supplierName = decodeHtmlEntities(obj[supKey] as string);
          break;
        }
      }
    }

    for (const countryKey of ["companyCountry", "countryName", "supplierCountry", "country"]) {
      if (typeof obj[countryKey] === "string") {
        const normalized = normalizeCountryName(obj[countryKey] as string);
        if (normalized) {
          result.supplierCountry = normalized;
        }
      }
    }

    // 8. Variantes, Couleurs, Tailles (skuAttrs, skuProps, skuAttributes)
    for (const skuKey of ["skuAttrs", "skuProps", "skuAttributes", "skuAttrList"]) {
      const skuAttrs = obj[skuKey];
      if (!Array.isArray(skuAttrs)) continue;

      for (const attr of skuAttrs) {
        if (!attr || typeof attr !== "object") continue;
        const a = attr as Record<string, unknown>;
        const attrName = String(
          a.name ?? a.skuPropertyName ?? a.propName ?? a.attrName ?? ""
        ).trim();
        const values = (a.values ?? a.skuPropertyValues ?? a.propValues ?? []) as unknown[];
        if (!Array.isArray(values)) continue;

        const isColor = COLOR_ATTR_REGEX.test(attrName);
        const isSize = SIZE_ATTR_REGEX.test(attrName);

        for (const val of values) {
          if (!val || typeof val !== "object") continue;
          const v = val as Record<string, unknown>;
          const valName = String(
            v.name ?? v.propertyValueDisplayName ?? v.propertyValueName ?? v.value ?? ""
          ).trim();
          const valImg =
            (v.image as string) ||
            (v.skuPropertyImagePath as string) ||
            (v.imageUrl as string);

          if (valImg) {
            addUniqueImage(result.images, valImg);
          }

          if (!valName) continue;
          if (isColor) {
            addUniqueText(result.colors, valName);
          } else if (isSize) {
            addUniqueText(result.sizes, valName);
          }
        }
      }
    }

    // 9. SKU Map / Liste de variantes explicites (skuInfoMap / skuList)
    if (Array.isArray(obj.skuList)) {
      for (const skuItem of obj.skuList) {
        if (result.variants.length >= MAX_EXTRACTED_VARIANTS) break;
        if (!skuItem || typeof skuItem !== "object") continue;
        const s = skuItem as Record<string, unknown>;
        const vName = String(s.name ?? s.skuName ?? s.spec ?? "").trim();
        if (!vName) continue;
        const exists = result.variants.some(
          (v) => v.name.toLowerCase() === vName.toLowerCase()
        );
        if (!exists) {
          result.variants.push({
            name: decodeHtmlEntities(vName),
            sku: typeof s.skuId === "string" || typeof s.skuId === "number"
              ? String(s.skuId)
              : typeof s.sku === "string"
                ? s.sku
                : null,
            color: typeof s.color === "string" ? decodeHtmlEntities(s.color) : null,
            size: typeof s.size === "string" ? decodeHtmlEntities(s.size) : null,
            supplierPrice: parseNumericPrice(s.price ?? s.salePrice ?? s.supplierPrice),
            stockQuantity: parsePositiveInt(s.stock ?? s.inventory ?? s.stockQuantity) ?? 0,
          });
        }
      }
    }

    // Continuer le parcours récursif
    for (const val of Object.values(obj)) {
      if (val && typeof val === "object") {
        walk(val, depth + 1);
      }
    }
  }

  walk(root, 0);
}

/**
 * Parse en profondeur toutes les données publiques disponibles sur une page produit Alibaba :
 * 1. Balises OpenGraph, Twitter, Meta & <title>
 * 2. Blocs JSON-LD Schema.org Product (y compris @graph, AggregateOffer, eligibleQuantity)
 * 3. Blocs JSON d'hydratation Alibaba (detailData, __INITIAL_DATA__, skuAttrs, mediaItems, ladderPrice)
 * 4. Motifs HTML publics en secours (prix, MOQ, galerie d'images alicdn.com)
 *
 * Ne fabrique JAMAIS de données absentes de la source.
 */
export function parsePublicAlibabaHtmlMetadata(
  html: string,
  basePreview: AlibabaProductPreviewData
): AlibabaProductPreviewData {
  const result: AlibabaProductPreviewData = {
    ...basePreview,
    images: [...basePreview.images],
    colors: [...basePreview.colors],
    sizes: [...basePreview.sizes],
    variants: [...basePreview.variants],
  };

  const specsCollector = new Map<string, string>();

  // ==========================================================================
  // 1. Balises OpenGraph / Twitter / Meta / <title>
  // ==========================================================================
  const ogTitle =
    extractMetaContent(html, "og:title") ||
    extractMetaContent(html, "twitter:title");
  const ogDesc =
    extractMetaContent(html, "og:description") ||
    extractMetaContent(html, "description") ||
    extractMetaContent(html, "twitter:description");
  const ogImage =
    extractMetaContent(html, "og:image") ||
    extractMetaContent(html, "twitter:image");
  const metaPrice =
    extractMetaContent(html, "product:price:amount") ||
    extractMetaContent(html, "og:price:amount");
  const metaCurrency =
    extractMetaContent(html, "product:price:currency") ||
    extractMetaContent(html, "og:price:currency");

  if (ogTitle) {
    const cleanTitle = cleanAlibabaTitle(ogTitle);
    if (cleanTitle) {
      result.name = cleanTitle;
    }
  } else {
    const titleTagMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    if (titleTagMatch?.[1]) {
      const cleanTitle = cleanAlibabaTitle(titleTagMatch[1]);
      if (cleanTitle && cleanTitle.length >= 3) {
        result.name = cleanTitle;
      }
    }
  }

  if (ogDesc) {
    result.description = ogDesc;
    result.shortDescription = ogDesc.slice(0, 220);
  }

  addUniqueImage(result.images, ogImage);

  const parsedMetaPrice = parseNumericPrice(metaPrice);
  if (parsedMetaPrice) {
    result.supplierPrice = parsedMetaPrice;
  }

  const mappedMetaCurrency = mapCurrencyCode(metaCurrency);
  if (mappedMetaCurrency) {
    result.supplierCurrency = mappedMetaCurrency;
  }

  // ==========================================================================
  // 2. Blocs JSON-LD Schema.org Product (avec support @graph & AggregateOffer)
  // ==========================================================================
  const jsonLdMatches = html.matchAll(
    /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  );

  for (const match of jsonLdMatches) {
    const rawJson = match[1]?.trim();
    if (!rawJson) continue;

    try {
      const parsed = JSON.parse(rawJson);
      const rawItems = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.["@graph"])
          ? parsed["@graph"]
          : [parsed];

      for (const item of rawItems) {
        if (!item || typeof item !== "object") continue;
        const type = String(item["@type"] || "").toLowerCase();
        if (!type.includes("product")) continue;

        if (typeof item.name === "string" && item.name.trim()) {
          result.name = cleanAlibabaTitle(item.name);
        }

        if (typeof item.description === "string" && item.description.trim()) {
          const decodedDesc = decodeHtmlEntities(item.description);
          result.description = decodedDesc;
          if (!result.shortDescription) {
            result.shortDescription = decodedDesc.slice(0, 220);
          }
        }

        const rawImages = Array.isArray(item.image)
          ? item.image
          : typeof item.image === "string"
            ? [item.image]
            : item.image && typeof item.image === "object"
              ? [item.image]
              : [];

        for (const img of rawImages) {
          const imgStr =
            typeof img === "string"
              ? img
              : img && typeof img.url === "string"
                ? img.url
                : null;
          addUniqueImage(result.images, imgStr);
        }

        if (typeof item.color === "string") {
          item.color.split(/[,/]/).forEach((c: string) => addUniqueText(result.colors, c));
        } else if (Array.isArray(item.color)) {
          item.color.forEach((c: unknown) => {
            if (typeof c === "string") addUniqueText(result.colors, c);
          });
        }

        if (typeof item.size === "string") {
          item.size.split(/[,/]/).forEach((s: string) => addUniqueText(result.sizes, s));
        } else if (Array.isArray(item.size)) {
          item.size.forEach((s: unknown) => {
            if (typeof s === "string") addUniqueText(result.sizes, s);
          });
        }

        if (Array.isArray(item.additionalProperty)) {
          for (const prop of item.additionalProperty) {
            if (prop && typeof prop === "object" && prop.name && prop.value) {
              specsCollector.set(
                decodeHtmlEntities(String(prop.name)),
                decodeHtmlEntities(String(prop.value))
              );
            }
          }
        }

        // Offers (Offer ou AggregateOffer)
        const offersList = Array.isArray(item.offers)
          ? item.offers
          : item.offers
            ? [item.offers]
            : [];

        for (const offer of offersList) {
          if (!offer || typeof offer !== "object") continue;
          const rawOfferPrice =
            offer.price ?? offer.lowPrice ?? offer.highPrice;
          const p = parseNumericPrice(rawOfferPrice);
          if (p) {
            result.supplierPrice = p;
          }

          const offerCurr = mapCurrencyCode(offer.priceCurrency);
          if (offerCurr) {
            result.supplierCurrency = offerCurr;
          }

          if (
            offer.eligibleQuantity &&
            typeof offer.eligibleQuantity === "object"
          ) {
            const minQty = parsePositiveInt(
              offer.eligibleQuantity.minValue ?? offer.eligibleQuantity.value
            );
            if (minQty && result.moq <= 1) {
              result.moq = minQty;
            }
          }

          if (
            offer.seller &&
            typeof offer.seller === "object" &&
            typeof offer.seller.name === "string"
          ) {
            result.supplierName = decodeHtmlEntities(offer.seller.name);
          }
        }

        if (!result.supplierName && item.brand) {
          if (typeof item.brand === "string" && item.brand.trim()) {
            result.supplierName = decodeHtmlEntities(item.brand);
          } else if (
            typeof item.brand === "object" &&
            typeof item.brand.name === "string"
          ) {
            result.supplierName = decodeHtmlEntities(item.brand.name);
          }
        }
      }
    } catch {
      // Ignore les blocs JSON-LD malformés
    }
  }

  // ==========================================================================
  // 3. Blocs JSON d'hydratation Alibaba (window.detailData, __INITIAL_DATA__, etc.)
  // ==========================================================================
  const embeddedPayloads = extractEmbeddedAlibabaJsonPayloads(html);
  for (const payload of embeddedPayloads) {
    populateFromAlibabaJsonObject(payload, result, specsCollector);
  }

  // ==========================================================================
  // 4. Motifs JSON/HTML publics de secours pour les champs encore manquants
  // ==========================================================================
  if (!result.supplierName) {
    const companyMatch = html.match(
      /"(?:companyName|supplierName)"\s*:\s*"([^"]{2,120})"/i
    );
    if (companyMatch?.[1]) {
      result.supplierName = decodeHtmlEntities(companyMatch[1]);
    }
  }

  if (result.moq <= 1) {
    const moqJsonMatch = html.match(
      /"(?:minOrderQuantity|moq|startQuantity)"\s*:\s*"?(\d{1,6})"?/i
    );
    const moqTextMatch = html.match(
      /(?:Min\.?\s*order|Minimum\s*Order|Commande\s*minimale|MOQ)\s*[:：]?\s*(\d{1,6})/i
    );
    const parsedMoq = parsePositiveInt(moqJsonMatch?.[1] || moqTextMatch?.[1]);
    if (parsedMoq && parsedMoq > 1) {
      result.moq = parsedMoq;
    }
  }

  if (!result.supplierPrice || Number(result.supplierPrice) <= 0) {
    const priceJsonMatch = html.match(
      /"(?:minPrice|promotionPrice|formatPrice)"\s*:\s*"?(?:US\s*\$|\$|€|¥)?\s*(\d+(?:[.,]\d{1,4})?)"?/i
    );
    const priceTextMatch = html.match(
      /(US\s*\$|\$|€|¥)\s*(\d+(?:\.\d{1,2})?)\s*(?:-\s*(?:US\s*\$|\$|€|¥)?\s*\d+(?:\.\d{1,2})?)?/i
    );

    if (priceJsonMatch?.[1]) {
      const p = parseNumericPrice(priceJsonMatch[1]);
      if (p) result.supplierPrice = p;
    } else if (priceTextMatch?.[2]) {
      const p = parseNumericPrice(priceTextMatch[2]);
      if (p) result.supplierPrice = p;
      const c = mapCurrencyCode(priceTextMatch[1]);
      if (c) result.supplierCurrency = c;
    }
  }

  // Galerie d'images supplémentaires sur CDN officiel Alibaba (sc04.alicdn.com/kf/...)
  if (result.images.length < 6) {
    const cdnMatches = html.matchAll(
      /(?:https?:)?\/\/(?:sc0\d|s|img)\.alicdn\.com\/(?:@sc0\d\/)?kf\/[A-Za-z0-9_-]+\.(?:jpe?g|png|webp)(?:_\d+x\d+[^"'\s\\]*)?/gi
    );
    for (const m of cdnMatches) {
      if (result.images.length >= MAX_EXTRACTED_IMAGES) break;
      addUniqueImage(result.images, m[0]);
    }
  }

  // ==========================================================================
  // 5. Enrichissement de la description avec les spécifications extraites
  // ==========================================================================
  if (specsCollector.size > 0) {
    const specsLines = Array.from(specsCollector.entries())
      .slice(0, 20)
      .map(([k, v]) => `• ${k} : ${v}`)
      .join("\n");

    if (!result.description) {
      result.description = `Caractéristiques techniques :\n${specsLines}`;
      result.shortDescription = Array.from(specsCollector.entries())
        .slice(0, 3)
        .map(([k, v]) => `${k}: ${v}`)
        .join(" | ")
        .slice(0, 220);
    } else if (!result.description.includes("Caractéristiques techniques")) {
      result.description = `${result.description}\n\nCaractéristiques techniques :\n${specsLines}`;
    }
  }

  // ==========================================================================
  // 6. Génération propre des variantes à partir des couleurs/tailles réellement extraites
  // ==========================================================================
  if (
    result.variants.length === 0 &&
    (result.colors.length > 0 || result.sizes.length > 0)
  ) {
    const colors = result.colors.length > 0 ? result.colors : [null];
    const sizes = result.sizes.length > 0 ? result.sizes : [null];

    for (const color of colors) {
      for (const size of sizes) {
        if (result.variants.length >= MAX_EXTRACTED_VARIANTS) break;
        const label = [color, size].filter(Boolean).join(" / ");
        if (!label) continue;
        result.variants.push({
          name: label,
          color,
          size,
          sku: null,
          supplierPrice: result.supplierPrice || null,
          stockQuantity: 0,
        });
      }
    }
  }

  return result;
}
