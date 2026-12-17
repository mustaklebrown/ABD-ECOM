export type OrderStatusCode =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "RETURNED";

export type PaymentStatusCode = "PENDING" | "PAID" | "FAILED" | "REFUNDED";

export interface OrderStatusHistoryEntry {
  status: OrderStatusCode;
  at: string;
  note?: string;
  actor?: string;
}

export const ORDER_STATUS_META: Record<
  OrderStatusCode,
  {
    label: string;
    shortLabel: string;
    description: string;
    badgeVariant: "warning" | "accent" | "default" | "success" | "destructive" | "secondary";
  }
> = {
  PENDING: {
    label: "En attente",
    shortLabel: "Reçue",
    description: "Commande enregistrée, en attente de confirmation par notre équipe.",
    badgeVariant: "warning",
  },
  CONFIRMED: {
    label: "Confirmée",
    shortLabel: "Confirmée",
    description: "Commande vérifiée et confirmée par ABD-ECOM.",
    badgeVariant: "accent",
  },
  PROCESSING: {
    label: "En préparation",
    shortLabel: "Préparation",
    description: "Contrôle qualité et emballage de votre colis à Moroni.",
    badgeVariant: "default",
  },
  SHIPPED: {
    label: "Expédiée / En livraison",
    shortLabel: "En cours",
    description: "Votre colis est en route avec notre livreur ou transport inter-îles.",
    badgeVariant: "accent",
  },
  DELIVERED: {
    label: "Livrée",
    shortLabel: "Livrée",
    description: "Colis remis en main propre au destinataire.",
    badgeVariant: "success",
  },
  CANCELLED: {
    label: "Annulée",
    shortLabel: "Annulée",
    description: "Commande annulée.",
    badgeVariant: "destructive",
  },
  RETURNED: {
    label: "Retournée",
    shortLabel: "Retournée",
    description: "Colis retourné à l'entrepôt ABD-ECOM.",
    badgeVariant: "secondary",
  },
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatusCode,
  { label: string; badgeVariant: "warning" | "success" | "destructive" | "secondary" }
> = {
  PENDING: { label: "À encaisser", badgeVariant: "warning" },
  PAID: { label: "Payée", badgeVariant: "success" },
  FAILED: { label: "Échouée", badgeVariant: "destructive" },
  REFUNDED: { label: "Remboursée", badgeVariant: "secondary" },
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  CASH_ON_DELIVERY: "Paiement à la livraison (KMF)",
  MVOLA: "Mvola",
  HURI_MONEY: "Huri Money",
  HOLO: "Holo",
  BANK_TRANSFER: "Virement bancaire",
};

export const ORDER_TIMELINE_STEPS: OrderStatusCode[] = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
];

export function parseOrderStatusHistory(
  raw: unknown,
  fallbackStatus: OrderStatusCode,
  createdAtIso: string
): OrderStatusHistoryEntry[] {
  if (Array.isArray(raw) && raw.length > 0) {
    return raw
      .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === "object"))
      .map((entry) => ({
        status: (String(entry.status || fallbackStatus) as OrderStatusCode),
        at: typeof entry.at === "string" ? entry.at : createdAtIso,
        note: typeof entry.note === "string" ? entry.note : undefined,
        actor: typeof entry.actor === "string" ? entry.actor : undefined,
      }));
  }

  return [
    {
      status: fallbackStatus,
      at: createdAtIso,
      note: ORDER_STATUS_META[fallbackStatus]?.description,
    },
  ];
}
