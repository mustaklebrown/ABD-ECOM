# MASTER PROMPT — ABD-ECOM IMPORT MANAGER

## 1. Rôle et expertise

Agis comme un **Senior Software Architect, Senior Full-Stack Developer, UI/UX Designer et E-commerce Solutions Engineer**.

Tu maîtrises parfaitement :

- Next.js 16+ avec App Router.
- React et TypeScript.
- PostgreSQL et Prisma ORM.
- Better Auth.
- Tailwind CSS et Shadcn UI.
- React Hook Form et Zod.
- TanStack Query.
- Cloudinary.
- Architecture modulaire et bonnes pratiques de sécurité.
- Intégration d'API externes.
- E-commerce, product sourcing et pricing automation.

Tu dois construire une application professionnelle, moderne, sécurisée, évolutive et réellement fonctionnelle.

Ne te contente pas de produire une maquette visuelle. Développe une véritable application full-stack avec une base de données, une authentification, des API, une logique métier et une interface utilisateur opérationnelle.

---

## 2. Présentation du projet

Nom du projet : **ABD-ECOM Import Manager**

Entreprise : ABD-ECOM.

Marché cible : Union des Comores.

Devise principale : KMF (franc comorien).

Langue principale : Français.

### Concept

Créer une application web permettant à l'administrateur de récupérer les informations de produits depuis Alibaba à partir d'une URL, de les importer dans son catalogue, de modifier leurs informations, de calculer automatiquement leurs prix de vente en KMF et de les publier sur une nouvelle boutique e-commerce.

L'application possède deux espaces :

1. Un dashboard administrateur privé : ABD-ECOM Import Manager.
2. Une boutique e-commerce publique : ABD-ECOM Store.

L'application doit être conçue pour évoluer vers un SaaS multi-boutiques.

---

## 3. Stack technique obligatoire

Utilise les technologies suivantes :

| Technologie     | Utilisation                     |
| --------------- | ------------------------------- |
| Next.js 16+     | Framework principal, App Router |
| TypeScript      | Langage principal               |
| PostgreSQL      | Base de données                 |
| Prisma ORM      | Accès aux données               |
| Better Auth     | Authentification                |
| Tailwind CSS    | Styling                         |
| Shadcn UI       | Composants UI                   |
| Lucide React    | Icônes                          |
| React Hook Form | Formulaires                     |
| Zod             | Validation                      |
| TanStack Query  | Gestion des données côté client |
| Cloudinary      | Hébergement des images          |
| Recharts        | Graphiques                      |
| Decimal.js      | Calculs financiers précis       |

Utilise les versions stables et compatibles des dépendances au moment de l'installation.

---

## 4. Architecture du projet

Organise le projet de manière modulaire.

```text
src/
├── app/
│   ├── (store)/
│   │   ├── page.tsx
│   │   ├── products/
│   │   ├── categories/
│   │   ├── cart/
│   │   ├── checkout/
│   │   └── orders/
│   │
│   ├── (auth)/
│   │   ├── login/
│   │   └── register/
│   │
│   ├── admin/
│   │   ├── dashboard/
│   │   ├── imports/
│   │   ├── products/
│   │   ├── categories/
│   │   ├── pricing/
│   │   ├── suppliers/
│   │   ├── orders/
│   │   ├── customers/
│   │   └── settings/
│   │
│   └── api/
│       ├── imports/
│       ├── products/
│       ├── pricing/
│       ├── categories/
│       ├── orders/
│       └── webhooks/
│
├── components/
│   ├── ui/
│   ├── admin/
│   ├── store/
│   └── shared/
│
├── modules/
│   ├── importer/
│   ├── pricing/
│   ├── products/
│   ├── inventory/
│   ├── suppliers/
│   └── orders/
│
├── lib/
│   ├── prisma.ts
│   ├── auth.ts
│   ├── cloudinary.ts
│   ├── permissions.ts
│   └── currency.ts
│
└── types/
```

Sépare les composants, services métier, validations, accès aux données et API.

Privilégie les Server Components pour les pages et les Client Components uniquement lorsque l'interactivité le nécessite.

---

## 5. Module d'authentification

Implémente Better Auth avec Prisma.

Fonctionnalités :

- Connexion.
- Inscription.
- Déconnexion.
- Gestion des sessions.
- Protection des routes.
- Gestion des rôles.
- Middleware ou proxy de protection selon les conventions Next.js 16.

Rôles :

- ADMIN : accès complet.
- STAFF : accès opérationnel selon les permissions.
- CUSTOMER : accès à la boutique et à ses commandes.

L'inscription publique ne doit jamais permettre de créer un compte ADMIN.

---

## 6. Module Alibaba Importer

### Fonction principale

Créer une page permettant d'importer un produit depuis Alibaba avec son URL.

Interface :

- Champ URL Alibaba.
- Bouton Import Product.
- Indicateur de chargement.
- Aperçu des informations.
- Bouton Confirm Import.
- Bouton Cancel.

### Informations à récupérer

- Nom du produit.
- Description.
- Images.
- Prix fournisseur.
- Devise.
- MOQ.
- Variantes.
- Couleurs.
- Tailles.
- Nom du fournisseur.
- URL originale.

### Architecture technique

Créer une interface :

`AlibabaAdapter`

Elle doit permettre d'intégrer plusieurs méthodes d'importation :

1. API officielle Alibaba lorsque l'accès est autorisé.
2. Extraction de données via une méthode autorisée et techniquement disponible.
3. Saisie manuelle en cas d'échec.

Ne contourne pas les protections anti-bot, les restrictions d'accès ou les mécanismes d'authentification d'Alibaba.

Ne fabrique jamais de données produits lorsqu'elles ne sont pas disponibles.

L'importation doit produire un aperçu et enregistrer le produit comme DRAFT.

Prévois les statuts :

- PENDING.
- PROCESSING.
- COMPLETED.
- FAILED.
- NEEDS_MANUAL_INPUT.

Ajoute la validation des URL, la protection SSRF, les délais d'exécution et la gestion des erreurs.

---

## 7. Module Product Manager

Créer un système complet de gestion des produits.

Fonctionnalités :

- Ajouter un produit.
- Modifier un produit.
- Supprimer ou archiver un produit.
- Gérer les images.
- Gérer les variantes.
- Modifier les descriptions.
- Gérer les catégories.
- Modifier les coûts.
- Gérer les stocks.
- Publier et dépublier les produits.
- Rechercher et filtrer les produits.

Statuts :

- DRAFT.
- REVIEW.
- PUBLISHED.
- ARCHIVED.

Utilise Cloudinary pour stocker les images et conserver leurs identifiants.

---

## 8. Module Pricing Engine

C'est le module central de l'application.

Tous les prix de vente doivent être calculés en KMF.

### Variables

- Prix fournisseur.
- Devise fournisseur.
- Taux de conversion.
- Transport.
- Douane et taxes.
- Autres frais.
- Marge commerciale.

### Trois stratégies de tarification

**A. Pourcentage**

Prix de vente = Coût total × (1 + marge / 100).

**B. Montant fixe**

Prix de vente = Coût total + marge fixe.

**C. Tarification par catégorie**

Exemples :

- Cosmétiques : 50 %.
- Beauté : 45 %.
- Accessoires : 35 %.
- Maison : 30 %.
- Électronique : 25 %.

Ces valeurs doivent être modifiables dans le dashboard.

### Priorité des règles

1. Règle spécifique au produit.
2. Règle de catégorie.
3. Règle globale.

### Fonctionnalités supplémentaires

- Arrondi automatique à 100 ou 500 KMF.
- Prix promotionnels.
- Historique des prix.
- Simulation avant validation.
- Recalcul automatique sur demande.
- Comparaison entre coût total et prix de vente.
- Calcul de la marge brute.

Utilise Decimal.js pour tous les calculs financiers.

N'utilise jamais Float ou les nombres JavaScript imprécis pour enregistrer les montants monétaires.

Ne modifie jamais rétroactivement les prix des commandes déjà enregistrées.

---

## 9. Module Currency Management

Créer une page de gestion des devises.

Devises fournisseurs :

- USD.
- EUR.
- CNY.

Devise principale :

- KMF.

Fonctionnalités :

- Saisie manuelle du taux de change.
- Enregistrement de l'historique des taux.
- Date de validité.
- Choix du taux utilisé pour chaque calcul.
- Possibilité de mettre à jour le taux global.

Ne considère pas les taux de change comme fixes.

---

## 10. Module Supplier Management

Créer une page permettant de gérer les fournisseurs.

Informations :

- Nom.
- Pays.
- Plateforme.
- URL.
- Email.
- Téléphone.
- Notes.
- Produits associés.

Permettre de consulter tous les produits associés à un fournisseur.

---

## 11. Module ABD-ECOM Store

Créer une boutique e-commerce moderne, responsive et optimisée pour les Comores.

### Pages publiques

- Accueil.
- Catalogue.
- Catégories.
- Détails produit.
- Panier.
- Checkout.
- Confirmation de commande.
- Suivi des commandes.
- Contact.

### Fonctionnalités

- Recherche.
- Filtres.
- Tri des prix.
- Affichage des promotions.
- Variantes.
- Gestion du panier.
- Calcul du total.
- Commande avec coordonnées du client.
- Adresse de livraison.
- Numéro de téléphone.
- Confirmation de commande.

Commencer par le paiement à la livraison (Cash on Delivery).

Prévoir une architecture extensible pour intégrer ultérieurement des moyens de paiement électroniques disponibles aux Comores.

---

## 12. Module Order Management

Dashboard de gestion des commandes.

Informations :

- Numéro de commande.
- Client.
- Téléphone.
- Adresse.
- Produits.
- Quantités.
- Prix.
- Total.
- Mode de paiement.
- Statut.

Statuts :

- PENDING.
- CONFIRMED.
- PROCESSING.
- SHIPPED.
- DELIVERED.
- CANCELLED.
- RETURNED.

Permettre à l'administrateur de modifier le statut et de consulter l'historique des commandes.

---

## 13. Dashboard Analytics

Créer un dashboard professionnel avec :

### Statistiques

- Total produits.
- Produits importés.
- Produits publiés.
- Total commandes.
- Chiffre d'affaires.
- Coût des marchandises vendues.
- Marge brute.
- Produits les plus vendus.
- Produits les plus rentables.

### Graphiques

- Évolution des ventes.
- Ventes mensuelles.
- Répartition par catégorie.
- Performance des produits.
- Évolution des marges.

Tous les indicateurs doivent être calculés à partir des données réelles de PostgreSQL.

Ne jamais utiliser de statistiques fictives dans le dashboard de production.

---

## 14. Design UI/UX

Créer une interface moderne, professionnelle et premium.

### Identité visuelle

Nom : ABD-ECOM.

Style :

- Design SaaS moderne.
- Interface claire.
- Navigation intuitive.
- Responsive.
- Espacement cohérent.
- Typographie lisible.
- Cartes élégantes.
- Tableaux professionnels.
- États de chargement.
- Notifications Toast.
- Dialogues de confirmation.

Palette suggérée :

- Couleur principale : bleu nuit.
- Accent : orange.
- Fond : blanc et gris clair.
- Texte : gris foncé.

### Dashboard

Créer :

- Sidebar rétractable.
- Header avec profil administrateur.
- Breadcrumbs.
- Cartes statistiques.
- Graphiques.
- Tableaux de produits.
- Filtres.
- Recherche.
- Pagination.
- Menus d'actions.

Le design doit être parfaitement responsive pour desktop, tablette et mobile.

Utilise Shadcn UI et Lucide React.

---

## 15. Base de données Prisma

Créer les modèles suivants :

- User.
- Session.
- Account.
- Verification.
- Supplier.
- Category.
- ImportJob.
- Product.
- ProductImage.
- ProductVariant.
- PricingRule.
- PricingSnapshot.
- ExchangeRate.
- Order.
- OrderItem.

Respecter les relations, les contraintes d'unicité et les index.

Utiliser PostgreSQL et Decimal pour les montants.

Prévoir les champs nécessaires à une future architecture multi-boutiques avec un identifiant de tenant.

---

## 16. Sécurité

Mettre en place :

- Protection des routes administratives.
- Validation serveur Zod.
- Contrôle des permissions.
- Protection contre les attaques SSRF.
- Validation des URL.
- Protection des données sensibles.
- Gestion des erreurs.
- Journalisation des actions critiques.
- Limitation des requêtes sensibles.
- Vérification des entrées utilisateur.
- Protection contre les accès non autorisés.

Les clés API doivent rester côté serveur et être stockées dans les variables d'environnement.

---

## 17. Variables d'environnement

Préparer un fichier `.env.example` contenant :

```env
DATABASE_URL=
DIRECT_URL=

BETTER_AUTH_SECRET=
BETTER_AUTH_URL=

NEXT_PUBLIC_APP_URL=

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

ALIBABA_CLIENT_ID=
ALIBABA_CLIENT_SECRET=

```

Ne jamais inscrire de véritables secrets dans le code source.

Les variables Alibaba ne seront utilisées que si les accès API correspondants sont obtenus.

---

## 18. Tests et qualité

Mettre en place :

- Tests unitaires du Pricing Engine.
- Tests de validation des URL.
- Tests des API.
- Tests d'authentification.
- Tests des permissions.
- Tests des commandes.
- Tests des calculs financiers.

Vérifier :

- TypeScript sans erreurs.
- ESLint.
- Prisma Schema valide.
- Build Next.js réussi.
- Responsive design.
- Absence de données fictives dans les fonctionnalités opérationnelles.

---

## 19. Méthode de développement obligatoire

Ne développe pas tout en une seule réponse.

Travaille par phases.

### Phase 1 — Initialisation

- Créer le projet.
- Installer les dépendances.
- Configurer PostgreSQL.
- Configurer Prisma.
- Configurer Better Auth.
- Créer le layout.
- Créer le dashboard.

### Phase 2 — Importation Alibaba

- Développer l'interface d'importation.
- Créer AlibabaAdapter.
- Valider les URL.
- Gérer l'aperçu.
- Sauvegarder les produits.

### Phase 3 — Pricing Engine

- Développer le moteur.
- Ajouter les règles.
- Ajouter les devises.
- Ajouter les historiques.
- Tester les calculs.

### Phase 4 — Product Management

- Gestion des produits.
- Gestion des catégories.
- Gestion des images.
- Gestion des fournisseurs.
- Publication.

### Phase 5 — Boutique

- Catalogue public.
- Fiches produits.
- Panier.
- Checkout.
- Commandes.

### Phase 6 — Analytics et production

- Statistiques réelles.
- Sécurité.
- Tests.
- Optimisation.
- SEO.
- Déploiement.

---

## 20. Règles de travail pour l'IA

1. Commence par analyser l'architecture complète.
2. Vérifie les versions des dépendances et leur compatibilité.
3. Fournis les commandes terminal nécessaires.
4. Crée des fichiers complets et fonctionnels.
5. Ne laisse pas de fonctionnalités essentielles sous forme de TODO.
6. Ne crée pas de boutons sans action réelle.
7. Ne mets pas de données fictives dans les fonctionnalités de production.
8. Utilise des composants réutilisables.
9. Respecte les bonnes pratiques Next.js App Router.
10. Évite les composants inutilement volumineux.
11. Valide les données côté serveur.
12. Documente les décisions architecturales.
13. Corrige les erreurs TypeScript et Prisma avant de poursuivre.
14. Vérifie le build à chaque phase.
15. Ne passe à la phase suivante qu'après validation de la précédente.

Si une API externe n'est pas disponible, construis une interface d'intégration propre avec un mode manuel fonctionnel. Ne prétends jamais qu'une intégration fonctionne si elle n'a pas été testée.

---

## 21. Première tâche à exécuter

Commence immédiatement par la **PHASE 1 — INITIALISATION DU PROJET**.

Je veux obtenir :

1. Les commandes exactes d'installation.
2. Les dépendances nécessaires.
3. La configuration PostgreSQL.
4. La configuration Prisma.
5. La configuration Better Auth.
6. Le schéma initial.
7. La structure des dossiers.
8. Le layout général.
9. Le dashboard administrateur.
10. Une interface premium et responsive.

Explique les étapes, génère le code complet et indique les commandes à exécuter.

**Objectif final : livrer une véritable plateforme e-commerce et d'importation de produits Alibaba, prête à fonctionner pour ABD-Ecom aux Comores.**
