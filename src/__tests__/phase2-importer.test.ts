import { describe, expect, it } from 'vitest';
import {
  isSafeAlibabaUrl,
  parseAlibabaUrlPathHints,
} from '@/modules/importer/url-validator';
import {
  ManualAlibabaAdapter,
  OfficialAlibabaApiAdapter,
  alibabaOrchestrator,
  parsePublicAlibabaHtmlMetadata,
} from '@/modules/importer/alibaba-adapter';
import {
  confirmAlibabaImportSchema,
  extractAlibabaUrlInputSchema,
} from '@/modules/importer/importer.schema';
import {
  BOOKMARKLET_HASH_PREFIX,
  buildAlibabaBookmarkletHref,
  decodeBookmarkletPayload,
  encodeBookmarkletPayload,
} from '@/lib/bookmarklet';

describe('ABD-ECOM Phase 2 — Validation URL Alibaba & Anti-SSRF', () => {
  it("extrait le titre indicatif et l'ID externe depuis le chemin de l'URL Alibaba", () => {
    const hints = parseAlibabaUrlPathHints(
      '/product-detail/Montre-Connectee-Sport-Etanche-IP68_1600987654321.html',
    );
    expect(hints.extractedSlugTitle).toBe(
      'Montre Connectee Sport Etanche IP68',
    );
    expect(hints.extractedExternalId).toBe('1600987654321');
  });

  it('bloque les ports non-standards, les identifiants intégrés et les IP internes (SSRF)', () => {
    expect(
      isSafeAlibabaUrl('https://admin:secret@www.alibaba.com/item/1.html')
        .valid,
    ).toBe(false);
    expect(
      isSafeAlibabaUrl('https://www.alibaba.com:8443/item/1.html').valid,
    ).toBe(false);
    expect(isSafeAlibabaUrl('https://10.0.0.15/internal').valid).toBe(false);
    expect(isSafeAlibabaUrl('https://172.16.0.1/internal').valid).toBe(false);
  });

  it("valide le schéma d'entrée d'extraction Alibaba", () => {
    const ok = extractAlibabaUrlInputSchema.safeParse({
      url: 'https://www.alibaba.com/product-detail/Solar-Generator-500W_1600555666777.html',
      preferredMethod: 'AUTO',
    });
    expect(ok.success).toBe(true);

    const bad = extractAlibabaUrlInputSchema.safeParse({
      url: 'http://localhost:5440/db',
      preferredMethod: 'AUTO',
    });
    expect(bad.success).toBe(false);
  });
});

describe('ABD-ECOM Phase 2 — AlibabaAdapter & Extraction Métadonnées', () => {
  it('parse les métadonnées OpenGraph et JSON-LD publiques sans fabriquer de données', () => {
    const sampleHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta property="og:title" content="Écouteurs Bluetooth TWS Pro 5.3 - Buy on Alibaba.com" />
          <meta property="og:description" content="Écouteurs sans fil avec réduction de bruit active et boîtier de charge." />
          <meta property="og:image" content="https://sc04.alicdn.com/kf/H123456789.jpg" />
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "Product",
              "name": "Écouteurs Bluetooth TWS Pro 5.3",
              "offers": {
                "price": "8.45",
                "priceCurrency": "USD",
                "seller": {
                  "name": "Shenzhen Audio Tech Co., Ltd."
                }
              }
            }
          </script>
        </head>
        <body></body>
      </html>
    `;

    const parsed = parsePublicAlibabaHtmlMetadata(sampleHtml, {
      sourceUrl:
        'https://www.alibaba.com/product-detail/TWS-Earbuds_160011223344.html',
      externalProductId: '160011223344',
      name: '',
      shortDescription: '',
      description: '',
      images: [],
      supplierPrice: '',
      supplierCurrency: 'USD',
      moq: 1,
      colors: [],
      sizes: [],
      variants: [],
      supplierName: '',
      supplierCountry: 'Chine',
    });

    expect(parsed.name).toBe('Écouteurs Bluetooth TWS Pro 5.3');
    expect(parsed.supplierPrice).toBe('8.45');
    expect(parsed.supplierCurrency).toBe('USD');
    expect(parsed.supplierName).toBe('Shenzhen Audio Tech Co., Ltd.');
    expect(parsed.images).toContain(
      'https://sc04.alicdn.com/kf/H123456789.jpg',
    );
    // Aucune couleur ou taille fictive n'est inventée
    expect(parsed.colors).toEqual([]);
    expect(parsed.sizes).toEqual([]);
  });

  it('bascule proprement en NEEDS_MANUAL_INPUT avec ManualAlibabaAdapter', async () => {
    const manualAdapter = new ManualAlibabaAdapter();
    const res = await manualAdapter.extractProduct(
      'https://www.alibaba.com/product-detail/Sac-A-Main-Cuir-Femme_1600888999000.html',
    );

    expect(res.status).toBe('NEEDS_MANUAL_INPUT');
    expect(res.method).toBe('MANUAL');
    expect(res.preview.name).toBe('Sac A Main Cuir Femme');
    expect(res.preview.externalProductId).toBe('1600888999000');
  });

  it("indique honnêtement l'indisponibilité de OfficialAlibabaApiAdapter sans clés API", async () => {
    const officialAdapter = new OfficialAlibabaApiAdapter();
    expect(officialAdapter.isAvailable()).toBe(false);

    const res = await officialAdapter.extractProduct(
      'https://www.alibaba.com/product-detail/Power-Bank-20000mAh_1600777888999.html',
    );
    expect(res.status).toBe('NEEDS_MANUAL_INPUT');
    expect(res.method).toBe('OFFICIAL_API');
  });

  it('valide le schéma de confirmation avant enregistrement en DRAFT', () => {
    const validConfirm = confirmAlibabaImportSchema.safeParse({
      sourceUrl:
        'https://www.alibaba.com/product-detail/Power-Bank-20000mAh_1600777888999.html',
      name: 'Batterie Externe Solaire 20000mAh',
      shortDescription: 'Batterie externe haute capacité',
      description: 'Double port USB-C et lampe LED intégrée.',
      images: ['https://sc04.alicdn.com/kf/H987654321.jpg'],
      supplierPrice: '6.80',
      supplierCurrency: 'USD',
      moq: 20,
      colors: ['Noir', 'Orange'],
      sizes: ['20000mAh'],
      supplierName: 'Guangzhou Power Industrial Ltd.',
      supplierCountry: 'Chine',
      shippingCostKmf: '2000',
      customsDutyKmf: '800',
      otherFeesKmf: '400',
      stockQuantity: 20,
    });

    expect(validConfirm.success).toBe(true);
  });

  it("extrait l'ensemble des données produit depuis les blocs JSON embarqués Alibaba (images HD, prix, MOQ, couleurs, tailles, variantes, specs, fournisseur)", async () => {
    const richAlibabaHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Montre Connectée Ultra S9 AMOLED - Alibaba.com</title>
          <meta property="og:description" content="Montre connectée sport étanche IP68 avec GPS intégré." />
        </head>
        <body>
          <script>
            window.detailData = {
              "globalData": {
                "product": {
                  "subject": "Montre Connectée Ultra S9 AMOLED Étanche IP68",
                  "mediaItems": [
                    { "type": "image", "imageUrl": { "big": "//sc04.alicdn.com/kf/H111111.jpg_220x220xz.jpg" } },
                    { "type": "image", "imageUrl": { "big": "https://sc04.alicdn.com/kf/H222222.jpg" } },
                    { "type": "image", "imageUrl": { "big": "https://sc04.alicdn.com/kf/logo-icon.png" } }
                  ],
                  "price": {
                    "currency": "USD",
                    "ladderPrice": [
                      { "minQuantity": 10, "price": 14.75 },
                      { "minQuantity": 50, "price": 12.50 }
                    ]
                  },
                  "productBasicProperties": [
                    { "attrName": "Écran", "attrValue": "AMOLED 2.1 pouces" },
                    { "attrName": "Étanchéité", "attrValue": "IP68" }
                  ],
                  "sku": {
                    "skuAttrs": [
                      {
                        "name": "Color",
                        "values": [
                          { "name": "Noir Titane", "image": "https://sc04.alicdn.com/kf/H333333.jpg_50x50.jpg" },
                          { "name": "Orange Comores" }
                        ]
                      },
                      {
                        "name": "Size",
                        "values": [
                          { "name": "45mm" },
                          { "name": "49mm" }
                        ]
                      }
                    ]
                  }
                },
                "seller": {
                  "companyName": "Shenzhen Smart Wearable Tech Co., Ltd.",
                  "companyCountry": "China"
                }
              }
            };
          </script>
        </body>
      </html>
    `;

    const res = await alibabaOrchestrator.runExtraction(
      'https://www.alibaba.com/product-detail/Montre-Connectee-Ultra-S9_1600999888777.html',
      'AUTO',
      richAlibabaHtml,
    );

    expect(res.status).toBe('COMPLETED');
    expect(res.missingFields).toEqual([]);
    expect(res.preview.name).toBe('Montre Connectée Ultra S9 AMOLED Étanche IP68');
    expect(res.preview.supplierPrice).toBe('14.75');
    expect(res.preview.supplierCurrency).toBe('USD');
    expect(res.preview.moq).toBe(10);
    expect(res.preview.supplierName).toBe('Shenzhen Smart Wearable Tech Co., Ltd.');
    expect(res.preview.supplierCountry).toBe('Chine');
    // Images nettoyées en haute résolution et logo filtré
    expect(res.preview.images).toContain('https://sc04.alicdn.com/kf/H111111.jpg');
    expect(res.preview.images).toContain('https://sc04.alicdn.com/kf/H222222.jpg');
    expect(res.preview.images).toContain('https://sc04.alicdn.com/kf/H333333.jpg');
    expect(res.preview.images.some((u) => u.includes('logo'))).toBe(false);
    // Couleurs, tailles et variantes générées à partir des attributs réels
    expect(res.preview.colors).toEqual(['Noir Titane', 'Orange Comores']);
    expect(res.preview.sizes).toEqual(['45mm', '49mm']);
    expect(res.preview.variants).toHaveLength(4);
    expect(res.preview.description).toContain('AMOLED 2.1 pouces');
    expect(res.preview.description).toContain('IP68');
  });

  it('génère le Bookmarklet 1-clic et décode/filtre correctement le payload reçu dans le hash', () => {
    const href = buildAlibabaBookmarkletHref('http://localhost:3000');
    expect(href.startsWith('javascript:')).toBe(true);
    expect(href).toContain('http://localhost:3000/admin/imports#abd_import=');

    const encoded = encodeBookmarkletPayload({
      sourceUrl:
        'https://www.alibaba.com/product-detail/Lampe-Solaire-LED_1600999111222.html',
      name: 'Lampe Solaire LED Extérieure 100W',
      description: 'Étanche IP67 avec panneau solaire intégré.',
      images: [
        '//sc04.alicdn.com/kf/H555555.jpg_220x220xz.jpg',
        'https://www.alibaba.com/product-detail/invalid-page.html',
      ],
      supplierPrice: '9.50',
      supplierCurrency: 'USD',
      moq: 5,
      colors: ['Noir', 'Blanc'],
      sizes: ['100W'],
      supplierName: 'Shenzhen Solar Lighting Ltd.',
    });

    const decoded = decodeBookmarkletPayload(`${BOOKMARKLET_HASH_PREFIX}${encoded}`);
    expect(decoded).not.toBeNull();
    expect(decoded?.name).toBe('Lampe Solaire LED Extérieure 100W');
    expect(decoded?.supplierPrice).toBe('9.5');
    expect(decoded?.moq).toBe(5);
    expect(decoded?.images).toEqual(['https://sc04.alicdn.com/kf/H555555.jpg']);
    expect(decoded?.colors).toEqual(['Noir', 'Blanc']);

    // Bloquer un lien non-Alibaba (Anti-SSRF)
    const badEncoded = encodeBookmarkletPayload({
      sourceUrl: 'https://127.0.0.1/admin',
      name: 'Hack',
    });
    expect(decodeBookmarkletPayload(`${BOOKMARKLET_HASH_PREFIX}${badEncoded}`)).toBeNull();
  });
});
