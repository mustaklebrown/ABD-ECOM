import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "https://abd-ecom.km";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/products", "/categories", "/contact", "/orders"],
        disallow: ["/admin/", "/api/", "/login", "/register"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
