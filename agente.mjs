import { writeFileSync, renameSync } from "node:fs";
import { pathToFileURL } from "node:url";

// Edite aqui os temas. Cada consulta vira uma busca no Google News; os resultados são intercalados.
export const TOPICS = [
  { id: "economia-politica", name: "Economia e política", queries: ["economia Brasil", "política Brasil"] },
  { id: "saude-sociedade", name: "Saúde e sociedade", queries: ["saúde", "educação OR segurança pública OR sociedade"] },
  { id: "cultura-tv-esportes", name: "Cultura, TV e esportes", queries: ["cultura OR cinema OR música", "novela OR televisão OR reality", "futebol OR esportes"] },
  { id: "mundo", name: "Mundo", queries: ["guerra OR conflito OR diplomacia OR ONU", "Estados Unidos OR China OR Europa OR Rússia OR Oriente Médio"] },
];
const DAYS = 14;
const MAX_ARTICLES = 25;
const OUT = "site/briefing.json";

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) =>
    e[0] !== "#" ? ENTITIES[e.toLowerCase()] ?? m : String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : +e.slice(1)));

export function parseRss(xml, since) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)]
    .map(([, item]) => {
      const tag = (t) => decode(item.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`))?.[1] ?? "").trim();
      const source = tag("source");
      let title = tag("title");
      if (source && title.endsWith(` - ${source}`)) title = title.slice(0, -source.length - 3);
      return { title, source, url: tag("link"), date: new Date(tag("pubDate")) };
    })
    .filter((a) => a.title && a.url && a.date >= since) // invalid dates compare false and are dropped
    .map(({ date, ...a }) => ({ ...a, publishedAt: date.toISOString() }));
}

// Interleave by Google's relevance rank (so the pick spreads over the 14 days), dedupe, cap, then newest first.
export function pickArticles(lists, max = MAX_ARTICLES) {
  const seen = new Set(), out = [];
  for (let i = 0; out.length < max && lists.some((l) => i < l.length); i++)
    for (const a of lists.map((l) => l[i]).filter(Boolean)) {
      const key = a.title.toLowerCase();
      if (!seen.has(key) && out.length < max) seen.add(key), out.push(a);
    }
  return out.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).map((a, i) => ({ id: `a${i + 1}`, ...a }));
}

// Sequential with retries: Google News answers 429 to bursts, even to a few requests in a row.
export async function fetchTopic(topic, since) {
  const lists = [];
  for (const q of topic.queries) {
    for (let attempt = 1; ; attempt++) {
      const res = await fetch(`https://news.google.com/rss/search?q=${encodeURIComponent(`${q} when:${DAYS}d`)}&hl=pt-BR&gl=BR&ceid=BR:pt-419`, { signal: AbortSignal.timeout(30_000) });
      if (res.ok) { lists.push(parseRss(await res.text(), since)); break; }
      if (attempt === 4 || (res.status !== 429 && res.status < 500)) throw new Error(`Google News respondeu ${res.status} para "${q}"`);
      await new Promise((r) => setTimeout(r, attempt * 10_000));
    }
  }
  return pickArticles(lists);
}

const STOP = new Set(["sobre", "depois", "contra", "entre", "durante", "segundo", "após", "antes", "desde", "ainda", "quando", "sendo", "ficam", "ficou", "forma"]);
const words = (t) => new Set((t.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((w) => w.length >= 5 && !STOP.has(w)));
const spDay = (iso) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const dm = (d) => `${+d.slice(8)} de ${MESES[+d.slice(5, 7) - 1]}`;
const pl = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// Rule-based digest of one topic: stories repeated by more outlets (titles sharing >= 3 significant words) come first.
function digestTopic(articles) {
  const w = articles.map((a) => words(a.title));
  const ranked = articles
    .map((a, i) => ({ a, m: articles.filter((b, j) => j !== i && [...w[i]].filter((x) => w[j].has(x)).length >= 3) }))
    .sort((x, y) => y.m.length - x.m.length || y.a.publishedAt.localeCompare(x.a.publishedAt));
  const used = new Set(), keyPoints = [];
  for (const { a, m } of ranked) {
    if (keyPoints.length === 4) break;
    if (used.has(a.id)) continue;
    const sources = [a.id, ...m.slice(0, 2).map((x) => x.id)];
    [a, ...m].forEach((x) => used.add(x.id)); // every look-alike of this story, not just the 3 shown, so it can't come back as another point
    keyPoints.push({ text: a.title, sources });
  }
  const days = new Map(); // best article per day, up to 4 days; key-point articles only if that leaves fewer than 3
  for (const [max, ok] of [[4, (a) => !used.has(a.id)], [3, () => true]]) {
    for (const { a } of ranked) if (days.size < max && ok(a) && !days.has(spDay(a.publishedAt))) days.set(spDay(a.publishedAt), a);
    if (days.size >= 3) break;
  }
  const timeline = [...days].sort(([x], [y]) => x.localeCompare(y)).map(([date, a]) => ({ date, text: a.title, sources: [a.id] }));
  const ds = articles.map((a) => spDay(a.publishedAt)).sort(), first = ds[0], last = ds.at(-1);
  const range = first === last ? `em ${dm(first)}` : first.slice(0, 7) === last.slice(0, 7) ? `entre ${+first.slice(8)} e ${dm(last)}` : `entre ${dm(first)} e ${dm(last)}`;
  const summary = `${pl(articles.length, "notícia", "notícias")} de ${pl(new Set(articles.map((a) => a.source)).size, "veículo", "veículos")} ${range}.`;
  const top = ranked[0];
  return { headline: keyPoints[0].text, summary, keyPoints, timeline, outlets: new Set([top.a, ...top.m].map((x) => x.source)).size, score: top.m.length };
}

// topics: [{ id, name, articles }] -> { lead, topics } in the shape the page reads.
export function digest(topics) {
  const done = topics.map((t) => ({ t, ...digestTopic(t.articles) }));
  const best = done.reduce((x, y) => (y.score > x.score ? y : x));
  const n = best.outlets;
  return {
    lead: { topicId: best.t.id, title: best.headline, text: `Notícia repetida por ${pl(n, "veículo", "veículos")} nos últimos ${DAYS} dias.`, sources: best.keyPoints[0].sources },
    topics: done.map(({ t, headline, summary, keyPoints, timeline }) => ({ id: t.id, name: t.name, headline, summary, keyPoints, timeline, articles: t.articles })),
  };
}

async function main() {
  const now = new Date();
  const since = new Date(now - DAYS * 864e5);
  const windowStart = since.toISOString().slice(0, 10), windowEnd = now.toISOString().slice(0, 10);
  const tagged = (label, fn) => fn().catch((e) => { throw new Error(`${label}: ${e.message}`, { cause: e }); });
  const fetched = [];
  for (const t of TOPICS)
    fetched.push(await tagged(t.id, async () => {
      const articles = await fetchTopic(t, since);
      if (!articles.length) throw new Error("nenhuma notícia encontrada");
      return articles;
    }));
  const { lead, topics } = digest(TOPICS.map((t, i) => ({ id: t.id, name: t.name, articles: fetched[i] })));
  const briefing = { generatedAt: now.toISOString(), windowStart, windowEnd, lead, topics };
  // Fail safe: any error above exits non-zero before this point, leaving the previous briefing untouched.
  writeFileSync(`${OUT}.tmp`, JSON.stringify(briefing, null, 2) + "\n");
  renameSync(`${OUT}.tmp`, OUT);
  console.log(`${OUT}: ${topics.map((t) => `${t.id}=${t.articles.length}`).join(", ")}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
