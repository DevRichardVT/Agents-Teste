import { writeFileSync, renameSync } from "node:fs";
import { pathToFileURL } from "node:url";
import Anthropic from "@anthropic-ai/sdk";

// Edite aqui os temas. Cada consulta vira uma busca no Google News; os resultados são intercalados.
export const TOPICS = [
  { id: "economia-politica", name: "Economia e política", queries: ["economia Brasil", "política Brasil"] },
  { id: "saude-sociedade", name: "Saúde e sociedade", queries: ["saúde", "educação OR segurança pública OR sociedade"] },
  { id: "cultura-tv-esportes", name: "Cultura, TV e esportes", queries: ["cultura OR cinema OR música", "novela OR televisão OR reality", "futebol OR esportes"] },
  { id: "mundo", name: "Mundo", queries: ["guerra OR conflito OR diplomacia OR ONU", "Estados Unidos OR China OR Europa OR Rússia OR Oriente Médio"] },
];
const MODEL = "claude-opus-5-5";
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

// Keeps only ids present in `articles`; drops items left without sources.
export function keepCited(items, articles) {
  const ids = new Set(articles.map((a) => a.id));
  return items
    .map((p) => ({ ...p, sources: [...new Set(p.sources)].filter((id) => ids.has(id)) }))
    .filter((p) => p.sources.length);
}

export function cleanTopic(s, articles, windowStart, windowEnd) {
  const keyPoints = keepCited(s.keyPoints, articles).slice(0, 4);
  const timeline = keepCited(s.timeline, articles)
    .filter((t) => t.date >= windowStart && t.date <= windowEnd)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4);
  if (!s.headline || !s.summary || !keyPoints.length || !timeline.length) throw new Error("resumo sem pontos com fonte válida");
  return { headline: s.headline, summary: s.summary, keyPoints, timeline };
}

export function cleanLead(lead, topics) {
  const topic = topics.find((t) => t.id === lead.topicId);
  const [ok] = topic ? keepCited([lead], topic.articles) : [];
  if (!ok || !ok.title || !ok.text) throw new Error("destaque sem tema ou fonte válida");
  return { topicId: ok.topicId, title: ok.title, text: ok.text, sources: ok.sources };
}

const RULES = `Você escreve um briefing de notícias em português do Brasil para uma equipe que lê tudo em 3 a 5 minutos.
Regras:
- Use SOMENTE o que os artigos fornecidos dizem (título, veículo e data). Nunca acrescente fatos, números, nomes ou contexto que não estejam neles.
- Todo item deve citar, em "sources", os ids dos artigos de entrada que o sustentam (ex.: "a3"). Não invente ids.
- Tom neutro e informativo, sem opinião nem adjetivos de valor. Frases curtas.
- Responda direto, sem preâmbulo.`;

const item = (extra) => ({
  type: "object", additionalProperties: false, required: [...Object.keys(extra), "text", "sources"],
  properties: { ...extra, text: { type: "string" }, sources: { type: "array", items: { type: "string" } } },
});
const TOPIC_SCHEMA = {
  type: "object", additionalProperties: false, required: ["headline", "summary", "keyPoints", "timeline"],
  properties: {
    headline: { type: "string" },
    summary: { type: "string" },
    keyPoints: { type: "array", items: item({}) },
    timeline: { type: "array", items: item({ date: { type: "string", format: "date" } }) },
  },
};

async function ask(client, system, content, schema) {
  const res = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default", // a policy decline re-runs on Anthropic's recommended model inside the same call
    system,
    output_config: { effort: "medium", format: { type: "json_schema", schema } },
    messages: [{ role: "user", content }],
  });
  if (res.stop_reason !== "end_turn") throw new Error(`stop_reason ${res.stop_reason}`);
  // After a mid-output fallback, only the content after the last fallback block is the final answer.
  const final = res.content.slice(res.content.findLastIndex((b) => b.type === "fallback") + 1);
  return JSON.parse(final.filter((b) => b.type === "text").map((b) => b.text).join(""));
}

async function summarise(client, topic, articles, windowStart, windowEnd) {
  const system = `${RULES}
Formato:
- headline: uma frase, até 140 caracteres, dizendo onde o assunto está agora.
- summary: no máximo 2 parágrafos curtos separados por uma linha em branco, até 600 caracteres no total.
- keyPoints: 3 a 4 pontos, cada um com até 220 caracteres.
- timeline: 3 a 4 marcos em ordem cronológica, cada um com até 140 caracteres e data AAAA-MM-DD entre ${windowStart} e ${windowEnd} (use a data de publicação do artigo citado).
- Não repita: a timeline traz só acontecimentos datados que não estão nos keyPoints, e o summary não repete o headline, os keyPoints nem a timeline: ele explica contexto e consequência, os fatos ficam nos pontos e na timeline.`;
  const input = articles.map(({ id, title, source, publishedAt }) => ({ id, title, source, publishedAt }));
  const s = await ask(client, system, `Tema: ${topic.name}\nPeríodo: ${windowStart} a ${windowEnd}\n\nArtigos:\n${JSON.stringify(input, null, 1)}`, TOPIC_SCHEMA);
  return cleanTopic(s, articles, windowStart, windowEnd);
}

async function pickLead(client, topics) {
  const system = `${RULES}
Escolha o desenvolvimento mais importante dos últimos 14 dias entre todos os temas: o destaque do dia.
- topicId: o id do tema escolhido.
- title: até 90 caracteres.
- text: 2 frases, até 320 caracteres no total, dizendo por que este é o fato mais importante; não repita o headline nem os pontos do tema.
- sources: ids de artigos citados nos pontos do tema escolhido.`;
  const input = topics.map(({ id, name, headline, keyPoints }) => ({ id, name, headline, keyPoints }));
  const schema = item({ topicId: { type: "string", enum: topics.map((t) => t.id) }, title: { type: "string" } });
  return cleanLead(await ask(client, system, JSON.stringify(input, null, 1), schema), topics);
}

async function main() {
  if (!process.env.ANTHROPIC_API_KEY)
    throw new Error("ANTHROPIC_API_KEY vazia: crie o segredo em Settings > Secrets and variables > Actions do repositório.");
  const now = new Date();
  const since = new Date(now - DAYS * 864e5);
  const windowStart = since.toISOString().slice(0, 10), windowEnd = now.toISOString().slice(0, 10);
  const client = new Anthropic(); // ANTHROPIC_API_KEY from the environment
  const tagged = (label, fn) => fn().catch((e) => { throw new Error(`${label}: ${e.message}`, { cause: e }); });
  const fetched = [];
  for (const t of TOPICS) // fetch everything first, so a news failure costs no API calls
    fetched.push(await tagged(t.id, async () => {
      const articles = await fetchTopic(t, since);
      if (!articles.length) throw new Error("nenhuma notícia encontrada");
      return articles;
    }));
  const topics = await Promise.all(TOPICS.map((t, i) => tagged(t.id, async () =>
    ({ id: t.id, name: t.name, ...(await summarise(client, t, fetched[i], windowStart, windowEnd)), articles: fetched[i] }))));
  const lead = await tagged("destaque", () => pickLead(client, topics));
  const briefing = { generatedAt: now.toISOString(), windowStart, windowEnd, model: MODEL, lead, topics };
  // Fail safe: any error above exits non-zero before this point, leaving the previous briefing untouched.
  writeFileSync(`${OUT}.tmp`, JSON.stringify(briefing, null, 2) + "\n");
  renameSync(`${OUT}.tmp`, OUT);
  console.log(`${OUT}: ${topics.map((t) => `${t.id}=${t.articles.length}`).join(", ")}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
