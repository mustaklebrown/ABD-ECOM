# ABD-ECOM

Plateforme e-commerce et **Import Manager Alibaba → Union des Comores (KMF)** développée avec Next.js 16 (App Router), TypeScript, PostgreSQL, Prisma ORM, Better Auth, Tailwind CSS, Decimal.js et Cloudinary.

## Fonctionnalités principales

- **Boutique publique (`ABD-ECOM Store`)** : catalogue KMF avec recherche et tri, fiches produits avec galerie multi-images et variantes, panier, codes promo, services à valeur ajoutée (VAS), prise de contact obligatoire avant confirmation (WhatsApp / téléphone), suivi de commande en temps réel (`/orders`), demande d'achat sur mesure + estimateur Chine → Comores (`/request`) et page Contact & FAQ (`/contact`).
- **Administration (`ABD-ECOM Import Manager`)** :
  - Import Alibaba sécurisé anti-SSRF + **Bookmarklet 1-clic** navigateur + synchronisation automatique des photos vers **Cloudinary**.
  - Moteur de tarification **Decimal.js** en Franc Comorien (KMF) avec règles globales, catégories et produits, arrondi 100/500 KMF et gestion dynamique des devises (USD, EUR, CNY → KMF).
  - Gestion complète des produits, catégories, fournisseurs, codes promo, demandes sur mesure et commandes (statuts, décrémentation auto du stock, notification WhatsApp et bon de commande PDF imprimable).
  - Authentification **Better Auth** avec contrôle des rôles (`ADMIN`, `STAFF`, `CUSTOMER`).

## Démarrage local

```bash
cp .env.example .env
docker compose up -d
npm install
npm run db:push
npm run db:seed
npm run dev
```

## Déploiement en production sur Vercel

1. Importer le dépôt GitHub `mustaklebrown/ABD-ECOM` dans **Vercel**.
2. Configurer une base **PostgreSQL** hébergée (Neon, Supabase ou Vercel Postgres) et renseigner les variables d'environnement dans **Vercel → Settings → Environment Variables** :
   - `DATABASE_URL` (URL poolée Neon PostgreSQL)
   - `DATABASE_URL_UNPOOLED` (URL directe/non-poolée Neon PostgreSQL pour Prisma)
   - `BETTER_AUTH_SECRET` (chaîne aléatoire ≥ 32 caractères)
   - `BETTER_AUTH_URL` (`https://votre-domaine.vercel.app`)
   - `NEXT_PUBLIC_APP_URL` (`https://votre-domaine.vercel.app`)
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `NEXT_PUBLIC_STORE_PHONE`, `NEXT_PUBLIC_STORE_WHATSAPP`
   - `ADMIN_INITIAL_EMAIL`, `ADMIN_INITIAL_PASSWORD`, `ADMIN_INITIAL_NAME`
3. Initialiser le schéma et les données de départ sur votre base de production :
   ```bash
   npx prisma db push
   npm run db:seed
   ```
4. Lancer le déploiement sur Vercel (`npm run build` génère automatiquement Prisma Client puis compile Next.js).
