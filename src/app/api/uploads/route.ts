import { NextResponse } from "next/server";
import { getCurrentUser, hasPermission } from "@/lib/permissions";
import { DEFAULT_TENANT_ID } from "@/lib/prisma";
import { isCloudinaryConfigured, uploadProductImage } from "@/lib/cloudinary";

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 Mo
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || !hasPermission(user.role, "products:write")) {
      return NextResponse.json(
        { error: "Accès refusé. Permission products:write requise." },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Veuillez sélectionner un fichier image valide." },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Format non supporté. Utilisez JPG, PNG, WebP ou AVIF." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "La taille de l'image ne doit pas dépasser 8 Mo." },
        { status: 413 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const dataUri = `data:${file.type};base64,${buffer.toString("base64")}`;
    const tenantId = user.tenantId || DEFAULT_TENANT_ID;

    if (isCloudinaryConfigured) {
      try {
        const uploaded = await uploadProductImage(
          dataUri,
          `abd-ecom/${tenantId}/uploads`
        );
        return NextResponse.json({
          data: {
            url: uploaded.url,
            publicId: uploaded.publicId,
            storage: "CLOUDINARY",
          },
        });
      } catch (err) {
        return NextResponse.json(
          {
            error:
              err instanceof Error
                ? `Échec Cloudinary : ${err.message}`
                : "Échec lors de l'envoi vers Cloudinary.",
          },
          { status: 502 }
        );
      }
    }

    // Si Cloudinary n'est pas configuré et que le fichier est léger (< 1.5 Mo), retour Data URI
    if (file.size <= 1.5 * 1024 * 1024) {
      return NextResponse.json({
        data: {
          url: dataUri,
          publicId: null,
          storage: "INLINE_DATA_URI",
        },
      });
    }

    return NextResponse.json(
      {
        error:
          "Cloudinary n'est pas configuré dans .env pour héberger des fichiers supérieurs à 1,5 Mo.",
      },
      { status: 400 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erreur serveur lors du téléversement de l'image.",
      },
      { status: 500 }
    );
  }
}
