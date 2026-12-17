import {
  deleteProductImage,
  isCloudinaryConfigured,
  uploadProductImage,
} from '@/lib/cloudinary';
import { normalizeDisplayImageUrl } from '@/lib/image-url';

const MAX_IMAGES_TO_MIRROR = 12;
const UPLOAD_CONCURRENCY = 4;
const UPLOAD_TIMEOUT_MS = 20000;

export interface MirroredImage {
  url: string;
  originalUrl: string;
  cloudinaryPublicId: string | null;
  mirrored: boolean;
}

export interface ImageMirrorReport {
  images: MirroredImage[];
  cloudinaryEnabled: boolean;
  mirroredCount: number;
  failedCount: number;
}

function isMirrorableUrl(raw: string): boolean {
  if (raw.startsWith('data:image/')) return true;
  try {
    const u = new URL(raw);
    // Déjà hébergée chez nous → rien à faire
    if (u.hostname === 'res.cloudinary.com') return false;
    return u.protocol === 'https:';
  } catch {
    return false;
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(
      () => reject(new Error(`Délai d'upload Cloudinary dépassé (${ms / 1000}s)`)),
      ms,
    );
    promise.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      },
    );
  });
}

/**
 * Copie les images d'un produit importé vers Cloudinary (dossier par tenant/produit).
 * - Si Cloudinary n'est pas configuré : les URLs d'origine sont conservées.
 * - Si un upload échoue : l'URL d'origine de cette image est conservée (jamais d'image inventée).
 * L'ordre des images est préservé (la 1ère reste l'image principale).
 */
export async function mirrorImagesToCloudinary(
  imageUrls: string[],
  options: { tenantId: string; productSlug: string },
): Promise<ImageMirrorReport> {
  const unique = Array.from(
    new Set(
      imageUrls
        .map((u) => normalizeDisplayImageUrl(u) || '')
        .filter(Boolean),
    ),
  ).slice(
    0,
    MAX_IMAGES_TO_MIRROR,
  );

  if (!isCloudinaryConfigured) {
    return {
      images: unique.map((u) => ({
        url: u,
        originalUrl: u,
        cloudinaryPublicId: null,
        mirrored: false,
      })),
      cloudinaryEnabled: false,
      mirroredCount: 0,
      failedCount: 0,
    };
  }

  const folder = `abd-ecom/${options.tenantId}/products/${options.productSlug}`;
  const results: MirroredImage[] = new Array(unique.length);
  let cursor = 0;

  async function worker() {
    while (cursor < unique.length) {
      const index = cursor++;
      const original = unique[index];

      if (!isMirrorableUrl(original)) {
        results[index] = {
          url: original,
          originalUrl: original,
          cloudinaryPublicId: null,
          mirrored: false,
        };
        continue;
      }

      try {
        const uploaded = await withTimeout(
          uploadProductImage(original, folder),
          UPLOAD_TIMEOUT_MS,
        );
        results[index] = {
          url: uploaded.url,
          originalUrl: original,
          cloudinaryPublicId: uploaded.publicId,
          mirrored: true,
        };
      } catch (error) {
        console.warn(
          `[ImageMirror] Échec upload Cloudinary pour ${original}:`,
          error instanceof Error ? error.message : error,
        );
        results[index] = {
          url: original,
          originalUrl: original,
          cloudinaryPublicId: null,
          mirrored: false,
        };
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(UPLOAD_CONCURRENCY, unique.length) }, () => worker()),
  );

  const mirroredCount = results.filter((r) => r.mirrored).length;
  const failedCount = results.filter(
    (r) => !r.mirrored && isMirrorableUrl(r.originalUrl),
  ).length;

  return {
    images: results,
    cloudinaryEnabled: true,
    mirroredCount,
    failedCount,
  };
}

/**
 * Supprime de Cloudinary les images téléversées (utilisé si la transaction DB échoue).
 */
export async function rollbackMirroredImages(images: MirroredImage[]): Promise<void> {
  await Promise.all(
    images
      .filter((img) => img.cloudinaryPublicId)
      .map((img) =>
        deleteProductImage(img.cloudinaryPublicId as string).catch(() => false),
      ),
  );
}
