"use client";

import React, { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Coins,
  MapPin,
  Plane,
  RotateCcw,
  Save,
  Ship,
  SlidersHorizontal,
} from "lucide-react";
import { toast } from "sonner";
import { formatKmf } from "@/lib/currency";
import {
  DEFAULT_SOURCING_ESTIMATOR_SETTINGS,
  estimateChinaToComorosShippingKmf,
  type SourcingEstimatorSettings,
} from "@/modules/logistics/shipping-estimator";
import type { RoundingStrategy } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function SourcingEstimatorConfigCard({
  initialConfig,
}: {
  initialConfig: SourcingEstimatorSettings;
}) {
  const [config, setConfig] = useState<SourcingEstimatorSettings>(initialConfig);
  const [savedSnapshot, setSavedSnapshot] =
    useState<SourcingEstimatorSettings>(initialConfig);
  const [expanded, setExpanded] = useState(true);
  const [saving, setSaving] = useState(false);

  const isDirty = useMemo(
    () => JSON.stringify(config) !== JSON.stringify(savedSnapshot),
    [config, savedSnapshot]
  );

  const previewAir = useMemo(
    () =>
      estimateChinaToComorosShippingKmf({
        unitPrice: "20",
        currency: "USD",
        quantity: 1,
        weightKg: "1",
        shippingMethod: "AIR_EXPRESS",
        island: "Grande Comore (Ngazidja)",
        config,
      }),
    [config]
  );

  function updateField<K extends keyof SourcingEstimatorSettings>(
    key: K,
    value: SourcingEstimatorSettings[K]
  ) {
    setConfig((prev) => ({ ...prev, [key]: value }));
  }

  function handleResetDefaults() {
    setConfig(DEFAULT_SOURCING_ESTIMATOR_SETTINGS);
    toast.info(
      "Valeurs par défaut chargées dans le formulaire. Cliquez sur Enregistrer pour appliquer."
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/sourcing-requests/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Impossible d'enregistrer les tarifs.");
      }

      setConfig(json.data);
      setSavedSnapshot(json.data);
      toast.success(
        json.message || "Tarifs de fret et frais enregistrés !"
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Erreur lors de la sauvegarde."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="border-brand-navy/15 shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg text-brand-navy">
              <SlidersHorizontal className="h-5 w-5 text-brand-orange" />
              Configuration du Fret &amp; Frais — Achat Sur Mesure
            </CardTitle>
            <CardDescription>
              Modifiez les tarifs de fret aérien/maritime, suppléments inter-îles, douane, commission et autres frais appliqués en direct sur la page publique <code>/request</code>.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setExpanded((prev) => !prev)}
          >
            {expanded ? (
              <>
                <ChevronUp className="h-4 w-4" />
                Masquer
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4" />
                Modifier les tarifs
              </>
            )}
          </Button>
        </div>
      </CardHeader>

      {expanded && (
        <CardContent className="pt-2">
          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid gap-4 lg:grid-cols-2">
              {/* Fret Aérien */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-brand-navy">
                  <Plane className="h-4 w-4 text-brand-orange" />
                  Fret Aérien Express
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1">
                    <Label htmlFor="cfg-air-rate" className="text-xs">
                      Tarif / kg (KMF)
                    </Label>
                    <Input
                      id="cfg-air-rate"
                      type="number"
                      min="0"
                      step="100"
                      value={config.airRatePerKgKmf}
                      onChange={(e) =>
                        updateField("airRatePerKgKmf", e.target.value)
                      }
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="cfg-air-min" className="text-xs">
                      Minimum (KMF)
                    </Label>
                    <Input
                      id="cfg-air-min"
                      type="number"
                      min="0"
                      step="100"
                      value={config.airMinFreightKmf}
                      onChange={(e) =>
                        updateField("airMinFreightKmf", e.target.value)
                      }
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="cfg-air-days" className="text-xs">
                      Délai affiché
                    </Label>
                    <Input
                      id="cfg-air-days"
                      type="text"
                      value={config.airEstimatedDays}
                      onChange={(e) =>
                        updateField("airEstimatedDays", e.target.value)
                      }
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Fret Maritime */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-brand-navy">
                  <Ship className="h-4 w-4 text-sky-600" />
                  Fret Maritime Économique
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1">
                    <Label htmlFor="cfg-sea-rate" className="text-xs">
                      Tarif / kg (KMF)
                    </Label>
                    <Input
                      id="cfg-sea-rate"
                      type="number"
                      min="0"
                      step="100"
                      value={config.seaRatePerKgKmf}
                      onChange={(e) =>
                        updateField("seaRatePerKgKmf", e.target.value)
                      }
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="cfg-sea-min" className="text-xs">
                      Minimum (KMF)
                    </Label>
                    <Input
                      id="cfg-sea-min"
                      type="number"
                      min="0"
                      step="100"
                      value={config.seaMinFreightKmf}
                      onChange={(e) =>
                        updateField("seaMinFreightKmf", e.target.value)
                      }
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="cfg-sea-days" className="text-xs">
                      Délai affiché
                    </Label>
                    <Input
                      id="cfg-sea-days"
                      type="text"
                      value={config.seaEstimatedDays}
                      onChange={(e) =>
                        updateField("seaEstimatedDays", e.target.value)
                      }
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Suppléments Inter-Îles */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-brand-navy">
                  <MapPin className="h-4 w-4 text-emerald-600" />
                  Suppléments Inter-Îles (KMF)
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1">
                    <Label htmlFor="cfg-isl-ngazidja" className="text-xs">
                      Grande Comore
                    </Label>
                    <Input
                      id="cfg-isl-ngazidja"
                      type="number"
                      min="0"
                      step="100"
                      value={config.ngazidjaSurchargeKmf}
                      onChange={(e) =>
                        updateField("ngazidjaSurchargeKmf", e.target.value)
                      }
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="cfg-isl-anjouan" className="text-xs">
                      Anjouan
                    </Label>
                    <Input
                      id="cfg-isl-anjouan"
                      type="number"
                      min="0"
                      step="100"
                      value={config.anjouanSurchargeKmf}
                      onChange={(e) =>
                        updateField("anjouanSurchargeKmf", e.target.value)
                      }
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="cfg-isl-moheli" className="text-xs">
                      Mohéli
                    </Label>
                    <Input
                      id="cfg-isl-moheli"
                      type="number"
                      min="0"
                      step="100"
                      value={config.moheliSurchargeKmf}
                      onChange={(e) =>
                        updateField("moheliSurchargeKmf", e.target.value)
                      }
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Douane, Commission Agent & Autres Frais */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-brand-navy">
                  <Coins className="h-4 w-4 text-amber-600" />
                  Douane, Commission &amp; Autres Frais
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1">
                    <Label htmlFor="cfg-customs-pct" className="text-xs">
                      Douane estimée (%)
                    </Label>
                    <Input
                      id="cfg-customs-pct"
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={config.customsPercent}
                      onChange={(e) =>
                        updateField("customsPercent", e.target.value)
                      }
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="cfg-service-pct" className="text-xs">
                      Commission Agent (%)
                    </Label>
                    <Input
                      id="cfg-service-pct"
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={config.serviceFeePercent}
                      onChange={(e) =>
                        updateField("serviceFeePercent", e.target.value)
                      }
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="cfg-service-min" className="text-xs">
                      Min. Agent (KMF)
                    </Label>
                    <Input
                      id="cfg-service-min"
                      type="number"
                      min="0"
                      step="100"
                      value={config.serviceFeeMinKmf}
                      onChange={(e) =>
                        updateField("serviceFeeMinKmf", e.target.value)
                      }
                      required
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1">
                    <Label htmlFor="cfg-other-fee" className="text-xs">
                      Autres frais fixes (KMF)
                    </Label>
                    <Input
                      id="cfg-other-fee"
                      type="number"
                      min="0"
                      step="100"
                      value={config.otherFixedFeeKmf}
                      onChange={(e) =>
                        updateField("otherFixedFeeKmf", e.target.value)
                      }
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="cfg-other-label" className="text-xs">
                      Libellé autres frais
                    </Label>
                    <Input
                      id="cfg-other-label"
                      type="text"
                      value={config.otherFeeLabel}
                      onChange={(e) =>
                        updateField("otherFeeLabel", e.target.value)
                      }
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="cfg-rounding" className="text-xs">
                      Arrondi KMF
                    </Label>
                    <select
                      id="cfg-rounding"
                      value={config.roundingMode}
                      onChange={(e) =>
                        updateField(
                          "roundingMode",
                          e.target.value as RoundingStrategy
                        )
                      }
                      className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold"
                    >
                      <option value="NEAREST_100">100 KMF supérieur</option>
                      <option value="NEAREST_500">500 KMF supérieur</option>
                      <option value="NONE">Sans arrondi (1 KMF)</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Aperçu en direct + Boutons */}
            <div className="flex flex-col gap-3 rounded-xl border border-orange-200 bg-orange-50/70 p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-xs text-slate-700 space-y-0.5">
                <div className="font-bold text-brand-navy">
                  Aperçu simulation (Article 20 USD • 1 kg • Fret Aérien • Grande Comore) :
                </div>
                <div className="text-slate-600">
                  Marchandise {formatKmf(previewAir.goodsCostKmf)} + Fret{" "}
                  {formatKmf(previewAir.internationalFreightKmf)} + Douane{" "}
                  {formatKmf(previewAir.estimatedCustomsKmf)} + Service{" "}
                  {formatKmf(previewAir.serviceFeeKmf)}
                  {Number(previewAir.otherFixedFeeKmf) > 0
                    ? ` + ${previewAir.otherFeeLabel} ${formatKmf(previewAir.otherFixedFeeKmf)}`
                    : ""}{" "}
                  ={" "}
                  <span className="font-mono font-extrabold text-brand-orange">
                    {formatKmf(previewAir.estimatedTotalKmf)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleResetDefaults}
                  disabled={saving}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Réinitialiser par défaut
                </Button>
                <Button
                  type="submit"
                  variant="accent"
                  size="sm"
                  disabled={saving}
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving
                    ? "Enregistrement..."
                    : isDirty
                      ? "Enregistrer les tarifs *"
                      : "Enregistrer les tarifs"}
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      )}
    </Card>
  );
}
