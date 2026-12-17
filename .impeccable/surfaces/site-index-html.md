---
version: 1
slug: "site-index-html"
primary_target: "site/index.html"
related_targets: []
---

# Surface brief: Resumo (site/index.html)

Scope: the daily briefing page, static, published on GitHub Pages; reads site/briefing.json (briefing.sample.json only when ?exemplo is in the URL).
Mode: Read. Audience: Brazilian team, pt-BR, 3-5 minute morning skim on phone and desktop.
Job: know the destaque do dia first, then where each of the 4 topics stands, reach any source in one tap.
Constraints: every point shows its sources; labelled AI-generated; no portal look; no walls of text; WCAG AA; clear error state if JSON missing.
Open decisions: archive of past days; notification channel.

## Direction contract

THESIS: The briefing is a Brasília wall by Athos Bulcão: each topic owns a tile panel generated from one module, and the news reads on the white wall beside it. It refuses the news-portal grid of boxed headlines and the beige newsletter.

OWN-WORLD: One 15x15 square tile module (geometric, flat) rotated in four positions; rotation sequences per topic make each panel's motif. Athos blue #1f4e9c with white tiles, one accent per topic (Economia e política #e9b44c, Saúde e sociedade #2f8f6b, Cultura, TV e esportes #c8452c, Mundo blue), thin white grout, ink #111111 on wall white. Jost for titling and labels, Source Serif 4 for reading. Raises: open joints, wide gaps between topics (quarry); one module generates every pattern (miura); only the lead is inverted, flat blue with white type (depot); one strong mark per topic on the sentence that matters (zine); all colour spent in panels, the rest is wall (bureau); sources as a dense small band against calm text (obi).

STORY: The reader sees today's destaque in its inverted blue window, scans four small panels each with one sentence, jumps to a topic, reads a short summary, key points with source citations and a dated timeline, leaves in under five minutes.

FIRST VIEWPORT: Desktop: masthead strip (Resumo, date window, AI note); left ~60% the lead tile panel with a flat blue window carrying the white lead title, lead text and source band below on white; right ~40% four small square panels stacked, each beside topic name and headline, linking to sections. Phone: masthead, lead panel full width, four panels as a horizontal snap row, then sections.

FORM: Azulejos de Athos, grounded candidate 7 of 7 (assigned, re-roll round 1). seed:4faa62e163f29c2a

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
