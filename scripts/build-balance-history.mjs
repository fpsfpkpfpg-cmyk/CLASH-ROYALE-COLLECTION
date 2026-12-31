import fs from "node:fs";

const years = Array.from({ length: 11 }, (_, i) => 2026 - i);
const months = "January February March April May June July August September October November December".split(" ");
const datePattern = /^(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+\d{4}$/;
const decode = (s) => s
  .replace(/&nbsp;|&#160;/g, " ")
  .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));

function pageLines(html) {
  return decode(html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<\/(?:p|div|li|h[1-6]|section|article|tr|td|th|br|ul|ol)>/gi, "\n")
    .replace(/<br\s*\/?\s*>/gi, "\n")
    .replace(/<[^>]+>/g, " "))
    .split(/\r?\n/)
    .map(x => x.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

const all = [];
for (const year of years) {
  const url = "https://royaledex.com/en/balance-changes?ano=" + year;
  try {
    const response = await fetch(url, { headers: { "user-agent": "CLASH-COMMAND balance-history collector/1.0" }, signal: AbortSignal.timeout(25000) });
    if (!response.ok) throw new Error("HTTP " + response.status);
    const lines = pageLines(await response.text());
    let current = null;
    for (const line of lines) {
      if (datePattern.test(line)) {
        if (current && current.items.length) all.push(current);
        current = { year, date: line, source: url, items: [] };
        continue;
      }
      if (!current) continue;
      if (/^\d+ card changes in \d{4}/i.test(line) || /^Read from the Clash Royale Wiki/i.test(line)) continue;
      if (/^(Balance changes|Year|Filter by type|All|Buff|Nerf|Rework)$/i.test(line)) continue;
      if (/^ImageLike|^ImageDislike/i.test(line)) continue;
      if (line.length > 1 && !/^EN$|^Português$|^English$|^Español$/i.test(line)) current.items.push(line);
    }
    if (current && current.items.length) all.push(current);
    console.log(year + ": " + (all.filter(x => x.year === year).length) + " update dates");
  } catch (error) {
    console.warn("Balance archive " + year + " unavailable: " + error.message);
  }
}

if (!all.length) {
  console.log("Royaledex blocked; falling back to RoyaleAPI balance archive.");
  const indexUrl = "https://royaleapi.com/blog/tags/balance?lang=en";
  const indexResponse = await fetch(indexUrl, { headers: { "user-agent": "Mozilla/5.0 CLASH-COMMAND balance-history" }, signal: AbortSignal.timeout(30000) });
  if (!indexResponse.ok) throw new Error("RoyaleAPI archive unavailable: HTTP " + indexResponse.status);
  const indexHtml = await indexResponse.text();
  const paths = [...new Set([...indexHtml.matchAll(/href=["'](\\/blog\\/[a-zA-Z0-9_-]+)["']/g)].map(m => m[1]))].slice(0, 150);
  for (const path of paths) {
    try {
      const url = "https://royaleapi.com" + path;
      const response = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 CLASH-COMMAND balance-history" }, signal: AbortSignal.timeout(20000) });
      if (!response.ok) continue;
      const html = await response.text();
      const lines = pageLines(html);
      const titleMatch = html.match(/<h1[^>]*>([\\s\\S]*?)<\\/h1>/i);
      const title = titleMatch ? decode(titleMatch[1].replace(/<[^>]+>/g, " ")).trim() : path.split("/").pop();
      const date = lines.find(line => /20\\d{2}/.test(line) && /(January|February|March|April|May|June|July|August|September|October|November|December)/i.test(line));
      if (!date) continue;
      const yearMatch = date.match(/20\\d{2}/);
      if (!yearMatch) continue;
      const bodyStart = Math.max(0, lines.findIndex(line => /^Table of Contents$/i.test(line)));
      const items = lines.slice(bodyStart || 0).filter(line => line.length > 2 && !/^Table of Contents$/i.test(line) && !/^Author:/i.test(line)).slice(0, 220);
      all.push({ year: Number(yearMatch[0]), date, title, source: url, items });
    } catch (error) {
      console.warn("RoyaleAPI article skipped " + path + ": " + error.message);
    }
  }
  console.log("RoyaleAPI fallback collected " + all.length + " articles.");
}
fs.mkdirSync("_site/data", { recursive: true });
fs.writeFileSync("_site/data/balance-history.json", JSON.stringify({
  generatedAt: new Date().toISOString(),
  source: "Royaledex / Clash Royale Wiki",
  years,
  events: all
}));
console.log("Balance history: " + all.length + " dated updates.");
if (!all.length) throw new Error("No balance history could be collected from Royaledex or RoyaleAPI.");
