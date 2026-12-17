import { z } from "zod";

const positiveOrZeroDecimalString = z
  .union([z.string(), z.number()])
  .transform((val) => String(val).trim())
  .refine((val) => {
    if (val === "") return false;
    const num = Number(val);
    return !Number.isNaN(num) && Number.isFinite(num) && num >= 0;
  }, "Le montant doit être un nombre positif ou nul.");

const strictlyPositiveDecimalString = z
  .union([z.string(), z.number()])
  .transform((val) => String(val).trim())
  .refine((val) => {
    if (val === "") return false;
    const num = Number(val);
    return !Number.isNaN(num) && Number.isFinite(num) && num > 0;
  }, "La valeur doit être strictement supérieure à 0.");

export const pricingSimulationInputSchema = z.object({
  supplierPrice: positiveOrZeroDecimalString,
  supplierCurrency: z.enum(["KMF", "USD", "EUR", "CNY"]).default("USD"),
  exchangeRateToKmf: strictlyPositiveDecimalString,
  shippingCostKmf: positiveOrZeroDecimalString.default("0"),
  customsDutyKmf: positiveOrZeroDecimalString.default("0"),
  otherFeesKmf: positiveOrZeroDecimalString.default("0"),
  strategy: z
    .enum(["PERCENTAGE", "FIXED_AMOUNT", "CATEGORY"])
    .default("PERCENTAGE"),
  marginValue: positiveOrZeroDecimalString.default("35"),
  roundingMode: z
    .enum(["NONE", "NEAREST_100", "NEAREST_500"])
    .default("NEAREST_100"),
  promoPriceKmf: z
    .union([z.string(), z.number()])
    .nullable()
    .optional()
    .transform((val) => {
      if (val === null || val === undefined || String(val).trim() === "") {
        return null;
      }
      return String(val).trim();
    }),
});

export const upsertPricingRuleSchema = z
  .object({
    id: z.string().trim().optional(),
    name: z
      .string()
      .trim()
      .min(2, "Le nom de la règle doit contenir au moins 2 caractères.")
      .max(120),
    scope: z.enum(["GLOBAL", "CATEGORY", "PRODUCT"]),
    strategy: z.enum(["PERCENTAGE", "FIXED_AMOUNT", "CATEGORY"]),
    marginValue: positiveOrZeroDecimalString,
    roundingMode: z
      .enum(["NONE", "NEAREST_100", "NEAREST_500"])
      .default("NEAREST_100"),
    defaultShippingKmf: positiveOrZeroDecimalString.default("0"),
    defaultCustomsPercent: positiveOrZeroDecimalString.default("0"),
    defaultOtherFeesKmf: positiveOrZeroDecimalString.default("0"),
    categoryId: z.string().trim().nullable().optional(),
    productId: z.string().trim().nullable().optional(),
    isActive: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.scope === "CATEGORY" && !data.categoryId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["categoryId"],
        message: "Une catégorie doit être sélectionnée pour une règle CATEGORY.",
      });
    }
    if (data.scope === "PRODUCT" && !data.productId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["productId"],
        message: "Un produit doit être sélectionné pour une règle PRODUCT.",
      });
    }
  });

export const applyProductPricingSchema = z.object({
  productId: z.string().trim().min(1, "L'identifiant du produit est requis."),
  exchangeRateId: z.string().trim().optional().nullable(),
  customExchangeRate: strictlyPositiveDecimalString.optional().nullable(),
  shippingCostKmf: positiveOrZeroDecimalString.optional(),
  customsDutyKmf: positiveOrZeroDecimalString.optional(),
  otherFeesKmf: positiveOrZeroDecimalString.optional(),
  strategyOverride: z
    .enum(["PERCENTAGE", "FIXED_AMOUNT", "CATEGORY"])
    .optional(),
  marginValueOverride: positiveOrZeroDecimalString.optional(),
  roundingModeOverride: z
    .enum(["NONE", "NEAREST_100", "NEAREST_500"])
    .optional(),
  promoPriceKmf: z
    .union([z.string(), z.number()])
    .nullable()
    .optional()
    .transform((val) => {
      if (val === null || val === undefined || String(val).trim() === "") {
        return null;
      }
      return String(val).trim();
    }),
  isPromoActive: z.boolean().optional(),
  note: z.string().trim().max(300).optional().nullable(),
});

export const bulkRecalculatePricingSchema = z.object({
  categoryId: z.string().trim().optional().nullable(),
  onlyDraftAndReview: z.boolean().default(false),
  note: z.string().trim().max(300).optional().nullable(),
});

export const createExchangeRateSchema = z.object({
  baseCurrency: z.enum(["USD", "EUR", "CNY"]),
  rate: strictlyPositiveDecimalString,
  effectiveFrom: z
    .string()
    .trim()
    .optional()
    .refine((val) => {
      if (!val) return true;
      return !Number.isNaN(Date.parse(val));
    }, "Date de validité invalide."),
  notes: z.string().trim().max(300).optional().nullable(),
  recalculateProducts: z.boolean().default(false),
});

export type UpsertPricingRuleInput = z.infer<typeof upsertPricingRuleSchema>;
export type ApplyProductPricingInput = z.infer<typeof applyProductPricingSchema>;
export type BulkRecalculatePricingInput = z.infer<typeof bulkRecalculatePricingSchema>;
export type CreateExchangeRateInput = z.infer<typeof createExchangeRateSchema>;
