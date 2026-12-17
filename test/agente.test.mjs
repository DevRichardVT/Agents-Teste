import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRss, pickArticles, digest } from "../agente.mjs";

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

const art = (n, source, day, title) => ({ id: `a${n}`, title, source, url: "https://x.test", publishedAt: `2026-12-${day}T15:00:00.000Z` });
const t1 = [
  art(1, "Folha", 15, "Governo anuncia pacote fiscal novo"), art(2, "G1", 14, "Pacote fiscal anunciado pelo governo"),
  art(3, "UOL", 10, "Governo apresenta pacote fiscal"), art(4, "G1", 12, "Chuvas fortes atingem cidades do Sul"),
  art(5, "Folha", 13, "Chuvas fortes alagam cidades"), art(6, "Folha", 11, "Dólar fecha em queda"),
  art(7, "UOL", "09", "Selic mantida pelo Copom"), art(8, "G1", "08", "Vacina nova aprovada pela Anvisa"),
  art(9, "Folha", "07", "Bolsa sobe com exterior"), art(10, "G1", "06", "Petróleo fecha estável"),
];

test("digest ranks repeated stories, sources them, and keeps key-point articles out of the timeline", () => {
  const { topics: [t], lead } = digest([{ id: "t1", name: "T1", articles: t1 }]);
  assert.deepEqual(t.keyPoints.map((k) => k.sources), [["a1", "a2", "a3"], ["a5", "a4"], ["a6"], ["a7"]]);
  assert.equal(t.headline, "Governo anuncia pacote fiscal novo");
  assert.equal(t.summary, "10 notícias de 3 veículos entre 6 e 15 de dezembro.");
  assert.deepEqual(t.timeline.map((x) => [x.date, ...x.sources]), [["2026-12-06", "a10"], ["2026-12-07", "a9"], ["2026-12-08", "a8"]]);
  assert.deepEqual(lead, { topicId: "t1", title: t.headline, text: "Notícia repetida por 3 veículos nos últimos 14 dias.", sources: ["a1", "a2", "a3"] });
});

test("digest reuses key-point articles to reach 3 timeline days, and picks the lead across topics (singular outlet)", () => {
  const { topics, lead } = digest([{ id: "t2", name: "T2", articles: [t1[5]] }, { id: "t3", name: "T3", articles: t1.slice(0, 3) }]);
  assert.equal(topics[0].summary, "1 notícia de 1 veículo em 11 de dezembro.");
  assert.deepEqual(topics[1].timeline.map((x) => x.sources[0]), ["a3", "a2", "a1"]);
  assert.equal(lead.topicId, "t3");
  assert.equal(digest([{ id: "t2", name: "T2", articles: [t1[5]] }]).lead.text, "Notícia repetida por 1 veículo nos últimos 14 dias.");
});
