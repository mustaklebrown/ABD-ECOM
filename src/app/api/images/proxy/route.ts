import { NextResponse } from "next/server";
import { validateProxyImageUrl } from "@/lib/image-url";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 Mo
const FETCH_TIMEOUT_MS = 12000;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawUrl = searchParams.get("url");

  const check = validateProxyImageUrl(rawUrl);
  if (!check.valid || !check.normalizedUrl) {
    return NextResponse.json(
      { error: check.reason || "URL d'image refusée." },
      { status: 400 }
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const upstream = await fetch(check.normalizedUrl, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
        Referer: "https://www.alibaba.com/",
        "User-Agent":
          "Mozilla/5.0 (compatible; ABD-ECOM-ImageProxy/1.0; +https://abd-ecom.km)",
      },
    });

    clearTimeout(timeout);

    // Re-vérifier l'URL finale après redirection éventuelle (Anti-SSRF)
    if (upstream.url) {
      const finalCheck = validateProxyImageUrl(upstream.url);
      if (!finalCheck.valid) {
        return NextResponse.json(
          { error: "Redirection image bloquée (Protection SSRF)." },
          { status: 403 }
        );
      }
    }

    if (!upstream.ok) {
      return NextResponse.json(
        { error: `Image distante indisponible (HTTP ${upstream.status}).` },
        { status: 502 }
      );
    }

    const contentType = upstream.headers.get("content-type") || "image/jpeg";
    if (!contentType.toLowerCase().startsWith("image/")) {
      return NextResponse.json(
        { error: "La ressource distante n'est pas une image valide." },
        { status: 415 }
      );
    }

    const arrayBuffer = await upstream.arrayBuffer();
    if (arrayBuffer.byteLength === 0 || arrayBuffer.byteLength > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: "Taille d'image invalide ou supérieure à 10 Mo." },
        { status: 413 }
      );
    }

    return new NextResponse(arrayBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      },
    });
  } catch {
    clearTimeout(timeout);
    return NextResponse.json(
      { error: "Impossible de récupérer l'image distante." },
      { status: 504 }
    );
  }
}
