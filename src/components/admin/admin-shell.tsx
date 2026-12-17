"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  DownloadCloud,
  Package,
  FolderTree,
  Calculator,
  Truck,
  ShoppingCart,
  Users,
  Settings,
  ChevronLeft,
  ChevronRight,
  Store,
  LogOut,
  ShieldCheck,
  Menu,
  X,
  Coins,
  BadgePercent,
  Globe2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut } from "@/lib/auth-client";
import { toast } from "sonner";
import { BrandLogo } from "@/components/shared/brand-logo";
import type { SessionUser } from "@/types";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

const ADMIN_NAV_ITEMS: NavItem[] = [
  {
    label: "Tableau de bord",
    href: "/admin/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Import Alibaba",
    href: "/admin/imports",
    icon: DownloadCloud,
    badge: "Sourcing",
  },
  {
    label: "Produits",
    href: "/admin/products",
    icon: Package,
  },
  {
    label: "Catégories",
    href: "/admin/categories",
    icon: FolderTree,
  },
  {
    label: "Moteur de Prix (KMF)",
    href: "/admin/pricing",
    icon: Calculator,
  },
  {
    label: "Devises & Taux KMF",
    href: "/admin/currencies",
    icon: Coins,
  },
  {
    label: "Fournisseurs",
    href: "/admin/suppliers",
    icon: Truck,
  },
  {
    label: "Commandes",
    href: "/admin/orders",
    icon: ShoppingCart,
  },
  {
    label: "Demandes sur mesure",
    href: "/admin/requests",
    icon: Globe2,
    badge: "Agent",
  },
  {
    label: "Codes Promo",
    href: "/admin/coupons",
    icon: BadgePercent,
  },
  {
    label: "Clients",
    href: "/admin/customers",
    icon: Users,
  },
  {
    label: "Paramètres & Devises",
    href: "/admin/settings",
    icon: Settings,
  },
];

const BREADCRUMB_LABELS: Record<string, string> = {
  admin: "Administration",
  dashboard: "Tableau de bord",
  imports: "Importation Alibaba",
  products: "Catalogue Produits",
  categories: "Catégories",
  pricing: "Tarification & Marges KMF",
  currencies: "Gestion des Devises (USD/EUR/CNY -> KMF)",
  suppliers: "Fournisseurs",
  orders: "Commandes Clients",
  customers: "Clients",
  settings: "Paramètres & Taux de Change",
};

export function AdminShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const segments = pathname.split("/").filter(Boolean);

  async function handleSignOut() {
    try {
      await signOut();
      toast.success("Déconnexion réussie.");
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Erreur lors de la déconnexion.");
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Overlay Mobile */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar fixe Desktop & Mobile Drawer */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex h-screen flex-col bg-brand-cosmic border-r border-[#FF7A00]/20 text-white transition-all duration-300 ease-in-out lg:sticky lg:top-0 lg:shrink-0 lg:translate-x-0 print:hidden",
          collapsed ? "lg:w-20" : "lg:w-72",
          mobileOpen ? "translate-x-0 w-72" : "-translate-x-full"
        )}
      >
        {/* Logo & Marque ABD-ECOM */}
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <Link
            href="/admin/dashboard"
            className="flex items-center overflow-hidden"
          >
            <BrandLogo
              variant="dark"
              size="sm"
              showWordmark={!collapsed}
              subtitle="Import Manager • KMF"
            />
          </Link>

          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="hidden lg:flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
            title={collapsed ? "Déplier le menu" : "Réduire le menu"}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="flex lg:hidden h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation principale */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                  isActive
                    ? "bg-gradient-to-r from-[#FF7A00] to-[#FF9E1B] text-white shadow-md shadow-orange-500/25"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                )}
                title={collapsed ? item.label : undefined}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={cn(
                      "h-5 w-5 shrink-0 transition-colors",
                      isActive
                        ? "text-white"
                        : "text-slate-400 group-hover:text-white"
                    )}
                  />
                  {!collapsed && <span>{item.label}</span>}
                </div>
                {!collapsed && item.badge && (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-orange-500/20 text-orange-300"
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Pied de Sidebar : Lien vers ABD-ECOM Store & Tenant */}
        <div className="border-t border-slate-800 p-3 space-y-2">
          <Link
            href="/"
            className={cn(
              "flex items-center gap-3 rounded-xl bg-slate-800/70 px-3 py-2.5 text-xs font-medium text-slate-200 hover:bg-slate-800 hover:text-white transition-colors",
              collapsed && "justify-center"
            )}
            title="Voir la boutique publique ABD-ECOM Store"
          >
            <Store className="h-4 w-4 shrink-0 text-orange-400" />
            {!collapsed && (
              <div className="flex flex-col">
                <span className="font-semibold">ABD-ECOM Store</span>
                <span className="text-[11px] text-slate-400">
                  Boutique publique (Comores)
                </span>
              </div>
            )}
          </Link>
        </div>
      </aside>

      {/* Zone principale (Header + Contenu) */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Header Administrateur avec Breadcrumbs & Profil */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 sm:px-6 backdrop-blur-xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
              aria-label="Ouvrir le menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Breadcrumbs */}
            <nav
              aria-label="Fil d'Ariane"
              className="flex items-center gap-2 text-sm"
            >
              {segments.map((seg, idx) => {
                const label = BREADCRUMB_LABELS[seg] || seg;
                const isLast = idx === segments.length - 1;
                return (
                  <React.Fragment key={`${seg}-${idx}`}>
                    {idx > 0 && <span className="text-slate-300">/</span>}
                    <span
                      className={cn(
                        isLast
                          ? "font-semibold text-slate-900"
                          : "hidden sm:inline text-slate-500"
                      )}
                    >
                      {label}
                    </span>
                  </React.Fragment>
                );
              })}
            </nav>
          </div>

          {/* Actions & Profil Administrateur */}
          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700">
              <Coins className="h-3.5 w-3.5 text-brand-orange" />
              <span>Devise :</span>
              <strong className="text-brand-navy">KMF (Franc Comorien)</strong>
            </div>

            <Button asChild variant="accent" size="sm" className="hidden sm:inline-flex">
              <Link href="/admin/imports">
                <DownloadCloud className="h-4 w-4" />
                Importer depuis Alibaba
              </Link>
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-left text-sm hover:bg-slate-50 transition-colors"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-navy text-xs font-bold text-white">
                    {user.name
                      ? user.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .slice(0, 2)
                          .toUpperCase()
                      : "AD"}
                  </div>
                  <div className="hidden sm:flex flex-col">
                    <span className="text-xs font-semibold text-slate-900 leading-tight">
                      {user.name}
                    </span>
                    <span className="text-[10px] font-medium text-brand-orange">
                      {user.role}
                    </span>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel>
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-semibold text-slate-900">
                      {user.name}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {user.email}
                    </p>
                    <div className="pt-1 flex items-center gap-1.5">
                      <Badge variant="accent" className="text-[10px]">
                        <ShieldCheck className="mr-1 h-3 w-3" />
                        Rôle : {user.role}
                      </Badge>
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/admin/settings">Paramètres & Taux KMF</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/">Voir la boutique publique</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleSignOut}
                  className="text-red-600 focus:bg-red-50 focus:text-red-700"
                >
                  <LogOut className="h-4 w-4" />
                  Se déconnecter
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Contenu de la page */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
