"use client";

import React, { useState } from "react";
import { ExternalLink, MessageCircle, Globe2, Save } from "lucide-react";
import { toast } from "sonner";
import { formatKmf } from "@/lib/currency";
import { formatDateTimeFr } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export interface AdminSourcingRequestDTO {
  id: string;
  requestNumber: string;
  sourceUrl: string;
  platform: string;
  productName: string;
  quantity: number;
  variantNotes: string | null;
  shippingMethod: string;
  estimatedWeightKg: string;
  estimatedTotalKmf: string;
  quotedPriceKmf: string | null;
  customerName: string;
  customerPhone: string;
  island: string;
  city: string;
  status: "PENDING" | "QUOTED" | "APPROVED" | "ORDERED" | "REJECTED";
  createdAt: string;
}

export function AdminRequestsWorkspace({
  initialRequests,
}: {
  initialRequests: AdminSourcingRequestDTO[];
}) {
  const [requests, setRequests] = useState(initialRequests);
  const [quotes, setQuotes] = useState<Record<string, string>>({});

  async function saveUpdate(
    req: AdminSourcingRequestDTO,
    nextStatus: AdminSourcingRequestDTO["status"],
    quoted?: string
  ) {
    const res = await fetch(`/api/sourcing-requests/${req.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: nextStatus,
        quotedPriceKmf: quoted !== undefined ? quoted : req.quotedPriceKmf,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Impossible de mettre à jour.");
      return;
    }

    setRequests((prev) =>
      prev.map((r) =>
        r.id === req.id
          ? {
              ...r,
              status: json.data.status,
              quotedPriceKmf: json.data.quotedPriceKmf,
            }
          : r
      )
    );
    toast.success(json.message || "Demande mise à jour !");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Globe2 className="h-5 w-5 text-brand-orange" />
          Demandes d&apos;achat sur mesure ({requests.length})
        </CardTitle>
        <CardDescription>
          Devis clients soumis depuis la page publique /request (Alibaba, 1688, AliExpress).
        </CardDescription>
      </CardHeader>
      <CardContent>
        {requests.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
            Aucune demande d&apos;achat sur mesure pour le moment.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>N° &amp; Produit</TableHead>
                <TableHead>Client &amp; Île</TableHead>
                <TableHead>Estimation</TableHead>
                <TableHead>Devis Final (KMF)</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.map((r) => {
                const quoteVal =
                  quotes[r.id] ?? r.quotedPriceKmf ?? r.estimatedTotalKmf;
                const waPhone = r.customerPhone
                  .replace(/[^\d]/g, "")
                  .replace(/^0+/, "")
                  .replace(/^(\d{7})$/, "269$1");
                const waHref = `https://wa.me/${waPhone}?text=${encodeURIComponent(
                  `Bonjour ${r.customerName}, voici votre devis ABD-ECOM pour votre demande #${r.requestNumber} (« ${r.productName} », Qté: ${r.quantity}) : ${formatKmf(quoteVal)} tout compris (fret + douane Comores). Souhaitez-vous valider l'achat ?`
                )}`;

                return (
                  <TableRow key={r.id}>
                    <TableCell>
                      <div className="font-mono text-xs font-bold text-brand-navy">
                        #{r.requestNumber}{" "}
                        <Badge variant="outline" className="text-[10px]">
                          {r.platform}
                        </Badge>
                      </div>
                      <div className="text-sm font-semibold text-slate-900">
                        {r.productName} (x{r.quantity})
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {formatDateTimeFr(r.createdAt)} • {r.shippingMethod} ({r.estimatedWeightKg} kg)
                      </div>
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="font-semibold text-slate-900">{r.customerName}</div>
                      <div className="text-slate-500">{r.customerPhone}</div>
                      <div className="text-slate-500">
                        {r.city} ({r.island})
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {formatKmf(r.estimatedTotalKmf)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <Input
                          type="number"
                          step="100"
                          value={quoteVal}
                          onChange={(e) =>
                            setQuotes((prev) => ({
                              ...prev,
                              [r.id]: e.target.value,
                            }))
                          }
                          className="h-8 w-28 font-mono text-xs"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          title="Enregistrer le devis et passer en QUOTED"
                          onClick={() => saveUpdate(r, "QUOTED", quoteVal)}
                        >
                          <Save className="h-3.5 w-3.5 text-brand-orange" />
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell>
                      <select
                        value={r.status}
                        onChange={(e) =>
                          saveUpdate(
                            r,
                            e.target.value as AdminSourcingRequestDTO["status"]
                          )
                        }
                        className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold"
                      >
                        <option value="PENDING">PENDING</option>
                        <option value="QUOTED">QUOTED</option>
                        <option value="APPROVED">APPROVED</option>
                        <option value="ORDERED">ORDERED</option>
                        <option value="REJECTED">REJECTED</option>
                      </select>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 items-center gap-1 rounded-md bg-emerald-600 px-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
                          title="Envoyer le devis sur WhatsApp"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                        </a>
                        <Button asChild variant="outline" size="sm" title="Ouvrir le lien fournisseur">
                          <a href={r.sourceUrl} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-3.5 w-3.5 text-brand-orange" />
                          </a>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
