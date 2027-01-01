# Typography audit — 2026-12-27

## Scope and criteria

The first sections record the pre-refinement baseline. The implementation and post-refinement evidence follow below. It uses the installed `type` router, `typography-audit`, `hierarchy-and-scale`, `body-text-and-reading`, and `typography-accessibility` skills. The portfolio's `design-reference.md` governs the Geist typeface, weight roles, typography starting points and design exclusions. WCAG 2.2 AA and browser behavior take precedence over book-derived heuristics; rendered content determines reasonable deviations from the starting points.

- Rendered the 17 canonical pages and `/404.html` at 390, 768, 1280 and 1920 CSS pixels in light mode, and 390 and 1280 in dark mode: **108 default route/viewport/theme combinations**.
- Covered all 13 projects: 12 separate work/research documents and the NCISCT publication dialog (four additional dialog samples). The 8 section aliases reuse `PortfolioHome`; redirects and historical landing/edition previews are not independent content surfaces.
- Sampled 88 expanded homepage experience, impact and skills states. Tested the WCAG text-spacing override on all 18 pages at 390 and 1280px in light mode (36 samples). Rendered with locally installed Brave Chromium 159, reduced motion and actual local fonts.
- Measurements use rendered CSS font sizes, line heights, widths and approximate characters per full rendered text line (CPL), with whitespace counted and the last line excluded. CPL is a diagnostic, not an objective WCAG AA limit. The typography skill identifies approximately 45–75 as a useful reading range, with shorter lines acceptable on phones and consistently exceeding 85 a reading defect.
- Evidence and browser-only prototype screenshots: `.cache/typography-audit/measurements.json`, `prototype-results.jsonl`, `prototype-narrow-results.jsonl`, `home-*.png`, and route-specific captures. The cache is intentionally ignored by Git, not a permanent fixture.

## Findings, ranked

### A. Accessibility and semantics

1. **Major — heading structure:** every separately routed study skips directly from its H1 to the workbench H3; `src/components/instruments/Workbench.astro` owns the heading. Homepage experience introduces an H4 after an H2. Correct heading levels independently of their visual sizes. The writing pages and 404 have a single H1 and no heading-level skips in the sampled default state. Treat the publication dialog as its own named region.
2. **Major — font sizing and text-size preferences:** `src/styles/instruments.css` sets its base with `font:400 16px/1.55` and has multiple pixel/viewport-only clamps. Browser magnification and inherited user font-size preferences are different mechanisms. Use rem-based semantic tokens and unitless line heights, with relative bounds on necessary fluid display sizes. The 200% browser zoom action could not be confirmed in headless Chromium; 640px reflow proxies for home, HSBC and an article showed no document overflow. Do not claim WCAG 1.4.4 passes from this proxy.
3. **Major — diagram label legibility:** `workbench-render.js` draws many 12–18px labels in a 900×390 logical canvas; at a 348px mobile display width those become roughly 4.6–7px rendered text. The full-width visual overview should remain, but important labels need HTML captions/legends or a responsive simplified representation with the existing enlarge control. The canvas is aria-hidden and has accompanying HTML explanations; the completeness of every equivalent was not established. This is not a certified images-of-text conformance result.

### B. Reading and proportion

4. **Major — case-study measure:** all 12 route-based projects use the same full-width study document. At 1280px their prose is roughly 929px wide with median full lines of 124–128 characters; at 1920px it is roughly 1456px with median 155–162 characters. At 768px, before the left sidebar appears, median 90–94. At 390px the median is 44–45, which is appropriate for the phone. Root cause: the rule `#main .study-reader .document{display:block;width:100%;min-width:0}` and full-width grid area (`instruments.css` lines 706–735) treats a reading paragraph like a diagram/table. The recent wide overview is appropriate; the same width is not appropriate for continuous text. Fix the reading system, not individual projects. Preserve full available width for the illustration, controls, metrics, diagram and evidence table; constrain long-form prose and lists within that shell.
5. **Major — body size and leading scale with viewport despite unchanged reading context:** `.document p, .document li` use `clamp(16px,1.15vw,20px)/1.68`; article body uses `clamp(17px,1.29vw,20px)/1.78`. Study text is already 16px at 390–1280px, growing to 20px at 1920px. Article text is 17px at 1280 (30.26px leading), 20px at 1920. The article column is capped at 740px but still measures 93–108 median CPL at 1280. Keep a stable 16px reading anchor and set measure before reducing line-height. The homepage's mostly 16px body is not intrinsically too large: its 26.88px line height, surrounding oversized display type, and wider measures at tablet/wide desktop make the overall composition feel inflated. For scan-oriented homepage copy, a 15px desktop role is a measured option, while preserving 16px where sustained reading or mobile readability matters.
6. **Major — unbounded display hierarchy:** the desktop homepage hero is 114.69/104.71px at 1280 and 144/131.47px at 1920; its role becomes 26.37/40.87px and 39.55/61.31px. Section headings grow from 30px mobile to 41.34px at 1280 and 62.02px at 1920. The recommendation quotation grows from 18 to 27px and contact copy from 17 to 23px. These independent clamps amplify display type without reference to the content role. Heading tracking also reaches −0.078em in the hero and −0.059em in global section headings. Reduce these values rather than choosing a new font; the name can remain a deliberate display exception, not the page-title default.
7. **Major — inconsistent roles:** 25 distinct nonzero rendered sizes on the home page and 35 across default canonical/404 surfaces at 1280px, including fractional values from independent fluid rules. This is not a finite shared scale. Examples: 19.46px project labels, 18.56px section disclosure labels, 27.26px writing titles, 28.8px workbench headings, and 19.58px testimonial text. In the article template the intended 14px byline is computed as 17.15px on desktop/17px mobile due to overlapping paragraph/header rules. Standardize semantics and remove conflicting declarations rather than adding one-off overrides.
8. **Major — responsive home measure:** About story has median 45 CPL at 390, 89 at 768, 65 at 1280, and 99 at 1920; the one-column tablet breakpoint and wide desktop grid are responsible. Similar wide-screen drift affects experience and writing summaries (103 and 97 CPL at 1920), and project preview copy (99). Cap prose independently of the parent grid. Contact, testimonials, skill tiles and the recognition strip require distinct compact roles rather than a global reduction.

### C. Data, microtypography and performance

9. **Advisory — data typography:** workbench evidence and part metrics already use tabular figures. Study tables and the Impact ledger do not consistently do so; `font-variant-numeric:tabular-nums` belongs on aligned numeric data only. Keep evidence-table width and existing units, not inflated metric type or general monospace text.
10. **Advisory — small-text exceptions and microtypography:** Gold & Glory intentionally preserves the previously requested compact 16px title, 12px description and 11px date (with 12px heading). Do not normalize these to ordinary body sizes automatically; check contrast and user resize, and avoid shrinking them further. Skills labels already use 14px names and 13px descriptors. The primary interface uses Geist consistently. Respect sentence-case headings and the portfolio's exclusion of decorative dot separators (e.g., visible article date and study badge metadata) when touching markup; no copy rewrite is proposed here. Use typographic tracking sparingly, particularly on long headings and body text.
11. **Performance — positive baseline:** one local Geist Latin variable WOFF2, 29,400 bytes, with `font-display:swap` and a crossorigin critical preload in `InstrumentsLayout.astro`. No font swap is recommended. 404 uses the font stylesheet but has no matching explicit preload. Font-attributed CLS and script fallback coverage were not measured. A canvas includes some non-Latin/demo labels, so do not infer internationalization support from the Latin font alone.

## Route-level evidence at 1280px light

| Surface | Title size | Body / leading | Median full-line CPL | Maximum sampled CPL |
| --- | ---: | ---: | ---: | ---: |
| Home About story | 35.20px subheading | 16 / 26.88px | 65 | 75 |
| Controla | 51.84px | 16 / 26.88px | 126 | 135 |
| PHYSCLIP | 51.84px | 16 / 26.88px | 125 | 137 |
| PINNs | 51.84px | 16 / 26.88px | 125 | 135 |
| ScholarOS | 51.84px | 16 / 26.88px | 125 | 141 |
| Agent Control | 51.84px | 16 / 26.88px | 128 | 132 |
| ashwingupta.dev | 51.84px | 16 / 26.88px | 127 | 138 |
| Azure Infrastructure Docs | 51.84px | 16 / 26.88px | 124 | 126 |
| Here.app | 51.84px | 16 / 26.88px | 124 | 131 |
| HSBC | 51.84px | 16 / 26.88px | 126 | 131 |
| PageIndexOllama | 51.84px | 16 / 26.88px | 125 | 135 |
| Process Dashboard | 51.84px | 16 / 26.88px | 124 | 132 |
| Skill Recommendation Engine | 51.84px | 16 / 26.88px | 125 | 127 |
| NCISCT publication dialog | 51.20px | 17.15px deck | N/A (external PDF not loaded) | N/A |
| Articles index | 56.32px | 16 / 26.88px | 98 | 100 |
| The Layer Nobody Talks About | 56.32px | 17 / 30.26px body | 108 | 124 |
| The Space Between Stars | 56.32px | 17 / 30.26px body | 108 | 124 |
| What It Takes to Leave a System Alone | 56.32px | 17 / 30.26px body | 93 | 102 |
| 404 | 96px | 19.2px | N/A (short explanation) | N/A |

## Initial proposed shared scale (pre-refinement prototype)

Anchor to the actual Geist 16px rendering (canvas measured x-height ~9px, zero glyph width ~10.6px). A restrained, roughly 1.2–1.25 ratio for UI/content roles plus a deliberately separate hero display tier is appropriate for the mix of compact engineering interfaces and long-form technical reading. The following are initial desktop CSS-pixel equivalents, to be authored as relative units, not a universal rule:

| Semantic role | Compact/mobile | Desktop and wide | Leading/weight |
| --- | --- | --- | --- |
| Name display only | 42px | 74–88px cap | ~1.02 / 600 |
| Page/study title | 36px | 48–56px cap | ~1.08 / 600 |
| Hero role / major subheading | 18–22px | 22–24px | 1.25–1.3 / 500–600 as appropriate |
| Section heading | 28px | 32–36px cap | 1.15–1.2 / 600 |
| Subheading | 20px | 20–24px | 1.25–1.3 / 600 |
| Project/list/accordion title | 18px | 18px | ~1.33 / 500–600 |
| Reading body | 16px | 16px | 1.5–1.55 / 400 |
| Compact body / explanation | 16px when prose | 15px | ~1.5 / 400 |
| Lead/deck | 17–18px | 18px | ~1.45 / 400 |
| Metadata and controls | 14px | 14px | ~1.4 / 400–500 |
| Caption / secondary skill detail | 13–14px | 13–14px | ~1.4 / 400 |
| Data metric | 24–26px | 28–32px (role-specific) | 1.1 / 600 |

Use the current goals, content and viewport to validate the exact sizes. Preserve the compact awards exception and avoid changing the 3D composition, visual evidence, typography of supplied brand logos, or project copy. Use whitespace, weight and proximity instead of inventing intermediate values. Reduce display tracking towards −0.035 to −0.045em, heading tracking towards −0.02 to −0.025em, and ordinary prose tracking towards normal. Keep the study index, media, tables and metrics independent of long-form text width.

### Browser-only prototype results

The first trial of 58ch was too wide with this Geist font: at 16px the zero glyph is approximately 10.6px, so 58ch measures about 615px, which still exceeded the desired measure. A 48ch trial (509px at 16px, 485px at 15px) gave tangible improvement without changing the shipped source. Use 46–48ch as a starting trial for long-form articles; validate actual prose instead of treating `ch` as a count of average characters. The article trial needs one more narrow iteration because its 48ch max still reached 87 CPL.

| Surface | Viewport | Before median CPL | Trial median CPL | Trial maximum CPL |
| --- | ---: | ---: | ---: | ---: |
| Home About | 1280 | 65 | 65 | 72 |
| Home About | 1920 | 99 | 65 | 72 |
| Controla | 1280 | 127 | 66 | 76 |
| Controla | 1920 | 159 | 66 | 76 |
| HSBC | 1280 | 126 | 65 | 71 |
| HSBC | 1920 | 156 | 65 | 71 |
| The Layer Nobody Talks About | 1280 | 108 | 76 | 87 |
| The Layer Nobody Talks About | 1920 | 89 | 76 | 87 |

## Baseline verification and limitations

- `npm run build:verified` passed on the current source, including data, content, SEO, Vibe, type, review and corridor checks. Those checks validate baseline build integrity, not typographic quality. Current homepage/project-specific regression checks may encode previous intentional sizes; update assertions to semantic token roles only when implementing the change.
- No horizontal page overflow or direct text clipping from the sampled default states or spacing-override probes was detected by automated geometry checks. Selected override screenshots showed the hero name breaking within a word; it remained present but the composition needs better wrapping under user spacing. This is not a complete manual loss-of-function check of every state.
- Computed flat theme roles pass the nominal 4.5:1 contrast threshold: light foreground 12.69:1, muted 10.37:1, accent 9.78:1; dark foreground 17.02:1, muted 10.83:1, accent 9.58:1. Contrast against actual moving grid pixels, every interaction state and diagram content remains unverified here.
- Zoom is not suppressed in viewport metadata. Actual browser 200% zoom, screen-reader behavior, full overlay/loading/hover/focus contrast, font-attributed CLS, cross-browser/device rendering, every workbench control combination, fully expanded external PDF, detailed icon/canvas text equivalents, multilingual script support and exhaustive microtypography were not fully audited. No site-wide WCAG conformance claim is made.
- The prototype is a diagnostic only. It is not a workaround or a completed production fix. Implement through the shared `instruments.css` typography system and the owning markup/renderers; verify the entire route matrix, browser interactions, all 20 design exclusions and review checklist after implementation. No third-party pattern was adopted in this audit, so no new GetLayers/NullMotion component or runtime is required.

## Implemented refinement

The final design intentionally uses the wider reading measure requested by the owner rather than the earlier 48ch prototype. The goal is to avoid superfluous wrapping and article length inflation while eliminating the extreme desktop line lengths. This is a product-specific reading choice, not a universal accessibility threshold. The shared Geist variable font remains the working face; its 400, 500, 550 and 600 weights separate ordinary copy, labels, headings and factual emphasis. The 550 heading and 500 name weights are deliberate lighter alternatives to the guide’s starting semibold treatment. Technical code uses local system monospace. No new font download, external design pattern, theme, motion library or visual asset was introduced.

- **Root cause:** separate viewport-dependent sizes, broad document style resets, and uncapped prose within the wide study layout. The article byline also inherited the header deck sizing. Fix the shared typography roles and the owners of each reading surface, not every page separately.
- **Scale:** hero 42–88px; page titles 36–56px; section titles 28–36px; subheads 20–24px; primary list titles 18px; body 16px/24.8px; compact homepage copy 15px/22.95px (16px/24.48px mobile); deck 18px/27px; metadata 14px; supporting captions 13px; metrics 24–28px. Use relative CSS units. Keep recognition’s compact 12/16/12/11px roles, the original logos, existing content, and the original project overview arrangement.
- **Prose measures:** home compact copy capped at 58ch, long-form study copy at 60ch (about 636px at 16px regular), and articles at 56ch (about 594px regular or 603px medium). The article shell itself allows up to 46rem, so titles and decks are not forced into the prose measure. Study diagrams, metrics, tables, index and interactive evidence retain their own full-width geometry.
- **Semantic and visual detail:** route workbench H2 and detail H3, home experience role H3, publication workbench H3 inside the named H2 dialog; lighter headings, explicit emphasis, tabular numeric evidence, stable bylines, no visible hyperlink underline, normal body tracking, no artificial condensation; metadata dot separators use ordinary slash punctuation. The 404 title/body uses the same scale and matching Geist preload. The enlarged workbench now preserves the 900-unit intrinsic drawing width, scrolls horizontally within its own dialog on smaller screens, and offers a native disclosure containing the labels actually drawn by the active scene (not duplicated mock copy).

### Articles — rendered measure, before → after

Each cell is median characters per full sampled line before → after, with the new maximum in parentheses. This includes sampled deck/long paragraphs and article-card excerpts, using the same diagnostic as the baseline. Light-mode samples; theme does not materially alter the geometry.

| Surface | 390px | 768px | 1280px | 1920px |
|---|---:|---:|---:|---:|
| Articles index | 43 → 44 (max 48) | 89 → 75 (max 79) | 98 → 75 (max 79) | 75 → 75 (max 79) |
| The Layer Nobody Talks About | 46 → 48 (max 65) | 98 → 88 (max 98) | 108 → 88 (max 98) | 89 → 88 (max 98) |
| The Space Between Stars | 46 → 48 (max 69) | 99 → 89 (max 103) | 108 → 89 (max 103) | 91 → 89 (max 103) |
| What It Takes to Leave a System Alone | 42 → 44 (max 52) | 86 → 78 (max 85) | 93 → 78 (max 85) | 79 → 78 (max 85) |

At 1280px all three article bodies use 16px / 24.8px rather than 17px / 30.26px; at 1920px they remain 16px / 24.8px rather than 20px / 35.6px. The prose caps at about 594px, with the 348px available content width on phones. Article body type and lead/byline roles no longer grow with the viewport. The longest individual sampled line remains 103 characters, an accepted wide-measure trade-off, not a claim that every line meets the skill’s preferred range.

| Article | Rendered full document height at 1280×900 (after) |
|---|---:|
| Articles index | 1,518px |
| The Layer Nobody Talks About | 5,587px |
| The Space Between Stars | 9,727px |
| What It Takes to Leave a System Alone | 7,179px |

These heights include the header, footer and spacing. No comparable pre-refinement height was recorded; no percentage reduction in scroll length is claimed. Text was not rewritten or deleted to shorten pages.

### All route-based studies — rendered measure at 1280px

| Study | Median CPL before → after | Maximum CPL after |
|---|---:|---:|
| /research/controla | 126 → 83 | 92 |
| /research/physclip | 125 → 83 | 91 |
| /research/pinns | 125 → 84 | 92 |
| /research/scholaros | 125 → 85 | 90 |
| /work/agent-control | 128 → 84 | 91 |
| /work/ashwingupta-dev | 127 → 84 | 90 |
| /work/azure-infra-docs | 124 → 80 | 87 |
| /work/here-app | 124 → 85 | 89 |
| /work/hsbc | 126 → 84 | 90 |
| /work/pageindexollama | 125 → 85 | 91 |
| /work/process-dashboard | 124 → 82 | 89 |
| /work/skill-recommendation-engine | 125 → 84 | 87 |

The 12 studies remain approximately 80–85 median CPL even at 1920px; previously study medians grew to 155–162. The NCISCT dialog shares the same scale and overview; the externally hosted PDF retains publisher typography. About copy now uses ~72 median CPL at 1280px with compact 15px text, once again bounded on wide screens. The hero at 1280px changed from 114.69px to 80px, section titles from 41.34px to 32px.

### Rendered verification and review

- Repeated the full rendered 18-route matrix at four light widths (390/768/1280/1920) and two dark widths (390/1280): 108 default surfaces, 36 spacing overrides, and 92 expanded or publication states. No sampled horizontal page overflow or directly clipped text. Review screenshots in the ignored .cache/typography-refined/ directory.
- Reviewed the changed hero, reader, about, skills, lists, articles and dialog behavior against the design reference and its 20 exclusions: preserve open composition, sentence-case headings, useful labels and controls, supported evidence and static status, existing corridor and explicit motion. No decorative eyebrows, new cards or decorative pills, accent borders, sparkle icons, fabricated numbers, decorative arrows, headline italics, substitutes for Geist or new animation effects. Existing copy and illustrations intentionally retained (except metadata separator punctuation); no copy-edit or full audit of unrelated illustrations/older previews implied. Native disclosure/figure patterns already documented in the design reference are reused. No third-party design component source was adapted.
- The new regression test runs from built output via npm run test:typography:browser. Existing native homepage, study/index, workbench and HSBC diagram tests verify adjacent geometry and interactions. Actual browser 200% zoom and exhaustive contrast/assistive-technology behavior are still outside the verified claims; the workbench preview scales its labels with the drawing, while the enlargement and label disclosure supply the readable alternative. Neither external PDF typography nor historical redirect/preview pages are independently restyled.

## Follow-up: restore the dev project reading measure

The owner found the 60ch (~636px) project prose introduced by the initial refinement too narrow. The checked-in remote-tracking reference was origin/dev at aabf407d851df20d1d3ff0e60f67d4022c20d593: src/pages/work/hsbc.astro (.case-study-body), src/pages/research/controla.astro (.thinking-body), and eight other project/research pages specify width: max(320px, 60vw). The Process Dashboard has a separate min(60vw, 960px) treatment. This follow-up intentionally applies the common 60vw pattern to all studies, including the newly added Agent Control and publication reader, rather than reproducing the one-off dashboard cap.

**Failure and owner:** the former study measure was a fixed character-based max-inline-size on prose and intro copy, not a constraint on the wide reading layout itself. The regression against the desired width failed for Controla at 768px (636.47px instead of the available 685.05px). Preserve the current left index, full-width evidence, dimensions of the overview, article-only measure, and refined 16px/24.8px body type. The shared study-reader now owns the measure: use 100% of the available column on narrow screens and 60vw on desktop from the existing 1050px index breakpoint; ordinary block width prevents overflow. Note that this deliberately permits longer lines on wide displays than conventional body-text heuristics recommend. No new visual pattern or unrelated content change.

| Viewport | Previous project prose | Revised project prose |
|---|---:|---:|
| 390px | 348px | 348px |
| 768px | 636px | 685px |
| 1100px | 636px | 660px |
| 1280px | 636px | 768px |
| 1920px | 636px | 1152px |

Post-change rendered measurements for HSBC, Controla and Process Dashboard matched the revised widths and 16px/24.8px body settings at all five sizes. The article body remained ~594px on desktop and 348px on mobile. The strengthened typography regression passed all 144 route and spacing checks. Selected screenshots and measurements are in the ignored .cache/study-measure directory. The review changes only measure; no new design exclusions or components are introduced.


## Follow-up: visual character through type and copper accents (2026-12-29)

**Reported issue:** after refining scale, measure and performance, the portfolio still felt almost monochrome and uniformly sans-serif; the orange of the engineering renders did not carry into the text. The shared stylesheet used Geist for every heading, quotation and most labels, and the light-mode action accent was a dark brown. Browser captures from the immediately preceding build confirmed this on the home, article directory, article, and HSBC surfaces. The owner's current brief explicitly calls for typeface and colour variation rather than another layout redesign.

**Design decision:** keep Geist as the working face for the name, substantive engineering titles, prose, navigation and controls. Pair its clear, low-contrast strokes with Playfair Display's upright, high-contrast serifs for the personal About thesis, Writing, article titles/subheadings and recommendations; both have pronounced vertical structure and distinct texture. DM Mono is a functional technical role for article dates, project context, progress and workbench result labels, not another expressive display face. The live design uses one normal Latin weight from each of the two existing Fontsource packages; their OFL notices are retained in public/fonts. Long-form paragraphs remain Geist 16px / 24.8px and preserve the wide study/article measure. Strong emphasis stays medium/semibold; genuine inline emphasis can be italic again. No new component design, external library pattern, motion effect, decorative badge, markup underline, or content was introduced; all 20 design exclusions were reviewed. Existing article titles remain upright.

**Colour:** match the existing orange hardware accents through a restrained copper display role (#832c03 on light, #ff995f on dark), applied to the surname, the About thesis, editorial/selected case-study headings, contact headline and large metric values. The brighter first trial failed actual pixel contrast on the moving grid despite appearing acceptable on the flat canvas. Retain the previously verified deep rust #531903 for small light-mode text, controls, and links; the contrast-safe dark-mode accent becomes #ff995f. The geometry, grid intensity, particles, backgrounds, evidence drawings and accordion headings in Impact remain unchanged. The narrower light-mode text accent is a deliberate contrast constraint, not a global desaturation of the artwork.

**Font delivery:** Playfair Display regular (21,856 bytes) and DM Mono regular (14,820 bytes) are copied from the installed, licensed Fontsource binaries. The font owner is now portfolio-fonts.css, shared with the legacy stylesheet: the duplicated Vite-generated DM Mono faces/URLs are no longer shipped. Each active font has one immutable local URL; the two new URLs include a content hash and the release check validates all three binaries and cache rules. Geist remains the only preload on regular pages. Only article routes additionally preload the editorial face; technical labels do not compete with the critical preloads. Fallbacks remain immediately available via font-display:swap. This is a font-delivery/typography change, not a new renderer.

| Metric | Immediately before | Final | Delta |
| --- | ---: | ---: | ---: |
| Active local WOFF2 payload on a cold home/article page | 29,400 B | 66,076 B | +36,676 B |
| Active local WOFF2 payload on a cold HSBC page | 29,400 B | 44,220 B | +14,820 B |
| Third-party font origins requested | 0 | 0 | 0 |
| Shipped JavaScript | 144,931 B | 144,931 B | 0 |
| Total generated release bytes | 5,273,275 B | 5,278,913 B | +5,638 B (+0.107%) |

The total release increase is much smaller than the cold-page font-payload increase because the legacy duplicated mono font assets are removed. The release-size comparison is against the verified four-article build immediately preceding this refinement. No claims are made about live CDN delivery or physical refresh-rate changes.

**Verification:** 152 typography/spacing checks at 390/768/1280/1920px light and 390/1280px dark, including loaded font roles, unchanged prose sizes/measure, no clipping, no underline and no external font URLs. Corridor audit: 108 rendered initial views (27 documents across two viewport sizes and two themes), 144 scrolled views, zero sampled contrast failures against the actual rendered grid; minimum sampled ratio 3.13:1 (large text); small text evaluated at 4.5:1. The initial visual iteration also passed 48 diagram open/close checks and all 13 project overview/index, home, recommendation, award and contact regression checks; the final revision changed the palette and deduplicated identical font resources, with full route and corridor checks repeated. Twenty additional cold-load probes (five routes, phone/desktop, 4x CPU throttling, zero or 650ms extra delay for the two new face requests) recorded maximum summed non-input layout shift 0.01653, no document overflow or page errors. These are local synthetic probes, not field CLS telemetry or a guarantee of every platform's rendering. Browser evidence is in .cache/type-character and docs/whole-site/corridor-production. No change to the background animation code; an FPS uplift is not claimed.

### About column alignment

The About intro was inside the full-width header, forcing the practice/principles column to start below the subtitle and a separate grid gap. The intro now belongs to the left reading column; both column headings share one grid row and the full-width employment header and recognition strip remain in place. The rendered practice-heading offset fell from 96.80, 101.80, 107.19 and 130.23 px to exactly 0 px at 821, 1100, 1280 and 2048 px. The measured headline, practice and recognition positions at 390 and 820 px are unchanged. Home-refinement checks cover the new alignment in both themes, content ordering, no-JS, and the existing mobile stack. No new type, motion, JS or content.

### Experience overview defaults (2026-12-29)

The previously shipped experience list had one server-open disclosure (SkanAI) and an initially expanded 3D model at 100% separation, contrary to the requested compact overview. All eight native disclosures now start closed. The shared Viewer accepts a declarative initial mode; its accessible toggle, slider and the first canvas frame agree, eliminating the need for an initial collapse transition. Clicking a role still uses the native named disclosure group's single-open behavior and synchronizes the animated model; closing the final role reassembles it, and Show role reopens the remembered entry. No global changes to the other section defaults, rendering cadence, fonts, row copy or geometry. Verified desktop and mobile in both themes, native disclosure without JavaScript, and motion-enabled direct /experience and /#experience entry points. The build guard now also verifies the compact server-rendered state.

## Follow-up: compact Skills and Writing defaults (2026-12-29)

Before this change the generated Skills section had one open category, Writing had four visible article previews, and both models started at 100% separation. Both now share the Experience default: 0% separation, seven closed skill categories, and four visible article title/date links with the previews server-hidden. Existing single-open skill disclosures, slider, model animation, writing preview toggle and direct article navigation are retained. No additional runtime JavaScript, CSS, assets or motion changes. The home browser regression passed both themes at 2048, 1280, 1100 and 390px, including the compact defaults, expanded states and no-JavaScript behavior. Motion-enabled browser checks separately passed at 1280px dark and 390px light: single-open skill categories, slider restore and close, model click to reveal writing previews, collapse, and navigation to the full article.
