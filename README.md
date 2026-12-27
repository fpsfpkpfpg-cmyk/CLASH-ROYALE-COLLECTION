# CLASH COMMAND — F2P Collection Coach

Dashboard personnel Clash Royale pour suivre la collection et prioriser les améliorations sans achats.

## Fonctionnalités actuelles
- Profil et collection réels via l'API officielle Supercell.
- Historique récent des combats et fréquence d'utilisation des cartes (team[0] du battlelog).
- Priorités provisoires calculées à partir de la fréquence d'utilisation et de l'écart au niveau maximal.
- Inventaire privé saisi manuellement : or, jokers, livres et fragments, stocké localement dans le navigateur.
- Clé API conservée côté serveur.

## API et configuration
L'API officielle exige une clé développeur dont l'accès est limité à une adresse IP autorisée. Pour éviter de dépendre d'une IP sortante fixe de l'hébergeur, le projet utilise par défaut le proxy documenté par RoyaleAPI.

1. Crée une clé sur https://developer.clashroyale.com/
2. Dans les IP autorisées de cette clé, ajoute **45.79.218.79** (adresse indiquée par la documentation RoyaleAPI pour son proxy).
3. Dans les variables d'environnement du serveur, renseigne `CLASH_ROYALE_API_TOKEN`.
4. Laisse `CLASH_ROYALE_API_BASE_URL=https://proxy.royaleapi.dev/v1`.

Le proxy est un service tiers : il relaie les appels vers l'API Supercell. Pour utiliser directement l'API officielle, définis `CLASH_ROYALE_API_BASE_URL=https://api.clashroyale.com/v1` et autorise l'IP sortante fixe de ton serveur.

## Installation locale
- Node.js 20+
- `npm install`
- Copier `.env.example` en `.env` et renseigner la clé.
- `npm start`
- Ouvrir `http://localhost:3000`

Ne committe jamais `.env` et ne communique jamais ta clé API dans une conversation.

## Limites à connaître
L'API publique n'expose pas l'inventaire privé d'or, de jokers, de livres ni de fragments : saisie manuelle. Les recommandations actuelles sont des priorités de cartes jouées, pas encore des conseils de dépense : les coûts exacts, les cartes restantes requises, le deck de référence et les données de méta doivent être ajoutés et validés avant de conseiller de dépenser des ressources.

Projet indépendant, non affilié à Supercell.
