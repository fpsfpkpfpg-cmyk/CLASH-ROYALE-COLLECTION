# CLASH COMMAND — F2P Collection Coach

Dashboard Clash Royale personnel, hébergé gratuitement avec GitHub Pages et GitHub Actions.

## Fonctionnement
- GitHub Actions interroge le proxy RoyaleAPI avec la clé stockée dans les Secrets GitHub.
- Le workflow récupère le profil, la collection et les combats récents.
- Il publie un instantané JSON dans le site GitHub Pages environ toutes les 6 heures.
- Le tableau de bord est un site statique : aucun serveur Node/Express n'est nécessaire en production.
- Les ressources privées (or, jokers, livres, fragments) restent dans le stockage local du navigateur.

## Activation GitHub Pages
1. Ouvrir Settings → Pages.
2. Dans Build and deployment → Source, choisir **GitHub Actions**.
3. Ouvrir Settings → Secrets and variables → Actions → New repository secret.
4. Nom : `CLASH_ROYALE_API_TOKEN`; valeur : ta clé API Supercell.
5. Ouvrir Actions → **CLASH COMMAND — sync and publish** → Run workflow.

Le workflow s'exécute ensuite automatiquement toutes les 6 heures.

## Clé API Supercell
1. Crée une clé sur https://developer.clashroyale.com/
2. Dans les IP autorisées de cette clé, ajoute **45.79.218.79**, l'adresse indiquée par la documentation RoyaleAPI pour son proxy.
3. Enregistre le token uniquement dans le secret GitHub `CLASH_ROYALE_API_TOKEN`. Ne le mets jamais dans un fichier du dépôt.

Le proxy RoyaleAPI est un service tiers qui relaie les appels vers l'API Supercell.

## Limites et confidentialité
- GitHub Pages avec GitHub Free nécessite un dépôt public. Le site publié est lui aussi accessible publiquement : ne pas y placer d'information privée. La collection et le profil Clash Royale sont des données de jeu publiques ; les stocks de ressources saisis dans le tableau de bord restent dans le navigateur.
- GitHub Pages sert des fichiers statiques et n'exécute pas Express/Node côté serveur.
- L'API publique n'expose pas l'or, les jokers, les livres ni les fragments : saisie manuelle.
- Les recommandations sont encore provisoires : fréquence d'utilisation et écart au niveau maximal. Elles ne constituent pas encore un calcul exact des coûts d'amélioration.

Projet indépendant, non affilié à Supercell.
