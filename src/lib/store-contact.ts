export const STORE_PHONE_DISPLAY =
  process.env.NEXT_PUBLIC_STORE_PHONE?.trim() || "+269 321 00 00";

export const STORE_WHATSAPP_DIGITS = (
  process.env.NEXT_PUBLIC_STORE_WHATSAPP?.trim() || STORE_PHONE_DISPLAY
).replace(/[^\d]/g, "");

export const STORE_PHONE_TEL_HREF = `tel:${STORE_PHONE_DISPLAY.replace(/\s+/g, "")}`;

export function buildWhatsAppOrderConfirmationUrl(params: {
  customerName?: string;
  customerPhone?: string;
  island?: string;
  city?: string;
  deliveryAddress?: string;
  totalFormattedKmf: string;
  items: Array<{ name: string; quantity: number }>;
}): string {
  const itemsLines = params.items
    .map((i) => `- ${i.name} (x${i.quantity})`)
    .join("\n");

  const lines = [
    "Bonjour ABD-ECOM, je souhaite confirmer ma commande avant validation :",
    "",
    params.customerName ? `Client : ${params.customerName}` : null,
    params.customerPhone ? `Téléphone : ${params.customerPhone}` : null,
    params.city || params.island
      ? `Destination : ${[params.city, params.island].filter(Boolean).join(" — ")}`
      : null,
    params.deliveryAddress ? `Adresse : ${params.deliveryAddress}` : null,
    "",
    "Articles :",
    itemsLines,
    "",
    `Total estimé : ${params.totalFormattedKmf}`,
  ].filter((line): line is string => line !== null);

  return `https://wa.me/${STORE_WHATSAPP_DIGITS}?text=${encodeURIComponent(
    lines.join("\n")
  )}`;
}
