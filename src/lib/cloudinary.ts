import { v2 as cloudinary } from "cloudinary";
import {
  isHotlinkProtectedImage,
  normalizeDisplayImageUrl,
  validateProxyImageUrl,
} from "@/lib/image-url";

const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

const isCloudinaryConfigured = Boolean(cloudName && apiKey && apiSecret);

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
}

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
  width?: number;
  height?: number;
  format?: string;
}

/**
 * Télécharge une image distante protégée contre le hotlink (ex: alicdn.com)
 * en Data URI base64 afin que Cloudinary reçoive les octets directement
 * sans risquer un refus HTTP 403 du CDN Alibaba.
 */
async function fetchRemoteImageAsDataUri(remoteUrl: string): Promise<string | null> {
  const check = validateProxyImageUrl(remoteUrl);
  if (!check.valid || !check.normalizedUrl) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(check.normalizedUrl, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
        Referer: "https://www.alibaba.com/",
        "User-Agent":
          "Mozilla/5.0 (compatible; ABD-ECOM-MediaSync/1.0; +https://abd-ecom.km)",
      },
    });
    clearTimeout(timeout);

    if (!res.ok) return null;
    const contentType = (res.headers.get("content-type") || "image/jpeg")
      .split(";")[0]
      .trim();
    if (!contentType.toLowerCase().startsWith("image/")) return null;

    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.byteLength === 0 || buf.byteLength > 10 * 1024 * 1024) return null;

    return `data:${contentType};base64,${buf.toString("base64")}`;
  } catch {
    clearTimeout(timeout);
    return null;
  }
}

/**
 * Téléverse une image (URL distante ou Data URI base64) vers Cloudinary
 * dans le dossier dédié au tenant ABD-ECOM.
 */
export async function uploadProductImage(
  fileOrUrl: string,
  folder = "abd-ecom/products"
): Promise<CloudinaryUploadResult> {
  if (!isCloudinaryConfigured) {
    throw new Error(
      "Cloudinary n'est pas configuré. Veuillez renseigner CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY et CLOUDINARY_API_SECRET dans le fichier .env."
    );
  }

  const normalized = normalizeDisplayImageUrl(fileOrUrl) || fileOrUrl;
  let sourceToUpload = normalized;

  // Si l'URL provient d'un CDN Alibaba sensible au Referer, récupérer d'abord les octets côté serveur
  if (
    !normalized.startsWith("data:") &&
    isHotlinkProtectedImage(normalized)
  ) {
    const dataUri = await fetchRemoteImageAsDataUri(normalized);
    if (dataUri) {
      sourceToUpload = dataUri;
    }
  }

  const result = await cloudinary.uploader.upload(sourceToUpload, {
    folder,
    resource_type: "image",
    transformation: [{ quality: "auto:good", fetch_format: "auto" }],
  });

  return {
    url: result.secure_url,
    publicId: result.public_id,
    width: result.width,
    height: result.height,
    format: result.format,
  };
}

/**
 * Supprime une image hébergée sur Cloudinary via son publicId.
 */
export async function deleteProductImage(publicId: string): Promise<boolean> {
  if (!isCloudinaryConfigured || !publicId) {
    return false;
  }

  const result = await cloudinary.uploader.destroy(publicId, {
    resource_type: "image",
  });

  return result.result === "ok";
}

export { cloudinary, isCloudinaryConfigured };
