const START_LEVEL = { common: 1, rare: 3, epic: 6, legendary: 9, champion: 11 };
const DEFAULT_API = "https://proxy.royaleapi.dev/v1";
const ALLOWED_ORIGINS = new Set([
  "https://fpsfpkpfpg.github.io",
  "https://fpsfpkpfpg-cmyk.github.io"
]);

function cleanTag(value) {
  const tag = String(value || "").trim().replace(/^#/, "").toUpperCase();
  if (!/^[0289PYLQGRJCUV]{3,15}$/.test(tag)) {
    throw Object.assign(new Error("Invalid Clash Royale player tag."), { status: 400 });
  }
  return tag;
}

function json(data, status = 200, origin = "") {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Methods": "GET,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
  if (!origin || ALLOWED_ORIGINS.has(origin) || origin.startsWith("http://localhost:")) {
    headers["Access-Control-Allow-Origin"] = origin || "*";
  }
  return new Response(status === 204 ? null : JSON.stringify(data), { status, headers });
}

async function cr(pathname, env) {
  if (!env.CLASH_ROYALE_API_TOKEN) {
    throw Object.assign(new Error("Server API token is not configured."), { status: 503 });
  }
  const base = (env.CLASH_ROYALE_API_BASE_URL || DEFAULT_API).replace(/\/$/, "");
  const response = await fetch(base + pathname, {
    headers: {
      Authorization: "Bearer " + env.CLASH_ROYALE_API_TOKEN,
      auth: env.CLASH_ROYALE_API_TOKEN,
      Accept: "application/json"
    },
    signal: AbortSignal.timeout(20000)
  });
  const raw = await response.text();
  let data = {};
  try { data = raw ? JSON.parse(raw) : {}; } catch {}
  if (!response.ok) {
    throw Object.assign(new Error(data.message || data.reason || ("Clash Royale API returned HTTP " + response.status)), { status: response.status });
  }
  return data;
}

async function buildAnalysis(input, env) {
  const tag = cleanTag(input);
  const encoded = encodeURIComponent("#" + tag);
  const player = await cr("/players/" + encoded, env);
  let rawBattles = [], battleError = null, catalog = [], supportCatalog = [];
  const [battleResult, catalogResult] = await Promise.allSettled([
    cr("/players/" + encoded + "/battlelog", env),
    cr("/cards", env)
  ]);
  if (battleResult.status === "fulfilled") rawBattles = Array.isArray(battleResult.value) ? battleResult.value : [];
  else battleError = battleResult.reason?.message || "Battlelog unavailable";
  if (catalogResult.status === "fulfilled") {
    const response = catalogResult.value;
    catalog = Array.isArray(response.items) ? response.items : Array.isArray(response) ? response : [];
    supportCatalog = Array.isArray(response.supportItems) ? response.supportItems : [];
  } else {
    console.warn("Card catalogue unavailable:", catalogResult.reason?.message || "Unknown error");
  }

  const usage = new Map();
  const battles = rawBattles.slice(0, 30).map(b => {
    const own = b.team?.[0] || {}, enemy = b.opponent?.[0] || {};
    let result = "unknown";
    if (typeof b.boatBattleWon === "boolean") result = b.boatBattleWon ? "win" : "loss";
    else if (Number.isFinite(Number(own.trophyChange)) && Number(own.trophyChange) !== 0) result = Number(own.trophyChange) > 0 ? "win" : "loss";
    else if (Number.isFinite(own.crowns) && Number.isFinite(enemy.crowns)) result = own.crowns > enemy.crowns ? "win" : own.crowns < enemy.crowns ? "loss" : "draw";
    const mode = b.gameMode?.name || b.type || "Unknown";
    const modeId = Number(b.gameMode?.id);
    const isCrownSeries = modeId === 72000513 || mode === "Competitive_Multideck";
    return {
      time: b.battleTime || "", type: b.type || "", mode,
      ranked: b.type === "pathOfLegend" || /pathOfLegend|ranked1v1/i.test(mode),
      crownSeries: isCrownSeries, result, crowns: own.crowns ?? null,
      opponentCrowns: enemy.crowns ?? null, opponent: enemy.name || "Opponent",
      enemyDeck: (enemy.cards || []).map(c => c.name).filter(Boolean),
      deck: (own.cards || []).map(c => c.name).filter(Boolean)
    };
  });

  let battleCount = 0;
  for (const battle of battles) {
    if (!battle.deck.length) continue;
    battleCount++;
    for (const name of battle.deck) {
      const stats = usage.get(name) || { played: 0, wins: 0, losses: 0 };
      stats.played++;
      if (battle.result === "win") stats.wins++;
      if (battle.result === "loss") stats.losses++;
      usage.set(name, stats);
    }
  }

  const collectionBadge = (player.badges || []).find(b => b.name === "CollectionLevel");
  player.collectionLevel = Number(player.collectionLevel) > 0 ? Number(player.collectionLevel) : Number(collectionBadge?.progress) || null;
  const owned = player.cards || [], ownedSupport = player.supportCards || [];
  const tower = supportCatalog.map(c => ({ ...c, type: "towerTroop" }));
  const towerNames = new Set(tower.map(c => c.name));
  const missing = ownedSupport.filter(c => !towerNames.has(c.name)).map(c => ({ ...c, type: "towerTroop" }));
  const seenCards = new Set();
  const full = catalog.concat(tower, missing).filter(c => {
    const key = String(c.id ?? c.name ?? "").toLowerCase();
    if (seenCards.has(key)) return false;
    seenCards.add(key);
    return true;
  });
  const source = full.length ? full : owned.concat(ownedSupport.map(c => ({ ...c, type: "towerTroop" })));
  player.catalogueComplete = catalog.length > 0;
  player.towerCatalogueComplete = supportCatalog.length > 0;
  player.cards = source.map(base => {
    const card = owned.concat(ownedSupport).find(x => x.name === base.name);
    const rarity = String(base.rarity?.name || base.rarity || card?.rarity?.name || card?.rarity || "").toLowerCase();
    const apiMax = Number(card?.maxLevel), apiLevel = Number(card?.level), display = Number(card?.displayLevel);
    const level = card
      ? (Number.isFinite(display) && display > 0 ? display
        : Number.isFinite(apiLevel) && apiLevel > 0 && Number.isFinite(apiMax) && apiMax > 0
          ? Math.min(16, apiLevel + Math.max(0, 16 - apiMax)) : apiLevel)
      : (START_LEVEL[rarity] || 1);
    const stats = usage.get(base.name) || { played: 0, wins: 0, losses: 0 };
    const decided = stats.wins + stats.losses;
    return {
      ...base, ...(card || {}), rarity,
      apiLevel: Number.isFinite(apiLevel) ? apiLevel : null,
      apiMaxLevel: Number.isFinite(apiMax) ? apiMax : null,
      level: Number.isFinite(level) ? level : (START_LEVEL[rarity] || 1),
      maxLevel: 16, count: Number(card?.count) || 0, unlocked: Boolean(card),
      usageBattles: stats.played,
      usageRate: battleCount ? Math.round(stats.played / battleCount * 100) : 0,
      cardWins: stats.wins, cardLosses: stats.losses,
      cardWinRate: decided ? Math.round(stats.wins / decided * 1000) / 10 : null
    };
  });
  return { tag, generatedAt: new Date().toISOString(), battleCount, battles, battleError, player };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") return json({}, 204, origin);
    if (request.method !== "GET") return json({ error: "Method not allowed." }, 405, origin);
    if (url.pathname === "/api/health") {
      return json({ ok: true, configured: Boolean(env.CLASH_ROYALE_API_TOKEN) }, 200, origin);
    }
    const analysis = url.pathname.match(/^\/api\/player\/([^/]+)\/analysis$/);
    const playerRoute = url.pathname.match(/^\/api\/player\/([^/]+)$/);
    const battlelog = url.pathname.match(/^\/api\/player\/([^/]+)\/battlelog$/);
    try {
      if (analysis) return json(await buildAnalysis(decodeURIComponent(analysis[1]), env), 200, origin);
      if (playerRoute) return json(await cr("/players/" + encodeURIComponent("#" + cleanTag(decodeURIComponent(playerRoute[1]))), env), 200, origin);
      if (battlelog) return json(await cr("/players/" + encodeURIComponent("#" + cleanTag(decodeURIComponent(battlelog[1]))) + "/battlelog", env), 200, origin);
      if (url.pathname === "/api/cards") return json(await cr("/cards", env), 200, origin);
      return json({ error: "Not found." }, 404, origin);
    } catch (error) {
      return json({ error: error?.message || "Internal server error." }, error?.status || 500, origin);
    }
  }
};
