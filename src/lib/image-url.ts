const ALLOWED_PROXY_IMAGE_SUFFIXES = [
  "alicdn.com",
  "alibaba.com",
  "1688.com",
  "aliexpress-media.com",
  "cloudinary.com",
];

const HOTLINK_SENSITIVE_SUFFIXES = [
  "alicdn.com",
  "1688.com",
  "aliexpress-media.com",
];

const PRIVATE_HOST_PATTERNS = [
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

export const PRODUCT_IMAGE_PLACEHOLDER = "/images/placeholder-product.svg";

/**
 * Normalise toute URL d'image (locale, Cloudinary, Alibaba CDN ou Data URI)
 * pour garantir un affichage propre dans le navigateur :
 * - Convertit `//sc04.alicdn.com/...` en `https://...`
 * - Force HTTPS sur les domaines distants connus
 * - Supprime les suffixes de miniatures Alibaba (`_50x50.jpg`, `_220x220xz.jpg`, `_q50.jpg`)
 * - Assure le préfixe `/` pour les chemins publics locaux `images/...`
 */
export function normalizeDisplayImageUrl(
  raw: string | null | undefined
): string | null {
  if (!raw || typeof raw !== "string") return null;

  const cleaned = raw
    .trim()
    .replace(/\\u002F/gi, "/")
    .replace(/\\\//g, "/");

  if (!cleaned) return null;

  if (cleaned.startsWith("data:image/")) {
    return cleaned;
  }

  if (cleaned.startsWith("/")) {
    if (!cleaned.startsWith("//")) {
      return cleaned;
    }
  } else if (cleaned.startsWith("images/")) {
    return `/${cleaned}`;
  }

  const candidate = cleaned.startsWith("//") ? `https:${cleaned}` : cleaned;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }

    // Rejeter les liens de pages web HTML (ex: fiche produit Alibaba collée par erreur dans le champ image)
    const lowerPath = parsed.pathname.toLowerCase();
    if (
      /\.(html?|php|aspx?|jsp)$/i.test(lowerPath) ||
      lowerPath.includes("/product-detail/") ||
      lowerPath.includes("/p-detail/")
    ) {
      return null;
    }

    parsed.protocol = "https:";

    const host = parsed.hostname.toLowerCase();
    if (
      HOTLINK_SENSITIVE_SUFFIXES.some(
        (s) => host === s || host.endsWith(`.${s}`)
      )
    ) {
      parsed.pathname = parsed.pathname
        .replace(/(\.(?:jpe?g|png|webp))_\d+x\d+[^/]*$/i, "$1")
        .replace(/(\.(?:jpe?g|png|webp))_q\d+[^/]*$/i, "$1");
    }

    return parsed.toString();
  } catch {
    return null;
  }
}

export function isHotlinkProtectedImage(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    return HOTLINK_SENSITIVE_SUFFIXES.some(
      (suffix) => host === suffix || host.endsWith(`.${suffix}`)
    );
  } catch {
    return false;
  }
}

export function buildProxiedImageUrl(remoteUrl: string): string {
  return `/api/images/proxy?url=${encodeURIComponent(remoteUrl)}`;
}

/**
 * Valide strictement une URL d'image externe avant tout téléchargement serveur (Anti-SSRF).
 */
export function validateProxyImageUrl(rawUrl: string | null | undefined): {
  valid: boolean;
  normalizedUrl?: string;
  reason?: string;
} {
  const normalized = normalizeDisplayImageUrl(rawUrl);
  if (!normalized || normalized.startsWith("/") || normalized.startsWith("data:")) {
    return { valid: false, reason: "URL d'image distante invalide." };
  }

  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== "https:") {
      return { valid: false, reason: "Seul le protocole HTTPS est autorisé." };
    }
    if (parsed.username || parsed.password) {
      return { valid: false, reason: "Identifiants dans l'URL interdits." };
    }
    if (parsed.port && parsed.port !== "443") {
      return { valid: false, reason: "Port non standard interdit." };
    }

    const host = parsed.hostname.toLowerCase();
    if (PRIVATE_HOST_PATTERNS.some((r) => r.test(host))) {
      return { valid: false, reason: "Hôte interne interdit (Protection SSRF)." };
    }
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
      return { valid: false, reason: "Adresse IP directe interdite." };
    }

    const allowed = ALLOWED_PROXY_IMAGE_SUFFIXES.some(
      (suffix) => host === suffix || host.endsWith(`.${suffix}`)
    );
    if (!allowed) {
      return {
        valid: false,
        reason: "Domaine d'image non autorisé par le proxy ABD-ECOM.",
      };
    }

    return { valid: true, normalizedUrl: parsed.toString() };
  } catch {
    return { valid: false, reason: "Format d'URL invalide." };
  }
}
