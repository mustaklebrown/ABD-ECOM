import { isSafeAlibabaUrl } from './url-validator';
import { parsePublicAlibabaHtmlMetadata } from './alibaba-html-parser';
import type { SupportedCurrency } from '@/types';
import type { ImportedVariantInput } from './importer.schema';

export { parsePublicAlibabaHtmlMetadata };

export type ImportExecutionStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'FAILED'
  | 'NEEDS_MANUAL_INPUT';

export type ImportAdapterMethod =
  | 'OFFICIAL_API'
  | 'AUTHORIZED_EXTRACTOR'
  | 'MANUAL';

export interface AlibabaProductPreviewData {
  sourceUrl: string;
  externalProductId: string | null;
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
}

export interface AlibabaExtractionResult {
  status: ImportExecutionStatus;
  method: ImportAdapterMethod;
  message: string;
  missingFields: string[];
  preview: AlibabaProductPreviewData;
}

/**
 * Interface technique obligatoire AlibabaAdapter (Section 6 du cahier des charges)
 * Permet d'intégrer plusieurs méthodes d'importation :
 * 1. API officielle Alibaba lorsque l'accès est autorisé (OFFICIAL_API)
 * 2. Extraction de métadonnées publiques autorisée (AUTHORIZED_EXTRACTOR)
 * 3. Saisie manuelle en cas d'indisponibilité ou restriction (MANUAL)
 */
export interface AlibabaAdapter {
  readonly method: ImportAdapterMethod;
  isAvailable(): boolean;
  extractProduct(url: string): Promise<AlibabaExtractionResult>;
}

const EXTRACTION_TIMEOUT_MS = 12000;

function createEmptyPreview(
  sourceUrl: string,
  slugTitle?: string,
  externalId?: string,
): AlibabaProductPreviewData {
  return {
    sourceUrl,
    externalProductId: externalId ?? null,
    name: slugTitle || '',
    shortDescription: '',
    description: '',
    images: [],
    supplierPrice: '',
    supplierCurrency: 'USD',
    moq: 1,
    colors: [],
    sizes: [],
    variants: [],
    supplierName: '',
    supplierCountry: 'Chine',
  };
}

function detectAntiBotOrAuthGate(html: string, finalUrl: string): boolean {
  const lowerUrl = finalUrl.toLowerCase();
  if (
    lowerUrl.includes('login.alibaba.com') ||
    lowerUrl.includes('passport.alibaba.com') ||
    lowerUrl.includes('/punish') ||
    lowerUrl.includes('sec.alibaba.com')
  ) {
    return true;
  }

  const snippet = html.slice(0, 15000).toLowerCase();
  return (
    snippet.includes('baxia-dialog') ||
    snippet.includes('nc_scale') ||
    snippet.includes('rgv587_flag') ||
    snippet.includes('punish-page') ||
    (snippet.includes('captcha') && !snippet.includes('og:title'))
  );
}

function computeMissingFields(preview: AlibabaProductPreviewData): string[] {
  const missing: string[] = [];
  if (!preview.name.trim()) missing.push('Nom du produit');
  if (!preview.supplierPrice.trim() || Number(preview.supplierPrice) <= 0) {
    missing.push('Prix fournisseur');
  }
  if (!preview.supplierName.trim()) missing.push('Nom du fournisseur');
  if (preview.images.length === 0) missing.push('Images du produit');
  return missing;
}

function buildExtractedSummary(preview: AlibabaProductPreviewData): string {
  const parts: string[] = [];
  if (preview.name) parts.push('nom');
  if (preview.images.length > 0) parts.push(`${preview.images.length} image(s)`);
  if (preview.supplierPrice && Number(preview.supplierPrice) > 0) {
    parts.push(`prix (${preview.supplierPrice} ${preview.supplierCurrency})`);
  }
  if (preview.moq > 1) parts.push(`MOQ ${preview.moq}`);
  if (preview.colors.length > 0) parts.push(`${preview.colors.length} couleur(s)`);
  if (preview.sizes.length > 0) parts.push(`${preview.sizes.length} taille(s)`);
  if (preview.variants.length > 0) parts.push(`${preview.variants.length} variante(s)`);
  if (preview.supplierName) parts.push('fournisseur');
  return parts.join(', ');
}

// ============================================================================
// 1. ADAPTATEUR API OFFICIELLE ALIBABA (OFFICIAL_API)
// ============================================================================

export class OfficialAlibabaApiAdapter implements AlibabaAdapter {
  readonly method: ImportAdapterMethod = 'OFFICIAL_API';

  isAvailable(): boolean {
    return Boolean(
      process.env.ALIBABA_CLIENT_ID?.trim() &&
        process.env.ALIBABA_CLIENT_SECRET?.trim(),
    );
  }

  async extractProduct(url: string): Promise<AlibabaExtractionResult> {
    const validation = isSafeAlibabaUrl(url);
    if (!validation.valid || !validation.normalizedUrl) {
      return {
        status: 'FAILED',
        method: this.method,
        message: validation.reason || 'URL Alibaba invalide.',
        missingFields: [],
        preview: createEmptyPreview(url),
      };
    }

    const basePreview = createEmptyPreview(
      validation.normalizedUrl,
      validation.extractedSlugTitle,
      validation.extractedExternalId,
    );

    if (!this.isAvailable()) {
      return {
        status: 'NEEDS_MANUAL_INPUT',
        method: this.method,
        message:
          "Les clés ALIBABA_CLIENT_ID et ALIBABA_CLIENT_SECRET ne sont pas configurées dans .env. Bascule vers le mode d'extraction ou saisie manuelle.",
        missingFields: computeMissingFields(basePreview),
        preview: basePreview,
      };
    }

    return {
      status: 'NEEDS_MANUAL_INPUT',
      method: this.method,
      message:
        "Identifiants API Alibaba détectés, mais l'autorisation OAuth partenaire requiert une validation. Complétez ou vérifiez l'aperçu ci-dessous.",
      missingFields: computeMissingFields(basePreview),
      preview: basePreview,
    };
  }
}

// ============================================================================
// 2. ADAPTATEUR EXTRACTION DE MÉTADONNÉES AUTORISÉE (AUTHORIZED_EXTRACTOR)
// ============================================================================

export class AuthorizedMetadataAlibabaAdapter implements AlibabaAdapter {
  readonly method: ImportAdapterMethod = 'AUTHORIZED_EXTRACTOR';

  isAvailable(): boolean {
    return true;
  }

  async extractProduct(url: string): Promise<AlibabaExtractionResult> {
    const validation = isSafeAlibabaUrl(url);
    if (!validation.valid || !validation.normalizedUrl) {
      return {
        status: 'FAILED',
        method: this.method,
        message: validation.reason || 'URL Alibaba refusée.',
        missingFields: [],
        preview: createEmptyPreview(url),
      };
    }

    const basePreview = createEmptyPreview(
      validation.normalizedUrl,
      validation.extractedSlugTitle,
      validation.extractedExternalId,
    );

    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => controller.abort(),
      EXTRACTION_TIMEOUT_MS,
    );

    try {
      const response = await fetch(validation.normalizedUrl, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          Accept:
            'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7',
          'User-Agent': 'ABD-ECOM-ImportManager/1.0 (+https://abd-ecom.km)',
        },
      });

      clearTimeout(timeoutId);

      // Re-vérification SSRF de l'URL finale après redirection éventuelle
      if (response.url) {
        const finalUrlCheck = isSafeAlibabaUrl(response.url);
        if (!finalUrlCheck.valid) {
          return {
            status: 'FAILED',
            method: this.method,
            message:
              'Redirection vers un domaine externe non autorisé bloquée (Protection SSRF).',
            missingFields: computeMissingFields(basePreview),
            preview: basePreview,
          };
        }
      }

      if (!response.ok) {
        return {
          status: 'NEEDS_MANUAL_INPUT',
          method: this.method,
          message: `Le serveur Alibaba a répondu avec le statut HTTP ${response.status}. Conformément aux règles de sécurité, aucune protection n'est contournée : vous pouvez coller le code source HTML de la page ouverte dans votre navigateur ou compléter l'aperçu manuellement.`,
          missingFields: computeMissingFields(basePreview),
          preview: basePreview,
        };
      }

      const html = await response.text();

      // Respect strict des protections anti-bot / authentification Alibaba
      if (
        detectAntiBotOrAuthGate(html, response.url || validation.normalizedUrl)
      ) {
        return {
          status: 'NEEDS_MANUAL_INPUT',
          method: this.method,
          message:
            "Alibaba requiert une vérification d'accès sur cette requête serveur. Aucun contournement n'est effectué : vous pouvez soit coller le code source HTML de la page Alibaba ouverte dans votre navigateur pour tout extraire automatiquement, soit compléter les champs manquants.",
          missingFields: computeMissingFields(basePreview),
          preview: basePreview,
        };
      }

      const populatedPreview = parsePublicAlibabaHtmlMetadata(
        html,
        basePreview,
      );
      const missingFields = computeMissingFields(populatedPreview);
      const extractedSummary = buildExtractedSummary(populatedPreview);

      if (missingFields.length === 0) {
        return {
          status: 'COMPLETED',
          method: this.method,
          message: `Toutes les données publiques ont été extraites depuis le lien Alibaba (${extractedSummary}). Vérifiez l'aperçu avant de confirmer en DRAFT.`,
          missingFields: [],
          preview: populatedPreview,
        };
      }

      return {
        status: 'NEEDS_MANUAL_INPUT',
        method: this.method,
        message: `Extraction partielle réussie (${extractedSummary || 'titre URL'}). Champs restant à vérifier : ${missingFields.join(
          ', ',
        )}.`,
        missingFields,
        preview: populatedPreview,
      };
    } catch (error) {
      clearTimeout(timeoutId);
      const isAbort =
        error instanceof Error &&
        (error.name === 'AbortError' || error.message.includes('aborted'));

      return {
        status: 'NEEDS_MANUAL_INPUT',
        method: this.method,
        message: isAbort
          ? `Délai d'attente dépassé (${
              EXTRACTION_TIMEOUT_MS / 1000
            }s) lors de la connexion à Alibaba. Utilisez l'analyse du code source HTML ou complétez les champs dans l'aperçu.`
          : "Connexion directe à Alibaba indisponible depuis cet environnement. Utilisez l'analyse du code source HTML ou complétez la fiche produit ci-dessous.",
        missingFields: computeMissingFields(basePreview),
        preview: basePreview,
      };
    }
  }

  /**
   * Parse directement le code source HTML public fourni par l'administrateur
   * pour une URL Alibaba déjà validée (sans contourner aucune protection).
   */
  extractFromProvidedHtml(
    url: string,
    rawHtml: string,
  ): AlibabaExtractionResult {
    const validation = isSafeAlibabaUrl(url);
    if (!validation.valid || !validation.normalizedUrl) {
      return {
        status: 'FAILED',
        method: this.method,
        message: validation.reason || 'URL Alibaba refusée.',
        missingFields: [],
        preview: createEmptyPreview(url),
      };
    }

    const basePreview = createEmptyPreview(
      validation.normalizedUrl,
      validation.extractedSlugTitle,
      validation.extractedExternalId,
    );

    const populatedPreview = parsePublicAlibabaHtmlMetadata(
      rawHtml,
      basePreview,
    );
    const missingFields = computeMissingFields(populatedPreview);
    const extractedSummary = buildExtractedSummary(populatedPreview);

    if (missingFields.length === 0) {
      return {
        status: 'COMPLETED',
        method: this.method,
        message: `Extraction complète réussie depuis le code source de la page Alibaba (${extractedSummary}).`,
        missingFields: [],
        preview: populatedPreview,
      };
    }

    return {
      status: 'NEEDS_MANUAL_INPUT',
      method: this.method,
      message: `Données extraites (${extractedSummary || 'aucune'}). Champs restant à compléter : ${missingFields.join(
        ', ',
      )}.`,
      missingFields,
      preview: populatedPreview,
    };
  }
}

// ============================================================================
// 3. ADAPTATEUR SAISIE MANUELLE ASSISTÉE (MANUAL)
// ============================================================================

export class ManualAlibabaAdapter implements AlibabaAdapter {
  readonly method: ImportAdapterMethod = 'MANUAL';

  isAvailable(): boolean {
    return true;
  }

  async extractProduct(url: string): Promise<AlibabaExtractionResult> {
    const validation = isSafeAlibabaUrl(url);
    if (!validation.valid || !validation.normalizedUrl) {
      return {
        status: 'FAILED',
        method: this.method,
        message: validation.reason || 'URL Alibaba invalide.',
        missingFields: [],
        preview: createEmptyPreview(url),
      };
    }

    const preview = createEmptyPreview(
      validation.normalizedUrl,
      validation.extractedSlugTitle,
      validation.extractedExternalId,
    );

    return {
      status: 'NEEDS_MANUAL_INPUT',
      method: this.method,
      message:
        "Mode saisie manuelle sélectionné. L'URL originale et le titre extrait du lien ont été préparés : complétez les informations produit avant de confirmer l'enregistrement en DRAFT.",
      missingFields: computeMissingFields(preview),
      preview,
    };
  }
}

// ============================================================================
// ORCHESTRATEUR D'IMPORTATION ALIBABA
// ============================================================================

export class AlibabaImportOrchestrator {
  private readonly officialAdapter = new OfficialAlibabaApiAdapter();
  private readonly extractorAdapter = new AuthorizedMetadataAlibabaAdapter();
  private readonly manualAdapter = new ManualAlibabaAdapter();

  async runExtraction(
    url: string,
    preferredMethod:
      | 'AUTO'
      | 'OFFICIAL_API'
      | 'AUTHORIZED_EXTRACTOR'
      | 'MANUAL' = 'AUTO',
    providedHtml?: string,
  ): Promise<AlibabaExtractionResult> {
    const validation = isSafeAlibabaUrl(url);
    if (!validation.valid || !validation.normalizedUrl) {
      return {
        status: 'FAILED',
        method: 'AUTHORIZED_EXTRACTOR',
        message:
          validation.reason ||
          'URL non autorisée. Veuillez fournir un lien HTTPS officiel Alibaba.',
        missingFields: [],
        preview: createEmptyPreview(url),
      };
    }

    if (providedHtml && providedHtml.trim().length > 50) {
      return this.extractorAdapter.extractFromProvidedHtml(
        validation.normalizedUrl,
        providedHtml,
      );
    }

    if (preferredMethod === 'MANUAL') {
      return this.manualAdapter.extractProduct(validation.normalizedUrl);
    }

    if (preferredMethod === 'OFFICIAL_API') {
      if (this.officialAdapter.isAvailable()) {
        return this.officialAdapter.extractProduct(validation.normalizedUrl);
      }
      const fallback = await this.extractorAdapter.extractProduct(
        validation.normalizedUrl,
      );
      return {
        ...fallback,
        message: `Clés API officielles Alibaba non configurées — bascule automatique : ${fallback.message}`,
      };
    }

    // Mode AUTO ou AUTHORIZED_EXTRACTOR
    if (preferredMethod === 'AUTO' && this.officialAdapter.isAvailable()) {
      const officialRes = await this.officialAdapter.extractProduct(
        validation.normalizedUrl,
      );
      if (officialRes.status === 'COMPLETED') {
        return officialRes;
      }
    }

    return this.extractorAdapter.extractProduct(validation.normalizedUrl);
  }
}

export const alibabaOrchestrator = new AlibabaImportOrchestrator();
