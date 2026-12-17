import { z } from "zod";

const ALLOWED_ALIBABA_HOST_SUFFIXES = [
  "alibaba.com",
  "1688.com",
  "aliexpress.com",
];

const PRIVATE_OR_RESERVED_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^172\.(1[6-9]|2[0-9]|3[0-1])\./,
  /^192\.168\./,
  /^169\.254\./,
  /^0\./,
  /^100\.(6[4-9]|[7-9][0-9]|1[0-1][0-9]|12[0-7])\./,
  /^198\.1[89]\./,
  /^\[?::1\]?$/,
  /^\[?::\]?$/,
  /^\[?fc00:/i,
  /^\[?fd00:/i,
  /^\[?fe80:/i,
  /\.local$/i,
  /\.internal$/i,
  /\.localhost$/i,
];

export interface AlibabaUrlValidationResult {
  valid: boolean;
  normalizedUrl?: string;
  hostname?: string;
  extractedSlugTitle?: string;
  extractedExternalId?: string;
  reason?: string;
}

/**
 * Extrait un titre indicatif lisible et l'identifiant externe éventuel
 * directement depuis la structure de l'URL Alibaba (sans inventer de données).
 * Exemple : /product-detail/Smart-Watch-Series-9_1600987654321.html
 */
export function parseAlibabaUrlPathHints(pathname: string): {
  extractedSlugTitle?: string;
  extractedExternalId?: string;
} {
  try {
    const decoded = decodeURIComponent(pathname);
    const idMatch = decoded.match(
      /(?:_|\/item\/|\/product\/|-)(\d{8,20})(?:\.html|\/|$)/i
    );
    const extractedExternalId = idMatch?.[1];

    const detailMatch =
      decoded.match(/\/(?:product-detail|p-detail)\/([^/?#]+?)(?:_\d+|-\d{8,20})?(?:\.html)?$/i) ||
      decoded.match(/\/product\/\d{8,20}\/([^/?#]+?)(?:\.html)?$/i);

    if (detailMatch?.[1]) {
      const cleaned = detailMatch[1]
        .replace(/[-_]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      if (cleaned.length >= 3) {
        return {
          extractedSlugTitle: cleaned,
          extractedExternalId,
        };
      }
    }

    return { extractedExternalId };
  } catch {
    return {};
  }
}

/**
 * Valide strictement une URL Alibaba et protège contre les attaques SSRF.
 */
export function isSafeAlibabaUrl(rawUrl: string): AlibabaUrlValidationResult {
  if (!rawUrl || typeof rawUrl !== "string") {
    return {
      valid: false,
      reason: "Veuillez fournir une URL Alibaba.",
    };
  }

  const trimmed = rawUrl.trim();
  if (trimmed.length > 2048) {
    return {
      valid: false,
      reason: "L'URL dépasse la longueur maximale autorisée (2048 caractères).",
    };
  }

  try {
    const parsed = new URL(trimmed);

    if (parsed.protocol !== "https:") {
      return {
        valid: false,
        reason: "Seules les URL sécurisées en HTTPS sont autorisées.",
      };
    }

    if (parsed.username || parsed.password) {
      return {
        valid: false,
        reason: "Les identifiants intégrés dans l'URL sont interdits (Protection SSRF).",
      };
    }

    if (parsed.port && parsed.port !== "443") {
      return {
        valid: false,
        reason: "Seul le port HTTPS standard (443) est autorisé.",
      };
    }

    const hostname = parsed.hostname.toLowerCase();

    // Protection SSRF : blocage strict des hôtes locaux et IP privées / métadonnées cloud
    if (PRIVATE_OR_RESERVED_HOST_PATTERNS.some((regex) => regex.test(hostname))) {
      return {
        valid: false,
        reason: "Hôte local ou adresse réseau interne interdite (Protection SSRF).",
      };
    }

    // Interdiction des adresses IPv4 brutes
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
      return {
        valid: false,
        reason: "Les adresses IP directes ne sont pas autorisées.",
      };
    }

    const isAllowedDomain = ALLOWED_ALIBABA_HOST_SUFFIXES.some(
      (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
    );

    if (!isAllowedDomain) {
      return {
        valid: false,
        reason:
          "L'URL doit provenir d'un domaine officiel Alibaba (ex: www.alibaba.com, french.alibaba.com, 1688.com).",
      };
    }

    // Nettoyage des paramètres de tracking superflus tout en gardant l'URL canonique
    parsed.hash = "";
    const hints = parseAlibabaUrlPathHints(parsed.pathname);

    return {
      valid: true,
      normalizedUrl: parsed.toString(),
      hostname,
      ...hints,
    };
  } catch {
    return {
      valid: false,
      reason: "Format d'URL invalide.",
    };
  }
}

export const alibabaImportUrlSchema = z
  .string()
  .trim()
  .min(10, "Veuillez saisir une URL Alibaba valide.")
  .refine((val) => isSafeAlibabaUrl(val).valid, {
    message:
      "URL non autorisée. Utilisez uniquement un lien produit HTTPS officiel Alibaba.com.",
  });
