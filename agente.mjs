import { writeFileSync } from "node:fs";

const TOPIC = process.env.TOPIC || "inteligência artificial";
const url = `https://news.google.com/rss/search?q=${encodeURIComponent(TOPIC)}&hl=pt-BR&gl=BR&ceid=BR:pt-419`;

const res = await fetch(url);
if (!res.ok) throw new Error(`Falha ao buscar: ${res.status}`);
const xml = await res.text();

const items = [...xml.matchAll(/<item>[\s\S]*?<title>(.*?)<\/title>[\s\S]*?<link>(.*?)<\/link>/g)]
  .slice(0, 10)
  .map(([, title, link]) => `- [${title}](${link})`);

if (!items.length) throw new Error("Nenhuma notícia encontrada");

writeFileSync("ultimas.md", `# ${TOPIC} - ${new Date().toLocaleDateString("pt-BR")}\n\n${items.join("\n")}\n`);
