# CLASH COMMAND — F2P Collection Coach

A free Clash Royale player dashboard. The frontend is published with GitHub Pages; live player data is fetched through a small Express API hosted on Railway.

## Architecture
- **GitHub Pages** serves the static frontend from `public/`.
- **Railway** runs `server.js` and exposes the live player-analysis API.
- The browser requests `/api/player/:tag/analysis` from the Railway API when a player tag is synchronized.
- The Clash Royale API token is stored only as a Railway service variable named `CLASH_ROYALE_API_TOKEN`. It is never shipped to the browser or GitHub Pages.
- Player resources and progress history are stored locally in the browser.

## Deployment
### Frontend (GitHub Pages)
1. Open repository Settings → Pages.
2. Set Build and deployment source to **GitHub Actions**.
3. Push changes to `main`, or manually run **CLASH COMMAND — deploy static site** from the Actions tab.
4. The workflow validates `public/app.js`, copies `public/` to the Pages artifact, and deploys it.

### API (Railway)
The Railway service runs `node server.js`. Required service variables:
- `CLASH_ROYALE_API_TOKEN`: Supercell developer API key.
- `CLASH_ROYALE_API_BASE_URL`: optional; defaults to `https://proxy.royaleapi.dev/v1`.
- `ALLOWED_ORIGINS`: optional comma-separated browser origins. The default allows the project's GitHub Pages origins.

Railway supplies `PORT` automatically. For local development, copy `.env.example` to `.env`, add your API token, then run `npm install` and `npm start`.

## Supercell API key
Create a key at https://developer.clashroyale.com/. The backend uses the RoyaleAPI proxy by default. Keep the token in Railway variables only; never commit it or put it in frontend code.

## Limitations and privacy
- The website and repository are public. Do not enter secrets or private information in the site.
- Player profile, card collection, and battle data are public game data retrieved from the API.
- Gold, gems, Wild Cards, Boost Potions, and shards are not available through the player API and are entered manually; these values stay in the browser's local storage.
- Recommendations are estimates based on collection levels and available usage data.

Independent project, not affiliated with Supercell.
