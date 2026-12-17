import React, { Suspense } from "react";
import { CheckoutView } from "@/components/store/checkout-view";

export const metadata = {
  title: "Validation de Commande — ABD-ECOM Store",
  description: "Renseignez vos coordonnées de livraison aux Comores et validez votre commande en KMF.",
};

export default function StoreCheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto px-4 py-16 flex items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-orange border-t-transparent" />
        </div>
      }
    >
      <CheckoutView />
    </Suspense>
  );
}