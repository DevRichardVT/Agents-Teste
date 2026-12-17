// Preloaded with `node --import` into a child running agente.mjs: serves fixture RSS.
// Any host other than news.google.com throws.
// MOCK_MODE: ok | news-404 (the "mundo" topic fails)
const mode = process.env.MOCK_MODE ?? "ok";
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
  throw new Error(`mock-network: blocked fetch to ${url.href}`);
};
