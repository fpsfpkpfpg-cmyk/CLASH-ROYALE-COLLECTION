# CLASH COMMAND — F2P Collection Coach

A free Clash Royale player dashboard. The frontend is published with GitHub Pages; its API can run on Cloudflare Workers.

## Architecture
- **GitHub Pages** serves the static frontend from `public/`.
- **Cloudflare Workers** runs `worker.js` and exposes the player-analysis API.
- The browser requests `/api/player/:tag/analysis` from the Worker when a player tag is synchronized.
- The Clash Royale API token is stored only as a Cloudflare Worker secret named `CLASH_ROYALE_API_TOKEN`. It is never shipped to the browser or GitHub Pages.
- Player resources and progress history are stored locally in the browser.

## Cloudflare Workers deployment
1. Create/sign in to a free Cloudflare account: https://dash.cloudflare.com/sign-up.
2. Open **Workers & Pages** and choose a Workers subdomain (the `workers.dev` subdomain).
3. From the repository root, authenticate Wrangler with `npx wrangler login`.
4. Deploy the API: `npm run cf:deploy`.
5. Add the API key as a secret (never as a plain variable): `npx wrangler secret put CLASH_ROYALE_API_TOKEN`. Paste the existing Supercell/RoyaleAPI key into the terminal prompt, not into GitHub or this chat.
6. Optional: set `CLASH_ROYALE_API_BASE_URL` as a Worker variable only if you use a non-default API endpoint. The default is `https://proxy.royaleapi.dev/v1`.
7. Test `https://clash-command-api.<your-workers-subdomain>.workers.dev/api/health`. It should return `{"ok":true,"configured":true}`.
8. Test a real profile at `/api/player/<TAG>/analysis`.
9. Only after both tests pass, replace `API_ORIGIN` in `public/app.js` with the exact Worker URL and push to `main`. GitHub Pages then publishes the frontend update.

The Worker allows the project's GitHub Pages origins and local development. Do not remove the existing Railway deployment until Cloudflare has passed the health and real-profile tests.

## Local API development
- Existing Express/Railway API: copy `.env.example` to `.env`, add your token locally, then run `npm install` and `npm start`.
- Worker local test: create a local `.dev.vars` file containing `CLASH_ROYALE_API_TOKEN="your-key"` (never commit it), then run `npm run cf:dev`.

## GitHub Pages
1. Open repository Settings → Pages.
2. Set Build and deployment source to **GitHub Actions**.
3. Push changes to `main`, or manually run **CLASH COMMAND — deploy static site** from the Actions tab.

## Supercell API key
Create a key at https://developer.clashroyale.com/. The backend uses the RoyaleAPI proxy by default. Keep the token in Cloudflare Worker secrets (or Railway variables while Railway remains active); never commit it or put it in frontend code.

## Free plan and limits
Cloudflare Workers Free currently includes 100,000 Worker requests per day and 10 ms CPU time per invocation. Outbound fetches to the Clash Royale API are subrequests and are not separately counted as incoming Worker requests. This is a generous starting point for a personal dashboard, but the CPU limit and daily request quota still apply; check Cloudflare's live limits before scaling.

## Limitations and privacy
- The website and repository are public. Do not enter secrets or private information in the site.
- Player profile, card collection, and battle data are public game data retrieved from the API.
- Gold, gems, Wild Cards, Boost Potions, and shards are not available through the player API and are entered manually; these values stay in the browser's local storage.
- Recommendations are estimates based on collection levels and available usage data.

Independent project, not affiliated with Supercell.
