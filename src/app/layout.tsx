import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { AppProviders } from "@/components/shared/providers";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "ABD-ECOM | Import Manager & Store (Union des Comores - KMF)",
    template: "%s | ABD-ECOM",
  },
  description:
    "Plateforme SaaS d'importation de produits Alibaba, calcul automatisé des prix en Franc Comorien (KMF) et boutique e-commerce pour l'Union des Comores.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className={plusJakarta.variable}>
      <body className="min-h-screen bg-[#F7F9FC] font-sans text-[#050D26]">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
