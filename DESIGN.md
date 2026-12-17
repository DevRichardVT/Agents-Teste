---
name: Resumo
description: Resumo diário, montado automaticamente, das notícias dos últimos 14 dias, lido numa parede de azulejos de Athos Bulcão.
colors:
  athos-blue: "#1f4e9c"
  ink: "#111111"
  wall: "#ffffff"
  quiet-slate: "#44506a"
  hush: "#e6ebf3"
  joint-blue: "#6f86b0"
  ochre: "#e9b44c"
  jade: "#2f8f6b"
  brick: "#c8452c"
typography:
  display:
    fontFamily: "Jost, Futura, sans-serif"
    fontSize: "38px"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Jost, Futura, sans-serif"
    fontSize: "clamp(30px, 3vw, 42px)"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "-0.01em"
  lead-title:
    fontFamily: "Jost, Futura, sans-serif"
    fontSize: "clamp(24px, 2.3vw, 33px)"
    fontWeight: 600
    lineHeight: 1.14
    letterSpacing: "-0.005em"
  title:
    fontFamily: "Jost, Futura, sans-serif"
    fontSize: "clamp(20px, 1.8vw, 25px)"
    fontWeight: 500
    lineHeight: 1.3
  subhead:
    fontFamily: "Jost, Futura, sans-serif"
    fontSize: "19px"
    fontWeight: 600
    lineHeight: 1.3
  topic-name:
    fontFamily: "Jost, Futura, sans-serif"
    fontSize: "17px"
    fontWeight: 700
    lineHeight: 1.2
  body:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Jost, Futura, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.45
    letterSpacing: "0.02em"
spacing:
  edge: "clamp(16px, 3.4vw, 48px)"
  tile-lead: "36px"
  tile-section: "30px"
  tile-phone: "24px"
  column-gap: "clamp(40px, 5vw, 72px)"
  topic-gap: "clamp(120px, 13vw, 200px)"
components:
  lead-window:
    backgroundColor: "{colors.athos-blue}"
    textColor: "{colors.wall}"
    typography: "{typography.lead-title}"
    padding: "27px 29px"
  topic-nav-item:
    textColor: "{colors.ink}"
    typography: "{typography.topic-name}"
    size: "120px"
  topic-panel:
    backgroundColor: "{colors.athos-blue}"
    size: "240px"
  source-band:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
  skip-link:
    backgroundColor: "{colors.athos-blue}"
    textColor: "{colors.wall}"
    padding: "8px 14px"
---

# Design System: Resumo

## Overview

**Creative North Star: "A Parede de Athos"**

The briefing is a Brasília wall by Athos Bulcão. Each topic owns a panel of glazed tiles generated from one 15x15 module turned through four positions, and the news is read on the white wall beside it. Every bit of colour is spent in the panels; everything else is wall, ink and generous open joints. The page refuses the news-portal grid of boxed headlines and the beige newsletter.

Reading happens in Source Serif 4 at a calm 18px; everything that names, labels or orients is set in Jost, the geometric sans that sits beside Brasília's modernism. Only one element is inverted: the day's lead, a flat blue window cut into its tile panel, carrying a white title. Sources sit under every claim as a dense small band, quieter than the prose they support.

**Key Characteristics:**
- One tile module, four rotations, a 4x2 rotation sequence per topic.
- Colour lives only in panels; the accent escapes onto the wall solely as the topic's mark.
- Square everywhere: no radii, no shadows, no bordered cards.
- Wide open joints between topics instead of dividers.
- Sources as a small, dense, underlined band under each point.

## Colors

Athos blue and white glaze carry the wall; three earth-and-tropic accents each belong to one topic, and ink on white does all reading.

### Primary
- **Athos Blue** (#1f4e9c): the ground of every tile, the lead window, the skip link, focus outlines, selection, scrollbar, `accent-color`, and the Mundo topic's mark.

### Secondary (topic accents)
- **Ochre** (#e9b44c): Economia e política. Tile glaze and mark. Also the favicon's arc.
- **Jade** (#2f8f6b): Saúde e sociedade. Tile glaze and mark.
- **Brick** (#c8452c): Cultura, TV e esportes. Tile glaze and mark.
- Mundo uses white glaze on blue tiles and Athos Blue as its mark.

### Neutral
- **Ink** (#111111): all body text, headings, and the 1px rules under the masthead and above the footer.
- **Wall** (#ffffff): page ground, tile grout and glaze, type inside the lead window.
- **Quiet Slate** (#44506a): secondary text: masthead AI note, source separators, source meta lines, the footer's outlet list.
- **Hush** (#e6ebf3): loading placeholders and scrollbar track.
- **Joint Blue** (#6f86b0): resting underline colour of every link; turns Athos Blue and thickens to 2px on hover.

### Named Rules
**The Spent-in-Panels Rule.** Colour belongs to tile panels. A topic's accent may leave its panel only as that topic's mark: the 9px square bullet of key points, the 0.3em underline on the first key point, and the 3px hover underline on its nav name. Nothing else on the wall takes colour.

**The Single Inversion Rule.** The lead window is the only surface with white type on blue. Topic openers, nav items and sections stay ink on wall.

## Typography

**Display and label font:** Jost (variable 100–900, self-hosted woff2), fallback Futura, sans-serif. Geometric, modernist, used for every name, title, label, date and source.
**Reading font:** Source Serif 4 (variable 200–900, optical sizing on), fallback Georgia, serif. Used only for running text: lead text, summaries, key points, timeline entries, source titles.

### Hierarchy
- **Display** (700, 38px / 1.05, -0.01em; 32px on phone): the "Resumo" masthead title only.
- **Headline** (700, clamp(30px, 3vw, 42px) / 1.08, -0.01em; 28px on phone): topic name opening each section.
- **Lead title** (600, clamp(24px, 2.3vw, 33px) / 1.14, balanced; 23px on phone): white title inside the lead window.
- **Title** (500, clamp(20px, 1.8vw, 25px) / 1.3, balanced): the topic's one-sentence headline under its name.
- **Subhead** (600, 19px / 1.3): "Pontos principais", "Linha do tempo" within a section.
- **Topic name** (700, 17px / 1.2): name beside each small nav panel.
- **Body** (Source Serif 4 400, 18px / 1.6; 17px on phone; measure 68ch in sections, 37em under the lead).
- **Label** (500, 13px / 1.45, +0.02em): source bands, source meta, footer. Dates in the timeline and masthead use tabular numerals.

## Layout

Content sits in a 1440px max container with a fluid side margin (`edge`). The top band is a two-column grid (1.65fr lead, 1fr topic nav) separated by `column-gap`. Each topic section is a grid of a square tile panel (8 tiles of 30px) beside the opener and body, with the panel spanning both rows.

**Tile units drive geometry.** Panels are sized in whole tiles of `--t`: 36px for the lead (32px tablet, 24px phone), 30px for nav and section panels (24px nav at 1024–1199px and below 1024px; 28px section panels on tablet; 24px on phone). The lead panel's width rounds down to a whole tile, and the script snaps the blue window's height up to the next tile joint.

**Rhythm.** Topics are separated by open joints, never rules: `topic-gap` between sections, clamp(112px, 12vw, 184px) before the first. Inside a section: 40px from opener to body, 56px above each subhead, 22px between key points, 20px between timeline rows.

**Breakpoints.** Below 1024px the top band stacks and the four nav items become a 2x2 grid. Below 640px the nav becomes a horizontal scroll-snap row (cards min(76%, 280px)), section panels become a full-width strip three tiles tall above the opener, and the masthead wraps to full-width lines.

## Elevation & Depth

Flat. There are no shadows anywhere; depth comes only from the inverted lead window sitting inside its tile field and from the tile pattern itself.

**Shadow Vocabulary:** none.

## Shapes

Every container is square-cornered (no `border-radius` in the system). Curves exist only inside the tile module: a quarter-circle arc of glaze in one corner plus a bar along the bottom edge, outlined by a 0.8-unit white grout line. The only drawn lines on the wall are the 1px ink rules under the masthead and above the footer. Key-point bullets are 9px accent squares.

**The One Module Rule.** Every pattern on the site is the `#modulo` tile rotated by quarter turns (0–3), laid by a 4-column, 2-row sequence per topic. New patterns are new sequences, never new tiles.

## Components

### Lead window (signature)
The day's destaque. A flat Athos Blue block, 68% of its panel's width (78% tablet, panel minus one tile on phone), rounded down to whole tiles, padding 0.75t by 0.8t, inset one tile from the left and three tiles from top and bottom of a tile panel in the lead topic's sequence. White lead title. Below the panel on white: the lead text, opened by a bold Jost run-in "O destaque do dia.", then its source band. On first render the lead panel's tiles turn into place (300ms each, staggered along the diagonal across 200ms).

### Topic nav item
A link pairing a 4x4 tile panel (120px at 30px tiles) with the topic name (Jost 700 17px) and its headline (serif 17px / 1.42). Hover or focus turns every tile a quarter turn (600ms) and underlines the name 3px in the topic's mark colour. Focus outline sits 6px out.

### Topic section
Tile panel (8x8 tiles) left, opener (headline + title, max 44rem) and body (summary, key points, timeline, sources) right. Key points: 26px indent with a 9px accent square at 0.55em; the first point carries the topic mark as a 0.3em underline with skip-ink off. Timeline: 4.6rem date column in Jost 500 15px tabular numerals, serif entry text 17px.

### Source band
Jost 500 13px, +0.02em, ink, outlets separated by a Quiet Slate middle dot. Each outlet links to its article in a new tab, with the article title as tooltip and accessible name. Underline Joint Blue at 0.25em offset, Athos Blue on hover.

### Sources disclosure ("Fontes")
A native `details` whose summary is Jost 600 17px underlined in Joint Blue with an Athos Blue marker; lists each article in serif 16px with a 13px Quiet Slate meta line.

### Links and focus
Inherit text colour; 1px Joint Blue underline at 0.2em offset, becoming 2px Athos Blue on hover. Focus is a 3px Athos Blue outline at 3px offset everywhere.

### Masthead and footer
Masthead: baseline-aligned flex row (Resumo title, date window, AI note in Quiet Slate, optional sample notice in Athos Blue) closed by a 1px ink rule. Footer: 1px ink rule, label-size text at max 72ch, AI disclaimer then outlet list in Quiet Slate.

### Loading and error states
Placeholders are Hush bars (translucent white inside the lead window) at line height. On error the lead window and nav hide; the lead panel shrinks to six tiles and an error title (Jost 600) with a plain paragraph takes the body.

## Do's and Don'ts

### Do:
- **Do** build every pattern from the one 15x15 module rotated in quarter turns, with a 4x2 sequence per topic.
- **Do** size panels in whole tiles (36px lead, 30px sections and nav, 24px phone) and let the lead window end on a tile joint.
- **Do** keep accents inside panels; on the wall a topic accent appears only as its mark (square bullet, first-point underline, hover underline).
- **Do** set reading text in Source Serif 4 at 18px / 1.6 and every name, label, date and source in Jost.
- **Do** put a source band (Jost 500 13px) under every summarised point.
- **Do** separate topics with open space (clamp(120px, 13vw, 200px)), not dividers.
- **Do** honour `prefers-reduced-motion`: no tile turning, no smooth scroll.

### Don't:
- **Don't** invert any surface other than the lead window; no other white-on-blue blocks.
- **Don't** box text in bordered or shadowed cards; the panels are glazed tile fields, not containers for headlines.
- **Don't** round containers or add shadows; curves belong only to the tile's arc.
- **Don't** introduce a second tile module or a new accent per topic beyond Ochre, Jade, Brick and Athos Blue.
- **Don't** use colour for text on the wall other than Ink, Quiet Slate and Athos Blue.
- **Don't** add a beige or tinted page ground; the wall is pure white.
