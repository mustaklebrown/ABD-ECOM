import { z } from 'zod';
import { isSafeAlibabaUrl } from './url-validator';
import { normalizeDisplayImageUrl } from '@/lib/image-url';

export const importedVariantSchema = z.object({
  name: z.string().trim().min(1, 'Le nom de la variante est requis.'),
  sku: z.string().trim().optional().nullable(),
  color: z.string().trim().optional().nullable(),
  size: z.string().trim().optional().nullable(),
  supplierPrice: z.union([z.string(), z.number()]).optional().nullable(),
  stockQuantity: z.coerce.number().int().min(0).default(0),
});

export const extractAlibabaUrlInputSchema = z.object({
  url: z
    .string()
    .trim()
    .min(10, 'Veuillez saisir une URL Alibaba.')
    .superRefine((val, ctx) => {
      const check = isSafeAlibabaUrl(val);
      if (!check.valid) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            check.reason ||
            'URL Alibaba invalide ou bloquée par la protection SSRF.',
        });
      }
    }),
  preferredMethod: z
    .enum(['AUTO', 'OFFICIAL_API', 'AUTHORIZED_EXTRACTOR', 'MANUAL'])
    .default('AUTO'),
  providedHtml: z.string().max(3_000_000).optional(),
});

export const confirmAlibabaImportSchema = z.object({
  importJobId: z.string().trim().optional().nullable(),
  sourceUrl: z
    .string()
    .trim()
    .refine((val) => isSafeAlibabaUrl(val).valid, {
      message: "L'URL originale doit être une URL HTTPS Alibaba valide.",
    }),
  name: z
    .string()
    .trim()
    .min(2, 'Le nom du produit doit contenir au moins 2 caractères.')
    .max(250, 'Le nom du produit est trop long.'),
  shortDescription: z.string().trim().max(500).optional().nullable(),
  description: z.string().trim().optional().nullable(),
  images: z
    .array(
      z
        .string()
        .trim()
        .transform((val) => normalizeDisplayImageUrl(val) || '')
        .refine((val) => val.length > 0, {
          message: 'Chaque image doit être une URL ou image valide.',
        }),
    )
    .default([]),
  supplierPrice: z.union([z.string(), z.number()]).refine((val) => {
    const num = Number(val);
    return !Number.isNaN(num) && num >= 0;
  }, 'Le prix fournisseur doit être un montant positif ou nul.'),
  supplierCurrency: z.enum(['USD', 'EUR', 'CNY', 'KMF']).default('USD'),
  exchangeRateToKmf: z.union([z.string(), z.number()]).optional().nullable(),
  moq: z.coerce
    .number()
    .int()
    .min(1, "Le MOQ (quantité minimale) doit être d'au moins 1.")
    .default(1),
  colors: z.array(z.string().trim().min(1)).default([]),
  sizes: z.array(z.string().trim().min(1)).default([]),
  variants: z.array(importedVariantSchema).default([]),
  supplierName: z
    .string()
    .trim()
    .min(
      2,
      'Le nom du fournisseur est requis (ex: Shenzhen Electronics Co., Ltd.).',
    ),
  supplierCountry: z.string().trim().default('Chine'),
  supplierEmail: z.string().trim().optional().nullable(),
  supplierPhone: z.string().trim().optional().nullable(),
  categoryId: z.string().trim().optional().nullable(),
  shippingCostKmf: z.union([z.string(), z.number()]).default('0'),
  customsDutyKmf: z.union([z.string(), z.number()]).default('0'),
  otherFeesKmf: z.union([z.string(), z.number()]).default('0'),
  stockQuantity: z.coerce.number().int().min(0).default(10),
  publishImmediately: z.boolean().default(true),
});

export type ExtractAlibabaUrlInput = z.infer<
  typeof extractAlibabaUrlInputSchema
>;
export type ConfirmAlibabaImportInput = z.infer<
  typeof confirmAlibabaImportSchema
>;
export type ImportedVariantInput = z.infer<typeof importedVariantSchema>;
