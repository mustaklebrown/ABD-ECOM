import React from "react";
import Link from "next/link";
import {
  PhoneCall,
  MessageCircle,
  MapPin,
  Clock,
  Truck,
  Coins,
  ShieldCheck,
  HelpCircle,
} from "lucide-react";
import {
  STORE_PHONE_DISPLAY,
  STORE_PHONE_TEL_HREF,
  STORE_WHATSAPP_DIGITS,
} from "@/lib/store-contact";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = {
  title: "Contact & FAQ — ABD-ECOM Store (Union des Comores)",
  description:
    "Contactez l'équipe ABD-ECOM sur WhatsApp ou par téléphone à Moroni, Mutsamudu et Fomboni.",
};

const FAQ_ITEMS = [
  {
    q: "Comment fonctionne la confirmation obligatoire avant commande ?",
    a: "Avant de valider votre commande sur le site, vous cliquez sur WhatsApp ou Appeler pour confirmer la disponibilité et le créneau de livraison avec notre équipe à Moroni.",
  },
  {
    q: "Quels sont les délais de livraison sur les 3 îles ?",
    a: "Pour les produits en stock local : 24h à 48h sur Grande Comore (Ngazidja), et 2 à 4 jours ouvrés vers Anjouan (Ndzuwani) et Mohéli (Mwali).",
  },
  {
    q: "Les prix en KMF incluent-ils les frais de douane ?",
    a: "Oui, 100 % des prix affichés en Franc Comorien (KMF) intègrent le fret international et le dédouanement comorien. Aucun frais caché à la réception.",
  },
  {
    q: "Comment régler ma commande ?",
    a: "Vous pouvez régler en espèces à la réception de votre colis (Cash on Delivery) ou par Mobile Money (Mvola, Huri Money, Holo).",
  },
];

export default function StoreContactPage() {
  const whatsappHref = `https://wa.me/${STORE_WHATSAPP_DIGITS}?text=${encodeURIComponent(
    "Bonjour ABD-ECOM, j'ai une question concernant une commande ou un produit."
  )}`;

  return (
    <div className="space-y-12 pb-16">
      {/* Hero Contact */}
      <section className="bg-brand-cosmic text-white py-14 border-b border-[#FF7A00]/25">
        <div className="container mx-auto px-4 max-w-4xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#FF7A00]/15 border border-[#FF7A00]/35 px-3 py-1 text-xs font-semibold text-[#FFD166]">
            <MapPin className="h-3.5 w-3.5 text-[#FF9E1B]" />
            Service Client • Union des Comores
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold">
            Contactez l&apos;équipe{" "}
            <span className="text-brand-gradient">ABD-ECOM</span>
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
            Besoin de confirmer une commande, demander un devis d&apos;importation
            Alibaba sur mesure ou suivre un colis ? Notre équipe basée à Moroni
            vous répond rapidement sur WhatsApp et par téléphone.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button asChild variant="accent" size="lg">
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="h-5 w-5" />
                Discuter sur WhatsApp
              </a>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <a href={STORE_PHONE_TEL_HREF}>
                <PhoneCall className="h-4 w-4 text-[#FFB703]" />
                Appeler {STORE_PHONE_DISPLAY}
              </a>
            </Button>
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 max-w-4xl space-y-10">
        {/* Infos pratiques */}
        <div className="grid gap-5 sm:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2 text-brand-navy">
                <PhoneCall className="h-4 w-4 text-brand-orange" />
                Téléphone &amp; WhatsApp
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-slate-600 space-y-1">
              <p className="font-mono font-bold text-brand-navy text-sm">
                {STORE_PHONE_DISPLAY}
              </p>
              <p>Réponse rapide 7j/7 sur WhatsApp</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2 text-brand-navy">
                <Clock className="h-4 w-4 text-brand-orange" />
                Horaires d&apos;ouverture
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-slate-600 space-y-1">
              <p className="font-semibold text-slate-800">Lun – Sam : 08h00 – 19h00</p>
              <p>Heure de Moroni (EAT / UTC+3)</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2 text-brand-navy">
                <Truck className="h-4 w-4 text-brand-orange" />
                Zones livrées
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-slate-600 space-y-1">
              <p className="font-semibold text-slate-800">
                Grande Comore, Anjouan &amp; Mohéli
              </p>
              <p>Livraison domicile ou point relais</p>
            </CardContent>
          </Card>
        </div>

        {/* FAQ */}
        <div className="space-y-4">
          <h2 className="text-xl font-extrabold text-brand-navy flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-brand-orange" />
            Questions fréquentes (FAQ)
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {FAQ_ITEMS.map((item) => (
              <Card key={item.q}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-brand-navy">
                    {item.q}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-slate-600 leading-relaxed">
                  {item.a}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0" />
            <span>
              Vous avez déjà passé commande ? Suivez votre colis en direct avec votre numéro de commande.
            </span>
          </div>
          <Button asChild variant="default" size="sm">
            <Link href="/orders">
              <Coins className="h-4 w-4 text-[#FFB703]" />
              Suivre ma commande
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
