import React, { Suspense } from "react";
import { OrdersLookupView } from "@/components/store/orders-lookup-view";

export const metadata = {
  title: "Suivi de Commande — ABD-ECOM Store",
  description:
    "Suivez l'état d'acheminement et de livraison de vos commandes aux Comores en temps réel.",
};

export default function StoreOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto px-4 py-16 flex items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-orange border-t-transparent" />
        </div>
      }
    >
      <OrdersLookupView />
    </Suspense>
  );
}
