"use strict";

// One tile module, four rotations; each topic is a 4x2 rotation sequence plus one accent.
const STYLES = {
  "economia-politica": { tile: "#e9b44c", mark: "#e9b44c", seq: [[0, 0, 1, 1], [3, 3, 2, 2]] },
  "saude-sociedade": { tile: "#2f8f6b", mark: "#2f8f6b", seq: [[0, 1, 0, 1], [3, 2, 3, 2]] },
  "cultura-tv-esportes": { tile: "#c8452c", mark: "#c8452c", seq: [[0, 2, 0, 2], [1, 3, 1, 3]] },
  "mundo": { tile: "#fff", mark: "#1f4e9c", seq: [[0, 1, 2, 3], [1, 2, 3, 0]] },
};
const ORDER = Object.values(STYLES);
const styleFor = (topic, i) => STYLES[topic && topic.id] || ORDER[i % ORDER.length];

const NS = "http://www.w3.org/2000/svg";
const MON = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

const $ = (sel) => document.querySelector(sel);
const str = (v) => (v == null ? "" : String(v));

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = str(text);
  return n;
}

/* ---------- tile panels ---------- */

const panels = new Map();
const observer = new ResizeObserver((entries) => entries.forEach((e) => layout(e.target)));

function register(panel, style, animate = false) {
  panels.set(panel, { style, animate, key: null });
  observer.observe(panel);
  layout(panel);
}

function layout(panel) {
  const cfg = panels.get(panel);
  if (!cfg || !panel.isConnected) return;
  const t = parseFloat(getComputedStyle(panel).getPropertyValue("--t")) || 30;
  const win = panel.querySelector(".lead-window");
  if (win && win.offsetParent) {
    // the blue window always ends on a tile joint
    win.style.height = "";
    win.style.height = Math.ceil(win.offsetHeight / t - 0.02) * t + "px";
  }
  const cols = Math.ceil(panel.clientWidth / t - 0.02);
  const rows = Math.ceil(panel.clientHeight / t - 0.02);
  const key = `${cols}x${rows}x${t}`;
  if (cfg.key === key || !cols || !rows) return;
  cfg.key = key;
  drawTiles(panel.querySelector("svg.tiles"), cols, rows, t, cfg);
}

function drawTiles(svg, cols, rows, t, cfg) {
  const { seq, tile } = cfg.style;
  const step = 200 / Math.max(1, cols + rows - 2); // stagger spread across the panel diagonal
  svg.replaceChildren();
  svg.setAttribute("viewBox", `0 0 ${cols * 15} ${rows * 15}`);
  svg.setAttribute("width", cols * t);
  svg.setAttribute("height", rows * t);
  svg.style.setProperty("--a", tile);
  const frag = document.createDocumentFragment();
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const g = document.createElementNS(NS, "g");
      g.setAttribute("transform", `translate(${x * 15} ${y * 15})`);
      const u = document.createElementNS(NS, "use");
      u.setAttribute("href", "#modulo");
      u.setAttribute("class", "tile");
      u.style.setProperty("--r", seq[y % 2][x % 4]);
      if (cfg.animate) u.style.setProperty("--d", Math.round((x + y) * step));
      g.append(u);
      frag.append(g);
    }
  }
  svg.append(frag);
  if (cfg.animate) {
    cfg.animate = false;
    svg.classList.add("turn");
    setTimeout(() => svg.classList.remove("turn"), 800);
  }
}

/* ---------- dates ---------- */

function ymd(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(str(s));
  return m ? { y: +m[1], m: +m[2] - 1, d: +m[3] } : null;
}

// ISO timestamp -> calendar day in Brasília
function spDay(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return null;
  const p = {};
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" })
    .formatToParts(d).forEach((x) => (p[x.type] = x.value));
  return ymd(`${p.year}-${p.month}-${p.day}`);
}

const dayName = (d) => (d === 1 ? "1º" : String(d));
const shortDate = (v) => (v ? `${v.d} ${MON[v.m]}` : "");

function rangeText(a, b) {
  if (!a || !b) return "";
  if (a.y !== b.y) return `${dayName(a.d)} de ${MONTHS[a.m]} de ${a.y} a ${dayName(b.d)} de ${MONTHS[b.m]} de ${b.y}`;
  if (a.m !== b.m) return `${dayName(a.d)} de ${MONTHS[a.m]} a ${dayName(b.d)} de ${MONTHS[b.m]} de ${b.y}`;
  return `${dayName(a.d)} a ${dayName(b.d)} de ${MONTHS[b.m]} de ${b.y}`;
}

function generatedText(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return "";
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit",
  }).format(d);
}

/* ---------- sources ---------- */

function safeUrl(u) {
  try {
    const x = new URL(str(u));
    return x.protocol === "http:" || x.protocol === "https:" ? x.href : null;
  } catch {
    return null;
  }
}

function articleLink(a, text, cls) {
  const href = safeUrl(a.url);
  if (!href) return el("span", cls, text);
  const link = el("a", cls, text);
  link.href = href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return link;
}

// "Agência Brasil · g1", each outlet linking to its article
function sourceBand(ids, byId) {
  const arts = [...new Set(Array.isArray(ids) ? ids : [])].map((id) => byId.get(id)).filter(Boolean);
  if (!arts.length) return null;
  const band = el("p", "src");
  arts.forEach((a, i) => {
    if (i) {
      const sep = el("span", "sep", "·");
      sep.setAttribute("aria-hidden", "true");
      band.append(sep);
    }
    const link = articleLink(a, a.source || "fonte");
    if (a.title) {
      link.title = str(a.title);
      link.setAttribute("aria-label", `${str(a.source)}: ${str(a.title)}`);
    }
    band.append(link);
  });
  return band;
}

/* ---------- render ---------- */

function render(data, sample) {
  if (!data || !Array.isArray(data.topics) || !data.topics.length) throw new Error("briefing sem temas");
  const topics = data.topics.filter(Boolean).map((t, i) => ({
    ...t,
    id: str(t.id) || `tema-${i + 1}`,
    style: styleFor(t, i),
    articles: Array.isArray(t.articles) ? t.articles.filter(Boolean) : [],
    keyPoints: Array.isArray(t.keyPoints) ? t.keyPoints.filter(Boolean) : [],
    timeline: Array.isArray(t.timeline) ? t.timeline.filter(Boolean) : [],
  }));
  topics.forEach((t) => (t.byId = new Map(t.articles.map((a) => [a.id, a]))));
  const total = new Set(topics.flatMap((t) => t.articles.map((a) => a.url || a.title))).size; // same article in two topics counts once

  // masthead
  $("#janela").textContent = rangeText(ymd(data.windowStart), ymd(data.windowEnd));
  const when = generatedText(data.generatedAt);
  $("#nota").textContent = `gerado por IA a partir de ${total} ${total === 1 ? "fonte" : "fontes"}` + (when ? ` · atualizado em ${when}` : "");
  $("#exemplo").hidden = !sample;

  // lead
  const lead = data.lead && data.lead.title ? data.lead : { topicId: topics[0].id, title: topics[0].headline, text: "", sources: [] };
  const leadTopic = topics.find((t) => t.id === lead.topicId) || topics[0];
  $("#lead-title").textContent = str(lead.title);
  const body = $(".lead-body");
  body.replaceChildren();
  if (lead.text) {
    const p = el("p", "lead-text");
    p.append(el("strong", "lead-runin", "O destaque do dia."), " ", str(lead.text));
    body.append(p);
  }
  const leadBand = sourceBand(lead.sources, leadTopic.byId);
  if (leadBand) body.append(leadBand);
  register($(".lead-panel"), leadTopic.style, true);

  // topic panels
  const list = $(".topics-nav ul");
  list.replaceChildren();
  topics.forEach((t) => {
    const a = el("a", "nav-item");
    a.href = `#${t.id}`;
    a.style.setProperty("--mark", t.style.mark);
    const panel = el("span", "panel nav-panel");
    panel.append(tilesSvg());
    const text = el("span", "nav-text");
    text.append(el("span", "nav-name", t.name), el("span", "nav-head", t.headline));
    a.append(panel, text);
    const li = el("li");
    li.append(a);
    list.append(li);
    register(panel, t.style);
  });

  // sections
  const wrap = $("#temas");
  wrap.replaceChildren(...topics.map(section));
  wrap.querySelectorAll(".topic-panel").forEach((p, i) => register(p, topics[i].style));

  // footer
  if (data.model) $("#aviso").textContent = `Os resumos desta página são gerados por IA (modelo ${str(data.model)}) a partir das manchetes das fontes listadas em cada tema e podem conter erros. Antes de repassar uma informação, confira a notícia original.`;
  const outlets = [...new Set(topics.flatMap((t) => t.articles.map((a) => str(a.source)).filter(Boolean)))];
  $("#veiculos").textContent = outlets.length ? `Veículos consultados: ${outlets.join(" · ")}.` : "";

  $("main").removeAttribute("aria-busy");
  // sections did not exist when the browser tried the #fragment
  const target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (target) target.scrollIntoView();
}

function tilesSvg() {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "tiles");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  return svg;
}

function section(t) {
  const s = el("section", "topic");
  s.id = t.id;
  s.setAttribute("aria-labelledby", `${t.id}-nome`);
  s.style.setProperty("--mark", t.style.mark);

  const panel = el("div", "panel topic-panel");
  panel.append(tilesSvg());

  const opener = el("div", "opener");
  const h2 = el("h2", null, t.name);
  h2.id = `${t.id}-nome`;
  opener.append(h2);
  if (t.headline) opener.append(el("p", "headline", t.headline));

  const body = el("div", "body");
  const summary = el("div", "summary");
  str(t.summary).split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
    .forEach((p) => summary.append(el("p", null, p)));
  body.append(summary);

  if (t.keyPoints.length) {
    body.append(el("h3", null, "Pontos principais"));
    const ul = el("ul", "points");
    t.keyPoints.forEach((k, i) => {
      const li = el("li");
      const p = el("p");
      p.append(el("span", i === 0 ? "mark" : null, k.text));
      li.append(p);
      const band = sourceBand(k.sources, t.byId);
      if (band) li.append(band);
      ul.append(li);
    });
    body.append(ul);
  }

  if (t.timeline.length) {
    body.append(el("h3", null, "Linha do tempo"));
    const ol = el("ol", "timeline");
    t.timeline.forEach((item) => {
      const li = el("li");
      const d = ymd(item.date);
      const time = el("time", null, shortDate(d));
      if (d) time.dateTime = str(item.date).slice(0, 10);
      const text = el("div");
      text.append(el("p", null, item.text));
      const band = sourceBand(item.sources, t.byId);
      if (band) text.append(band);
      li.append(time, text);
      ol.append(li);
    });
    body.append(ol);
  }

  if (t.articles.length) {
    const det = el("details", "fontes");
    det.append(el("summary", null, `Fontes (${t.articles.length})`));
    const ol = el("ol");
    t.articles.forEach((a) => {
      const li = el("li");
      li.append(articleLink(a, a.title || a.source || "notícia"));
      const day = shortDate(spDay(a.publishedAt));
      li.append(el("span", "meta", [str(a.source), day].filter(Boolean).join(" · ")));
      ol.append(li);
    });
    det.append(ol);
    body.append(det);
  }

  s.append(panel, opener, body);
  return s;
}

function showError(err) {
  console.error(err);
  const main = $("main");
  main.classList.add("is-error");
  main.removeAttribute("aria-busy");
  $("#janela").replaceChildren();
  $("#nota").replaceChildren();
  $(".topics-nav ul").replaceChildren();
  $("#temas").replaceChildren();
  $(".lead-window").remove();

  const box = el("div", "error");
  const h2 = el("h2", null, "O resumo de hoje ainda não está disponível");
  h2.id = "lead-title";
  const p = el("p", null, "Ele é gerado todos os dias por volta das 8h, horário de Brasília. Tente recarregar a página mais tarde ou ");
  const a = el("a", null, "veja um resumo de exemplo");
  a.href = "?exemplo";
  p.append(a, ".");
  box.append(h2, p);
  $(".lead-body").replaceChildren(box);
  register($(".lead-panel"), STYLES.mundo);
}

/* ---------- boot ---------- */

register($(".lead-panel"), STYLES.mundo);
document.querySelectorAll(".nav-panel").forEach((p, i) => register(p, ORDER[i % ORDER.length]));

const sample = new URLSearchParams(location.search).has("exemplo");
fetch(sample ? "briefing.sample.json" : "briefing.json", { cache: "no-cache" })
  .then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  })
  .then((data) => render(data, sample))
  .catch(showError);
