# CLAUDE.md — Dada's Drop

Claude Code lit ce fichier tout seul au début de chaque session. Il donne le contexte et les règles du projet, pour que le Claude de David et celui d'Oden partent des mêmes infos.
**Le dépôt est public : jamais de mot de passe, de PIN, d'email ou de clé secrète ici ni dans le code.**
Mets ce fichier à jour quand quelque chose d'important change (dans la même branche que le changement).

## Le projet

- Boutique en ligne bilingue FR/EN, pensée d'abord pour le téléphone, couleurs crème / noir / or. Clientèle au Burkina Faso (Ouagadougou), prix en FCFA, commande finalisée sur WhatsApp.
- Vend des sacs et des accessoires. Un passage aux perruques est envisagé (rien de décidé).
- React 18 avec Create React App (react-scripts 5), react-router-dom 7, icônes lucide-react. JavaScript, pas de TypeScript.
- Base de données : Supabase, projet `oypjgjhlqmsibunvzmwu`. Appels REST directs avec `sb` (`src/lib/supabase.js`) et temps réel sur `products`, `promos`, `announcements`, `reviews`.
- Hébergement : Vercel, `dadas-drop.vercel.app`. Un push sur `main` met le site en ligne ; toute autre branche reçoit son propre lien de test.
- Code : dépôt GitHub public `dv-amah/dadas-drop`.

## L'équipe

- **David** (`dv-amah`) : fondateur, propriétaire du dépôt, de Vercel et de Supabase. Travaille sous Windows avec VS Code et GitHub Desktop.
- **Oden** (`1Oden1`) : fondateur, mêmes droits que David. Étudiant en informatique, travaille avec Claude Code.
- Dans l'admin du site, il y a aussi Fadil (gestionnaire) et Erwin (livreur).
- « Fondateur » = `isFounderUser(u)` dans `src/admin/roles.js` (id 1 ou colonne `is_founder`). Personne ne peut modifier, désactiver ou supprimer un fondateur ; un fondateur a pouvoir sur tous les autres membres. Ces règles sont aussi vérifiées côté serveur.

## Règles à respecter à chaque fois

1. **Ne modifier que ce qui est demandé.** Pas d'amélioration ni de nettoyage non demandés ; si tu vois un autre problème, signale-le sans le corriger.
2. **Ne jamais toucher au bouton WhatsApp flottant** : `src/components/DraggableWA.js`.
3. **Vérifier avant de livrer** : `node scripts/check-syntax.js` (syntaxe de tous les fichiers avec @babel/parser), puis `npm run build`, qui doit passer sans erreur ni avertissement.
4. **Sauvegardes Supabase résilientes** : si une colonne n'existe pas, Supabase refuse tout l'enregistrement (erreur 400). Toujours prévoir un second essai sans les colonnes optionnelles ou récentes.
5. Les listes, tests et requêtes SQL se donnent directement dans la discussion, pas dans des fichiers.
6. Répondre en français, simplement et sans remplissage. David dicte souvent à la voix : interpréter avec bon sens.
7. Poser ses questions une seule fois, regroupées à la fin du message.
8. Ne pas reproposer les idées abandonnées (liste plus bas).

## Travailler à deux : une branche par tâche

- `main` = le site en ligne. **On ne pousse jamais directement sur `main`.**
- Avant de commencer : se mettre sur `main`, récupérer la dernière version (`git pull`), puis créer une branche `david/<sujet>` ou `oden/<sujet>`.
- Pousser la branche : Vercel construit un lien de test, en général `https://dadas-drop-git-<branche>-dv-amahs-projects.vercel.app` (les `/` du nom de branche deviennent des `-`). Le lien exact est visible sur GitHub, dans la branche, rubrique « Deployments ».
- Tester sur téléphone, ouvrir une Pull Request, l'autre relit, puis fusion dans `main` → en ligne.
- **Se répartir par fichier** et annoncer à l'autre le fichier sur lequel on travaille, pour éviter les conflits.

## ⚠️ Une seule base de données pour tout

- Les liens de test utilisent **la même base Supabase que le vrai site**. Une commande passée sur un lien de test est une vraie commande dans la base.
- **Une seule personne à la fois modifie la structure de la base** (tables, colonnes, fonctions, droits), et elle prévient l'autre avant.
- Si un changement de base casse l'ancien code, le faire en deux temps : d'abord ajouter sans rien retirer, mettre le nouveau code en ligne, puis retirer l'ancien.
- L'offre gratuite de Supabase met le projet en pause après 7 jours sans activité.

## Où modifier quoi

| Pour modifier… | Fichier |
|---|---|
| Les routes du site et le chargement des données globales (produits, catégories, réglages, promos) | `src/App.js` |
| La connexion à Supabase (`sb.get/post/patch/upsert/del/rpc`, `sbRealtime`) | `src/lib/supabase.js` |
| Prix en FCFA, dates relatives, couleurs, liens produit (slug) | `src/lib/utils.js` |
| Couleurs de la boutique (`C`), de l'admin (`CA`), thèmes saisonniers (`THEMES`) | `src/config/theme.js` |
| Réglages par défaut du site, catégories par défaut | `src/config/defaults.js` |
| Libellés et couleurs des statuts de commande et des paiements | `src/config/status.js` |
| Traductions FR/EN (`T`) | `src/config/i18n.js` |
| Styles partagés (boutons, champs, fenêtres du bas) | `src/config/styles.js` |
| Produits de démonstration | `src/data/demo.js` |
| Petits composants (Overlay, Field, LogoDD, Thumb, Carousel, StarRating, VariantPicker) | `src/components/common.js` |
| Bouton WhatsApp flottant — **NE PAS TOUCHER** | `src/components/DraggableWA.js` |
| Animations et guirlande des thèmes | `src/components/ThemeEffects.js` |
| La boutique (page principale, catalogue, navigation) | `src/shop/ShopApp.js` |
| Carte produit, fiche produit, filtres, menu latéral | `src/shop/ProductCard.js`, `ProductModal.js`, `FilterPanel.js`, `SideMenu.js` |
| Panier | `src/cart/CartDrawer.js` |
| Passage de commande (livraison/retrait, points de fidélité, WhatsApp) | `src/cart/Checkout.js` |
| Suivi de commande côté client | `src/orders/TrackModal.js` |
| Pages À propos, mentions légales, 404, page produit `/article/:slug` | `src/pages/` |
| Admin : connexion, onglets, chargement des données | `src/admin/AdminApp.js` |
| Admin : un onglet | `src/admin/Admin<Nom>Tab.js` (Orders, Products, Cats, Team, Settings, Reviews, Clients, Loyalty, Founder) |
| Rôles et règle des fondateurs | `src/admin/roles.js` |
| Accès à `/admin` | `src/admin/AdminGuard.js` |
| Badge et carte de statistique de l'admin | `src/admin/widgets.js` |

## Supabase : ce qu'il faut savoir

- Tables : `products`, `promos`, `announcements`, `reviews`, `orders`, `loyalty`, `team_users`, `team_sessions`.
- Les réglages du site (`cfg`) sont stockés dans `announcements`, ligne `id = 'config'`, colonne `data`.
- **Équipe (`team_users`) : table fermée.** Le site ne peut ni la lire ni l'écrire directement. Tout passe par des fonctions serveur appelées avec `sb.rpc(...)` : `verify_login` (renvoie le membre + un jeton de session), `team_list`, `team_me`, `team_insert`, `team_update`, `team_delete`, `team_change_password`, `team_check_password`, `team_logout`. Chacune vérifie le jeton (`auth.token`) et les droits. Les mots de passe sont hachés (bcrypt, colonne `pwd_hash`) ; l'ancienne colonne `pwd` est vide et pourra être supprimée.
- **Encore ouvert (à corriger, point 2 bis)** : les autres tables ont une règle d'accès `true` pour tout le monde. Avec la clé publique, n'importe qui peut lire, modifier ou supprimer produits, commandes, promos, avis… Le PIN de l'onglet Fondateur est dans les réglages du site, donc lisible lui aussi.
- La clé `sb_publishable_…` dans le code est faite pour être publique. Ne jamais mettre de clé secrète (`service_role`) dans le dépôt.

## Abandonné — ne pas reproposer

« X personnes regardent », zones de livraison payantes, sélecteur de couleur personnalisé, notification WhatsApp automatique à la commande, avis avec photo, bouton « copier le lien » d'un produit, masquage automatique des articles à stock 0.

## Plan

1. ✅ Organisation à deux : découpage d'`App.js` en fichiers, ce `CLAUDE.md`, travail par branches.
2. ✅ Sécurité du login de l'équipe (fonctions serveur, mots de passe hachés, plus rien dans le code).
   - 2 bis. Protéger les autres tables (vraie connexion Supabase Auth + règles par rôle) et le PIN fondateur.
3. Bouton « assigner un livreur » : il disparaît quand il n'existe aucun livreur → afficher un message à la place (`src/admin/AdminOrdersTab.js`).
4. Le glisser-déposer de l'admin fait défiler toute la page sur téléphone (`AdminProductsTab.js`, `AdminCatsTab.js`, `AdminTeamTab.js`).
5. Le nom anglais des produits (`name_en`) recopie le nom français (`AdminProductsTab.js`).
6. Fidélité : les points ne sont jamais vraiment « dépensés », donc réutilisables (`Checkout.js`, `AdminLoyaltyTab.js`).
7. Récupérer les retours des 5 testeurs.
8. Avant le lancement : nettoyer les données de test, mettre les vrais produits et prix.
9. Empêcher la base de se remettre en pause.
10. Si on part sur les perruques : variantes à plusieurs critères (longueur, couleur, texture, densité).

Remarqué, pas encore traité : l'ordre de l'équipe choisi par glisser-déposer (`sort_order`) est enregistré mais pas relu au chargement (la liste est triée par id).

## Commandes utiles

```
npm install                   # une fois, après avoir cloné
npm start                     # site en local sur http://localhost:3000 (utilise la vraie base)
node scripts/check-syntax.js  # vérifie la syntaxe de tous les fichiers
npm run build                 # doit passer sans avertissement
```
