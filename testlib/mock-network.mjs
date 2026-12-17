// Preloaded with `node --import` into a child running agente.mjs: serves fixture RSS and a fake Claude.
// Any host other than the two mocked ones throws, so the real API can never be reached.
// MOCK_MODE: ok | news-404 (the "mundo" topic fails) | bad-sources (Claude cites ids that don't exist)
const mode = process.env.MOCK_MODE ?? "ok";
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const day = (n) => new Date(Date.now() - n * 864e5).toUTCString();

globalThis.fetch = async (input, init) => {
  const url = new URL(typeof input === "string" ? input : input.url ?? input.href);
  if (url.hostname === "news.google.com") {
    const q = url.searchParams.get("q");
    if (mode === "news-404" && q.startsWith("guerra")) return new Response("nope", { status: 404 });
    const items = [1, 2, 3, 4].map((n) =>
      `<item><title>${q.split(" when:")[0]} notícia ${n} &amp; mais - Veículo ${n % 2}</title><link>https://exemplo.test/${encodeURIComponent(q)}/${n}</link><pubDate>${day(n)}</pubDate><source url="https://v.test">Veículo ${n % 2}</source></item>`);
    return new Response(`<rss><channel>${items.join("")}</channel></rss>`, { status: 200 });
  }
  if (url.hostname === "api.anthropic.com") {
    const req = JSON.parse(init.body);
    const user = req.messages[0].content;
    const bad = mode === "bad-sources", cite = bad ? "zz9" : "a1";
    let out;
    if (user.startsWith("Tema:")) {
      const arts = JSON.parse(user.slice(user.indexOf("Artigos:\n") + 9));
      out = {
        headline: "Manchete", summary: "Primeiro parágrafo.\n\nSegundo parágrafo.",
        keyPoints: [{ text: "ponto 1", sources: [cite, bad ? cite : arts[1].id] }, { text: "ponto 2", sources: [bad ? cite : arts[0].id] }, { text: "ponto 3", sources: [bad ? cite : arts[2].id] }],
        timeline: arts.slice(0, 3).map((a) => ({ date: a.publishedAt.slice(0, 10), text: `marco ${a.id}`, sources: [bad ? cite : a.id] })),
      };
    } else {
      out = { topicId: JSON.parse(user)[0].id, title: "Destaque", text: "Duas frases. Aqui.", sources: ["a1"] };
    }
    return json({ id: "msg_x", type: "message", role: "assistant", model: req.model, stop_reason: "end_turn", stop_sequence: null,
      content: [{ type: "text", text: JSON.stringify(out) }], usage: { input_tokens: 1, output_tokens: 1 } });
  }
  throw new Error(`mock-network: blocked fetch to ${url.href}`);
};
