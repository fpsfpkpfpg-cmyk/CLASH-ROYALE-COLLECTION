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
fs.mkdirSync("_site/data", { recursive: true });
fs.writeFileSync("_site/data/balance-history.json", JSON.stringify({
  generatedAt: new Date().toISOString(),
  source: "Royaledex / Clash Royale Wiki",
  years,
  events: all
}));
console.log("Balance history: " + all.length + " dated updates.");
if (!all.length) throw new Error("No balance history was collected.");
