import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRss, pickArticles, keepCited, cleanTopic, cleanLead } from "../agente.mjs";

const item = (title, date, source = "Agência Brasil", link = "https://news.google.com/x") =>
  `<item><title>${title}</title><link>${link}</link><pubDate>${date}</pubDate><source url="https://s.example">${source}</source></item>`;
const since = new Date("2026-12-03T00:00:00Z");

test("parseRss decodes entities, strips source suffix and filters by pubDate", () => {
  const xml = `<rss><channel>${[
    item("PIB &amp; inflação: &quot;alerta&quot; d&#39;agora &#x2014; ok - Agência Brasil", "Fri, 11 Dec 2026 14:41:59 GMT"),
    item("Notícia antiga - G1", "Mon, 01 Dec 2026 10:00:00 GMT", "G1"),
    item("Data inválida - G1", "ontem", "G1"),
    item("Título sem sufixo", "Sat, 12 Dec 2026 08:00:00 GMT", "R&amp;D News"),
  ].join("")}</channel></rss>`;
  assert.deepEqual(parseRss(xml, since), [
    { title: `PIB & inflação: "alerta" d'agora — ok`, source: "Agência Brasil", url: "https://news.google.com/x", publishedAt: "2026-12-11T14:41:59.000Z" },
    { title: "Título sem sufixo", source: "R&D News", url: "https://news.google.com/x", publishedAt: "2026-12-12T08:00:00.000Z" },
  ]);
});

test("pickArticles interleaves, dedupes by title, caps and sorts newest first with ids", () => {
  const a = (title, d) => ({ title, source: "S", url: "u", publishedAt: `2026-12-${d}T00:00:00.000Z` });
  const out = pickArticles([[a("X", 10), a("Y", "05")], [a("x", 12), a("Z", 15)]], 3);
  assert.deepEqual(out.map((o) => [o.id, o.title]), [["a1", "Z"], ["a2", "X"], ["a3", "Y"]]);
});

const articles = [{ id: "a1" }, { id: "a2" }];

test("keepCited drops unknown ids and items left without sources", () => {
  assert.deepEqual(keepCited([{ text: "p1", sources: ["a1", "a9", "a1"] }, { text: "p2", sources: ["a7"] }], articles),
    [{ text: "p1", sources: ["a1"] }]);
});

test("cleanTopic filters timeline to the window, sorts it, and fails when nothing is cited", () => {
  const s = {
    headline: "h", summary: "s",
    keyPoints: [{ text: "k", sources: ["a2"] }],
    timeline: [
      { date: "2026-12-10", text: "b", sources: ["a1"] },
      { date: "2026-12-05", text: "a", sources: ["a2"] },
      { date: "2026-11-01", text: "fora", sources: ["a1"] },
      { date: "2026-12-06", text: "sem fonte", sources: ["a5"] },
    ],
  };
  assert.deepEqual(cleanTopic(s, articles, "2026-12-03", "2026-12-17").timeline.map((t) => t.text), ["a", "b"]);
  assert.throws(() => cleanTopic({ ...s, keyPoints: [{ text: "k", sources: ["a9"] }] }, articles, "2026-12-03", "2026-12-17"));
});

test("cleanLead validates sources against the chosen topic only", () => {
  const topics = [{ id: "mundo", articles }, { id: "saude-sociedade", articles: [{ id: "a5" }] }];
  assert.deepEqual(cleanLead({ topicId: "mundo", title: "t", text: "x", sources: ["a2", "a5"] }, topics),
    { topicId: "mundo", title: "t", text: "x", sources: ["a2"] });
  assert.throws(() => cleanLead({ topicId: "mundo", title: "t", text: "x", sources: ["a5"] }, topics));
  assert.throws(() => cleanLead({ topicId: "nada", title: "t", text: "x", sources: ["a1"] }, topics));
});
