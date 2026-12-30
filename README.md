# CLASH COMMAND — F2P Collection Coach

A free personal Clash Royale dashboard hosted with GitHub Pages and GitHub Actions.

## How it works
- GitHub Actions calls the RoyaleAPI proxy using the key stored in GitHub Secrets.
- The workflow retrieves the player profile, card collection, and recent battles.
- It publishes a JSON snapshot to GitHub Pages approximately every 6 hours.
- The dashboard is a static website; no Node/Express server is required in production.
- Private resources (gold, gems, Wild Cards, Boost Potions, and shards) remain in the browser's local storage.

## Enable GitHub Pages
1. Open Settings → Pages.
2. Under Build and deployment → Source, select **GitHub Actions**.
3. Open Settings → Secrets and variables → Actions → New repository secret.
4. Name: `CLASH_ROYALE_API_TOKEN`; value: your Supercell API key.
5. Open Actions → **CLASH COMMAND — sync and publish** → Run workflow.

The workflow then runs automatically every 6 hours.

## Supercell API key
1. Create a key at https://developer.clashroyale.com/
2. Add **45.79.218.79** to the key's allowed IP addresses, as specified by RoyaleAPI for its proxy.
3. Store the token only in the GitHub secret `CLASH_ROYALE_API_TOKEN`. Never add it to a repository file.

The RoyaleAPI proxy is a third-party service that relays requests to the Supercell API.

## Limitations and privacy
- GitHub Pages with GitHub Free requires a public repository. The published website is also publicly accessible: do not put private information there. Your Clash Royale profile and collection are public game data; resource balances entered in the dashboard remain in your browser.
- GitHub Pages serves static files and does not run Express/Node server-side.
- The public API does not expose gold, Wild Cards, Boost Potions, or shards; these must be entered manually.
- Recommendations are provisional and based on usage frequency and the gap to the maximum level. They do not yet calculate exact upgrade costs.

Independent project, not affiliated with Supercell.
