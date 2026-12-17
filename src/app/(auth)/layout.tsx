import React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Globe2,
  Coins,
  Ship,
  Calculator,
  Store,
} from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#F7F9FC]">
      {/* Colonne identité visuelle ABD-ECOM illustrée */}
      <div className="relative overflow-hidden hidden lg:flex flex-col justify-between bg-brand-cosmic p-12 text-white border-r border-[#FF7A00]/20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#FF7A00]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-10 right-10 h-80 w-80 rounded-full bg-blue-500/15 blur-3xl"
        />

        <div className="relative z-10">
          <Link href="/">
            <BrandLogo
              variant="dark"
              size="lg"
              subtitle="Import Manager & Store • Union des Comores"
            />
          </Link>
        </div>

        <div className="relative z-10 space-y-6 max-w-lg">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#FF7A00]/15 border border-[#FF7A00]/35 px-3.5 py-1.5 text-xs font-semibold text-[#FFD166]">
            <Coins className="h-3.5 w-3.5 text-[#FF9E1B]" />
            Sourcing Alibaba &amp; Tarification Automatisée en KMF
          </div>
          <h1 className="text-3xl font-extrabold leading-tight text-white">
            Le pont technologique entre les usines{" "}
            <span className="text-brand-gradient">Alibaba</span> et le marché des
            Comores.
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Importez vos fiches produits par simple URL, calculez
            automatiquement vos coûts de fret maritime/aérien, frais de douane
            et marges en <strong>Franc Comorien (KMF)</strong> avec{" "}
            <strong>Decimal.js</strong>, puis publiez sur{" "}
            <strong>ABD-ECOM Store</strong>.
          </p>

          {/* Illustration visuelle des 4 piliers de la plateforme */}
          <div className="grid grid-cols-2 gap-3.5 pt-2">
            <div className="rounded-2xl bg-[#0D1B3E]/80 border border-white/10 p-4 hover:border-[#FF7A00]/40 transition-colors">
              <Globe2 className="h-5 w-5 text-[#FF9E1B] mb-2" />
              <h3 className="text-xs font-bold text-white">
                1. Importation Alibaba
              </h3>
              <p className="text-[11px] text-slate-400 mt-1">
                Extraction sécurisée anti-SSRF et synchronisation Cloudinary.
              </p>
            </div>

            <div className="rounded-2xl bg-[#0D1B3E]/80 border border-white/10 p-4 hover:border-[#FF7A00]/40 transition-colors">
              <Ship className="h-5 w-5 text-sky-400 mb-2" />
              <h3 className="text-xs font-bold text-white">
                2. Logistique &amp; Douane
              </h3>
              <p className="text-[11px] text-slate-400 mt-1">
                Intégration native du fret et des taxes douanières comoriennes.
              </p>
            </div>

            <div className="rounded-2xl bg-[#0D1B3E]/80 border border-white/10 p-4 hover:border-[#FF7A00]/40 transition-colors">
              <Calculator className="h-5 w-5 text-emerald-400 mb-2" />
              <h3 className="text-xs font-bold text-white">
                3. Moteur KMF Decimal.js
              </h3>
              <p className="text-[11px] text-slate-400 mt-1">
                Conversion USD/CNY/EUR vers KMF avec arrondi à 100 ou 500 KMF.
              </p>
            </div>

            <div className="rounded-2xl bg-[#0D1B3E]/80 border border-white/10 p-4 hover:border-[#FF7A00]/40 transition-colors">
              <Store className="h-5 w-5 text-[#FFB703] mb-2" />
              <h3 className="text-xs font-bold text-white">
                4. Boutique 3 Îles
              </h3>
              <p className="text-[11px] text-slate-400 mt-1">
                Vente en ligne Grande Comore, Anjouan &amp; Mohéli (Cash on
                Delivery).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400 pt-1">
            <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>
              Authentification Better Auth &amp; Contrôle des rôles RBAC (ADMIN,
              STAFF, CUSTOMER)
            </span>
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          © {new Date().getFullYear()} ABD-ECOM • Architecture SaaS
          Multi-Boutiques (Union des Comores).
        </p>
      </div>

      {/* Colonne Formulaire */}
      <div className="flex flex-col justify-center items-center p-6 sm:p-12">
        <div className="mb-8 lg:hidden">
          <Link href="/">
            <BrandLogo
              variant="light"
              size="md"
              subtitle="Union des Comores • KMF"
            />
          </Link>
        </div>
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
