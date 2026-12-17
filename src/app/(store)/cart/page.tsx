import React from "react";
import { CartView } from "@/components/store/cart-view";

export const metadata = {
  title: "Mon Panier — ABD-ECOM Store",
  description: "Consultez vos articles sélectionnés et procédez à la commande en Franc Comorien (KMF).",
};

export default function StoreCartPage() {
  return <CartView />;
}