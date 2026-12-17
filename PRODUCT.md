# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Existing: Node 22 script (`agente.mjs`, no dependencies, no API key) run by GitHub Actions (`.github/workflows/agente.yml`, daily cron 11:00 UTC = 08:00 Brasília, plus manual dispatch). The workflow commits its output back to the repo.

Decided for the next version:
- Output becomes a static HTML page published on **GitHub Pages** by the same workflow.
- Summaries are a **rule-based digest** built from the Google News RSS items (most-repeated stories first; no LLM, no API key). AI summaries were dropped: no API key.
- News source today is Google News RSS (pt-BR, region BR). Keeping or adding sources is open.

## Users

A team that reads the briefing **daily**, in Portuguese (pt-BR). They open one page to catch up on what happened in the last two weeks across a set of topics they follow, without clicking through dozens of links. Who exactly is on the team and how they receive the link (Slack, e-mail, bookmark) is not yet decided.

## Product Purpose

An automated news agent that, every day, gathers the news of the **last 14 days** for **several configured topics**, ranks them by how many outlets repeat each story with fixed rules, and publishes a visual, readable briefing page. Success: a team member understands the state of each topic in a few minutes and can still reach the original article behind any claim.

Today it only lists 10 raw headline links for one topic in `ultimas.md`; this version replaces that with a rule-based, per-topic digest.

## Positioning

Not a feed reader: it is a rolling two-week digest. Each run re-reads a 14-day window, so the page always answers "where does this subject stand now" rather than "what was posted today", and every summarised point stays linked to its source.

## Operating Context

- Runs unattended in GitHub Actions; nobody watches a run. Failures must be visible (failed workflow) and must never publish an empty or broken page over a good one.
- Read on desktop and phone, typically once a day at the start of the workday.
- Topics are edited by the team in the repository (today via the `TOPIC` env var in the workflow).

## Capabilities and Constraints

- Four topics, each with its own section in the briefing, in this order (confirmed by the team):
  1. Economia e política
  2. Saúde e sociedade
  3. Cultura, TV e esportes
  4. Mundo
  Search scope defaults to Brazilian Portuguese news (pt-BR, region BR); search terms derive from the topic names.
- Time window: last 14 days, re-generated daily.
- Each summary point must cite and link the original article (Google News links today). No claims without a source.
- The digest only reuses headlines, outlets and dates from the linked sources; the page should make clear it is assembled automatically and that the original article should be checked.
- Google News rate limits matter: one run per day, sequential requests with retries, bounded number of articles per topic.
- Open decisions: whether to keep `ultimas.md` alongside the page; how many articles per topic; whether older days are archived or only the latest page is kept; how the team is notified.

## Brand Commitments

Name in the repo: "agente" (repo `Agents-Teste`). No logo, palette or identity yet. Language: Brazilian Portuguese.

## Evidence on Hand

- `agente.mjs`: current fetcher (Google News RSS, first 10 items, regex parse).
- `ultimas.md`: a real sample output (topic "Tempestades no mundo inteiro", 17/12/2026).
- No real summaries, screenshots, team feedback or usage data yet; do not invent any.

## Product Principles

1. Every summarised fact links back to its source.
2. Two-week context over today's noise: show how a topic evolved, not just the latest headline.
3. Skimmable first: a reader gets each topic's gist before reading details.
4. Fail safe: a bad run leaves yesterday's page up, never a blank one.
5. Honest about automation: the digest is labelled as automatically assembled and never adds facts that are not in the sources.

## Accessibility & Inclusion

Must read well on phones. Standard WCAG AA contrast and semantic HTML as baseline; no specific team needs reported.
