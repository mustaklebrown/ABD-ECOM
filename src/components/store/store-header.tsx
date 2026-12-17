import React from "react";
import Link from "next/link";
import { ShieldCheck, PhoneCall, MapPin, PackageSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/permissions";
import { CartBadge } from "@/components/store/cart-badge";
import { BrandLogo } from "@/components/shared/brand-logo";

export async function StoreHeader() {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md shadow-xs">
      {/* Bandeau supérieur Union des Comores — Bleu Nuit Cosmique */}
      <div className="bg-brand-cosmic text-slate-200 text-xs py-2 px-4 border-b border-[#FF7A00]/20">
        <div className="container mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#FF9E1B]" />
              Livraison Grande Comore, Anjouan &amp; Mohéli
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-slate-300">
              <PhoneCall className="h-3.5 w-3.5 text-[#FF9E1B]" />
              Paiement à la livraison en KMF
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/orders"
              className="hover:text-[#FFB703] transition-colors font-medium"
            >
              Suivre ma commande
            </Link>
            {(user?.role === "ADMIN" || user?.role === "STAFF") && (
              <Link
                href="/admin/dashboard"
                className="inline-flex items-center gap-1 text-[#FFB703] font-semibold hover:underline"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Dashboard Admin
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Navigation principale */}
      <div className="container mx-auto flex h-18 py-2.5 items-center justify-between px-4">
        <Link href="/" className="group transition-transform hover:scale-[1.01]">
          <BrandLogo
            variant="light"
            size="md"
            subtitle="Union des Comores • Prix garantis en KMF"
          />
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-700">
          <Link href="/" className="hover:text-brand-orange transition-colors">
            Accueil
          </Link>
          <Link
            href="/products"
            className="hover:text-brand-orange transition-colors"
          >
            Catalogue
          </Link>
          <Link
            href="/categories"
            className="hover:text-brand-orange transition-colors"
          >
            Catégories
          </Link>
          <Link
            href="/request"
            className="hover:text-brand-orange transition-colors font-bold text-brand-navy"
          >
            Achat sur mesure
          </Link>
          <Link
            href="/orders"
            className="hover:text-brand-orange transition-colors"
          >
            Suivi commande
          </Link>
          <Link
            href="/contact"
            className="hover:text-brand-orange transition-colors"
          >
            Contact
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          <CartBadge />

          {user ? (
            <Button
              asChild
              variant={
                user.role === "ADMIN" || user.role === "STAFF"
                  ? "accent"
                  : "default"
              }
              size="sm"
            >
              <Link
                href={
                  user.role === "ADMIN" || user.role === "STAFF"
                    ? "/admin/dashboard"
                    : "/orders"
                }
              >
                {user.role === "ADMIN" || user.role === "STAFF"
                  ? "Espace Admin"
                  : user.name}
              </Link>
            </Button>
          ) : (
            <Button asChild variant="default" size="sm">
              <Link href="/login">Connexion</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}

export function StoreFooter() {
  return (
    <footer className="relative overflow-hidden border-t-2 border-[#FF7A00]/60 bg-brand-cosmic text-slate-300">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-10 h-64 w-64 rounded-full bg-[#FF7A00]/10 blur-3xl"
      />
      <div className="container relative z-10 mx-auto px-4 py-12 grid gap-8 md:grid-cols-3">
        <div className="space-y-4">
          <BrandLogo
            variant="dark"
            size="md"
            subtitle="Store • Union des Comores (KMF)"
          />
          <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
            Plateforme de vente en ligne et d&apos;importation directe pour l&apos;Union des Comores. Tous nos tarifs sont calculés et affichés en Franc Comorien (KMF), frais de douane inclus.
          </p>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#FFB703] mb-3.5">
            Navigation Boutique
          </h4>
          <ul className="space-y-2.5 text-xs text-slate-300">
            <li>
              <Link href="/products" className="hover:text-[#FFB703] transition-colors">
                Catalogue Produits
              </Link>
            </li>
            <li>
              <Link href="/categories" className="hover:text-[#FFB703] transition-colors">
                Nos Catégories
              </Link>
            </li>
            <li>
              <Link href="/cart" className="hover:text-[#FFB703] transition-colors">
                Mon Panier
              </Link>
            </li>
            <li>
              <Link href="/orders" className="hover:text-[#FFB703] transition-colors">
                Suivi de Commande
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#FFB703] mb-3.5">
            Administration &amp; Sourcing
          </h4>
          <p className="text-xs text-slate-400 mb-4 leading-relaxed">
            Accès réservé aux gestionnaires ABD-ECOM Import Manager.
          </p>
          <Button asChild variant="accent" size="sm">
            <Link href="/admin/dashboard">
              <PackageSearch className="h-4 w-4" />
              Ouvrir ABD-ECOM Import Manager
            </Link>
          </Button>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} <strong className="text-white">ABD-</strong>
        <strong className="text-[#FF9E1B]">ECOM</strong> • Union des Comores (KMF). Tous droits réservés.
      </div>
    </footer>
  );
}
