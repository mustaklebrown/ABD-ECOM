import { z } from "zod";
import { normalizeDisplayImageUrl } from "@/lib/image-url";
import { isSafeAlibabaUrl } from "@/modules/importer/url-validator";
import type { SupportedCurrency } from "@/types";

export const BOOKMARKLET_HASH_PREFIX = "#abd_import=";

const bookmarkletPayloadSchema = z.object({
  sourceUrl: z.string().trim().min(10),
  name: z.string().trim().max(250).optional().default(""),
  shortDescription: z.string().trim().max(500).optional().default(""),
  description: z.string().trim().max(5000).optional().default(""),
  images: z.array(z.string()).max(12).optional().default([]),
  supplierPrice: z.union([z.string(), z.number()]).optional().default(""),
  supplierCurrency: z.enum(["USD", "EUR", "CNY", "KMF"]).optional().default("USD"),
  moq: z.coerce.number().int().min(1).optional().default(1),
  colors: z.array(z.string().trim().min(1)).max(30).optional().default([]),
  sizes: z.array(z.string().trim().min(1)).max(30).optional().default([]),
  supplierName: z.string().trim().max(150).optional().default(""),
  supplierCountry: z.string().trim().max(80).optional().default("Chine"),
});

export interface BookmarkletProductPayload {
  sourceUrl: string;
  name: string;
  shortDescription: string;
  description: string;
  images: string[];
  supplierPrice: string;
  supplierCurrency: SupportedCurrency;
  moq: number;
  colors: string[];
  sizes: string[];
  supplierName: string;
  supplierCountry: string;
}

/**
 * Encode un payload en Base64 URL-safe compatible UTF-8 (pour tests & bookmarklet).
 */
export function encodeBookmarkletPayload(data: Record<string, unknown>): string {
  const json = JSON.stringify(data);
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/**
 * Décode et valide le payload envoyé par le Bookmarklet ABD-ECOM dans `window.location.hash`.
 * Applique la validation anti-SSRF sur l'URL et la normalisation HD sur les images.
 */
export function decodeBookmarkletPayload(
  hash: string
): BookmarkletProductPayload | null {
  if (!hash || !hash.startsWith(BOOKMARKLET_HASH_PREFIX)) {
    return null;
  }

  try {
    const encoded = hash.slice(BOOKMARKLET_HASH_PREFIX.length).trim();
    if (!encoded) return null;

    const padded = encoded
      .replace(/-/g, "+")
      .replace(/_/g, "/")
      .padEnd(Math.ceil(encoded.length / 4) * 4, "=");

    const bin = atob(padded);
    const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
    const jsonStr = new TextDecoder().decode(bytes);
    const raw = JSON.parse(jsonStr);

    const parsed = bookmarkletPayloadSchema.safeParse(raw);
    if (!parsed.success) return null;

    const urlCheck = isSafeAlibabaUrl(parsed.data.sourceUrl);
    if (!urlCheck.valid || !urlCheck.normalizedUrl) return null;

    const cleanImages = Array.from(
      new Set(
        parsed.data.images
          .map((u) => normalizeDisplayImageUrl(u))
          .filter((u): u is string => Boolean(u))
      )
    ).slice(0, 12);

    const priceNum = Number(parsed.data.supplierPrice);
    const cleanPrice =
      Number.isFinite(priceNum) && priceNum > 0 ? priceNum.toString() : "";

    return {
      sourceUrl: urlCheck.normalizedUrl,
      name: parsed.data.name || urlCheck.extractedSlugTitle || "",
      shortDescription: parsed.data.shortDescription,
      description: parsed.data.description,
      images: cleanImages,
      supplierPrice: cleanPrice,
      supplierCurrency: parsed.data.supplierCurrency as SupportedCurrency,
      moq: parsed.data.moq,
      colors: Array.from(new Set(parsed.data.colors)),
      sizes: Array.from(new Set(parsed.data.sizes)),
      supplierName: parsed.data.supplierName,
      supplierCountry: parsed.data.supplierCountry || "Chine",
    };
  } catch {
    return null;
  }
}

/**
 * Génère le code JavaScript du Bookmarklet 1-clic à glisser dans la barre de favoris Chrome/Edge.
 * Lit les données publiques de la fiche Alibaba/1688/AliExpress ouverte par l'administrateur
 * et ouvre `/admin/imports#abd_import=...` avec tous les champs pré-remplis.
 */
export function buildAlibabaBookmarkletHref(appOrigin: string): string {
  const cleanOrigin = appOrigin.replace(/\/+$/, "");

  const script = `(function(){
try{
var u=location.href;
if(!/(alibaba\\.com|1688\\.com|aliexpress\\.com)/i.test(location.hostname)){
alert("Ouvrez d'abord une fiche produit sur Alibaba.com, 1688.com ou AliExpress.com.");
return;
}
var d=(window.detailData&&window.detailData.globalData)||(window.__INITIAL_DATA__&&window.__INITIAL_DATA__.globalData)||{};
var p=d.product||d.productInfo||{};
var s=d.seller||d.company||{};
var m=function(k){var e=document.querySelector('meta[property="'+k+'"],meta[name="'+k+'"]');return e?e.getAttribute('content')||'':'';};
var cleanImg=function(x){
if(!x)return null;
var c=String(x).trim();
if(c.indexOf('//')===0)c='https:'+c;
if(!/^https?:\\/\\//i.test(c))return null;
c=c.replace(/^http:/i,'https:').replace(/(\\.(?:jpe?g|png|webp))_\\d+x\\d+[^/?]*/i,'$1').replace(/(\\.(?:jpe?g|png|webp))_q\\d+[^/?]*/i,'$1');
if(/(logo|icon|sprite|avatar|badge|flag|\\.svg|\\.gif)/i.test(c))return null;
return c;
};
var imgs=[];
var pushImg=function(x){var c=cleanImg(x);if(c&&imgs.length<10&&imgs.indexOf(c)===-1)imgs.push(c);};
if(Array.isArray(p.mediaItems)){p.mediaItems.forEach(function(it){pushImg((it.imageUrl&&(it.imageUrl.big||it.imageUrl.normal))||it.url);});}
pushImg(m('og:image'));
document.querySelectorAll('img').forEach(function(el){
var src=el.getAttribute('src')||el.getAttribute('data-src')||'';
if(/alicdn\\.com\\/(?:@sc0\\d\\/)?kf\\//i.test(src)&&(el.naturalWidth===0||el.naturalWidth>=180)){pushImg(src);}
});
var name=(p.subject||p.productTitle||(document.querySelector('h1')&&document.querySelector('h1').textContent)||m('og:title')||document.title||'').replace(/\\s*-\\s*Buy.*$/i,'').replace(/\\s*\\|\\s*Alibaba\\.com.*$/i,'').trim();
var desc=(m('og:description')||m('description')||'').trim();
var price='';
var curr='USD';
var moq=1;
if(p.price){
if(p.price.currency)curr=String(p.price.currency).toUpperCase();
if(Array.isArray(p.price.ladderPrice)&&p.price.ladderPrice[0]){
price=String(p.price.ladderPrice[0].price||'');
if(p.price.ladderPrice[0].minQuantity)moq=parseInt(p.price.ladderPrice[0].minQuantity,10)||1;
}
}
if(!price){
var txt=(document.body.innerText||'').slice(0,12000);
var pm=txt.match(/(US\\s*\\$|\\$|€|¥)\\s*(\\d+(?:\\.\\d{1,2})?)/);
if(pm){price=pm[2];if(pm[1]==='€')curr='EUR';else if(pm[1]==='¥')curr='CNY';}
var mm=txt.match(/(?:Min\\.?\\s*order|MOQ|Commande\\s*minimale)\\s*[:：]?\\s*(\\d{1,5})/i);
if(mm)moq=parseInt(mm[1],10)||1;
}
if(!['USD','EUR','CNY','KMF'].includes(curr))curr='USD';
var colors=[],sizes=[];
var skuAttrs=(p.sku&&(p.sku.skuAttrs||p.sku.skuProps))||[];
if(Array.isArray(skuAttrs)){
skuAttrs.forEach(function(a){
var an=String(a.name||a.skuPropertyName||'');
var vals=a.values||a.skuPropertyValues||[];
vals.forEach(function(v){
var vn=String(v.name||v.propertyValueDisplayName||'').trim();
if(!vn)return;
if(v.image)pushImg(v.image);
if(/color|colour|couleur|颜色/i.test(an)&&colors.indexOf(vn)===-1)colors.push(vn);
else if(/size|taille|capacity|dimension|尺码/i.test(an)&&sizes.indexOf(vn)===-1)sizes.push(vn);
});
});
}
var sup=s.companyName||s.supplierName||(document.querySelector('.company-name,[data-testid="company-name"]')&&document.querySelector('.company-name,[data-testid="company-name"]').textContent)||'';
var payload={sourceUrl:u,name:name,shortDescription:desc.slice(0,220),description:desc,images:imgs,supplierPrice:price,supplierCurrency:curr,moq:moq,colors:colors,sizes:sizes,supplierName:String(sup).trim(),supplierCountry:'Chine'};
var bytes=new TextEncoder().encode(JSON.stringify(payload));
var bin='';bytes.forEach(function(b){bin+=String.fromCharCode(b);});
var b64=btoa(bin).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,'');
window.open('${cleanOrigin}/admin/imports${BOOKMARKLET_HASH_PREFIX}'+b64,'_blank');
}catch(e){alert('Erreur Bookmarklet ABD-ECOM: '+e.message);}
})();`;

  return `javascript:${script.replace(/\n+/g, "")}`;
}
