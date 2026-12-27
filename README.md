# CLASH COMMAND — F2P Collection Coach

Dashboard personnel pour analyser la collection Clash Royale et prioriser les améliorations sans achats.

## Fonctionnalités
- Récupération des cartes, niveaux, compteurs, trophées et niveau du roi via l'API officielle.
- Clé API conservée côté serveur (jamais envoyée au navigateur).
- Inventaire manuel des ressources non exposées par l'API : or, jokers, livres et fragments.
- Tableau de collection filtrable.
- Première couche de recommandations explicables (à enrichir avec deck actif, coûts d'amélioration et statistiques de méta).

## Prérequis
- Node.js 20+
- Clé API développeur Supercell Clash Royale. Créer une clé dans le portail développeur Supercell et autoriser l'adresse IP publique du serveur.

## Installation
1. `npm install`
2. Copier `.env.example` vers `.env`
3. Renseigner `CLASH_ROYALE_API_TOKEN` et éventuellement `DEFAULT_PLAYER_TAG`
4. `npm start`
5. Ouvrir `http://localhost:3000`

## Limites importantes
L'API joueur ne donne pas les stocks privés d'or, de jokers, de livres ni de fragments. Ces données sont donc saisies manuellement et stockées dans le navigateur. Les recommandations affichées sont une première base heuristique, pas encore un moteur final tenant compte des coûts exacts, du deck réellement joué et des tendances compétitives. Ne pas dépenser de ressources sur la seule base d'un score indicatif.

## Déploiement
Déployer le serveur Node sur un hébergeur compatible et définir les variables d'environnement. Ne jamais committer le fichier `.env`.
