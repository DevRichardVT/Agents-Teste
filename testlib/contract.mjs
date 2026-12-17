// Everything site/app.js reads from briefing.json. Returns a list of problems (empty = ok).
const isDate = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}/.test(s) && !isNaN(new Date(s));
const nonEmpty = (v) => typeof v === "string" && v.trim() !== "";
const httpUrl = (u) => { try { return /^https?:$/.test(new URL(u).protocol); } catch { return false; } };

export function checkBriefing(b) {
  const errs = [], bad = (m) => errs.push(m);
  if (!isDate(b.windowStart) || !isDate(b.windowEnd)) bad("windowStart/windowEnd");
  if (isNaN(new Date(b.generatedAt))) bad("generatedAt");
  if (!nonEmpty(b.model)) bad("model");
  if (!Array.isArray(b.topics) || !b.topics.length) return [...errs, "topics"];
  const cites = (where, ids, art) => {
    if (!Array.isArray(ids) || !ids.length) bad(`${where}: sources vazio`);
    else for (const id of ids) if (!art.has(id)) bad(`${where}: fonte ${id} não existe no tema`);
  };
  const seen = new Set();
  for (const t of b.topics) {
    const w = `tema ${t.id}`;
    if (!nonEmpty(t.id) || seen.has(t.id)) bad(`${w}: id`);
    seen.add(t.id);
    for (const k of ["name", "headline", "summary"]) if (!nonEmpty(t[k])) bad(`${w}: ${k}`);
    if (![t.keyPoints, t.timeline, t.articles].every(Array.isArray)) { bad(`${w}: arrays`); continue; }
    const art = new Map(t.articles.map((a) => [a.id, a]));
    if (art.size !== t.articles.length) bad(`${w}: ids de artigo repetidos`);
    for (const a of t.articles) {
      if (!nonEmpty(a.id) || !nonEmpty(a.title) || !nonEmpty(a.source)) bad(`${w}: artigo ${a.id} sem id/title/source`);
      if (!httpUrl(a.url)) bad(`${w}: artigo ${a.id} url`);
      if (isNaN(new Date(a.publishedAt))) bad(`${w}: artigo ${a.id} publishedAt`);
    }
    t.keyPoints.forEach((k, i) => { if (!nonEmpty(k.text)) bad(`${w}: keyPoints[${i}].text`); cites(`${w}: keyPoints[${i}]`, k.sources, art); });
    t.timeline.forEach((x, i) => {
      if (!nonEmpty(x.text)) bad(`${w}: timeline[${i}].text`);
      if (!isDate(x.date)) bad(`${w}: timeline[${i}].date`);
      cites(`${w}: timeline[${i}]`, x.sources, art);
    });
  }
  const l = b.lead, lt = l && b.topics.find((t) => t.id === l.topicId);
  if (!lt) bad("lead.topicId desconhecido");
  else {
    if (!nonEmpty(l.title) || !nonEmpty(l.text)) bad("lead title/text");
    cites("lead", l.sources, new Set(lt.articles.map((a) => a.id)));
  }
  return errs;
}
