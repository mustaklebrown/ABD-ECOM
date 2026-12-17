"use client";

import React from "react";
import { MessageCircle } from "lucide-react";
import { STORE_WHATSAPP_DIGITS } from "@/lib/store-contact";

export function WhatsAppFloatButton() {
  const href = `https://wa.me/${STORE_WHATSAPP_DIGITS}?text=${encodeURIComponent(
    "Bonjour ABD-ECOM, j'ai besoin d'assistance sur votre boutique."
  )}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contacter ABD-ECOM sur WhatsApp"
      className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-xs font-bold text-white shadow-xl shadow-emerald-600/30 hover:bg-emerald-700 hover:scale-105 transition-all print:hidden"
    >
      <MessageCircle className="h-5 w-5" />
      <span className="hidden sm:inline">WhatsApp ABD-ECOM</span>
    </a>
  );
}
