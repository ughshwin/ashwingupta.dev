# Process execution study — December 2026

## Editorial scope and evidence

The new `/work/process-execution` case study is based on Ashwin's supplied 20 December 2026 stall-fix milestone report (pages 1–8). It is an internal validation milestone, not a claim of production-wide availability or general hardware scaling. The full report, raw case receipts, client/process identifiers, private repository references and host paths are not included in the public site. Aggregate measurements and general engineering mechanisms are provided for review before publication.

The project catalogue owns the identity and shared measurement values. The case reader, workbench, project list, Impact and SkanAI Experience reference those facts. Baselines are preserved individually: run 16 for summed case time and long-gap count, run 17 for maximum startup wait and maximum inter-step gap, and run 14 for median startup wait. The final full walk was run 19; its first-attempt pass count was 547/547. Run 16 already passed all cases but concealed latency, so the study does not imply that only the final walk ever succeeded. Elapsed-time improvement combines the shorter cases with the increase from five to seven admitted workers. The case-time reduction is rounded. The 300-second watchdog is a per-step bound with a verdict, not a whole-walk latency guarantee; the browser crash rate was not established to be zero.

The project is categorized as Tools and labeled Validated rather than Shipped, alongside the separate Process Dashboard project. The existing `Workbench.astro`, `workbench-data.js`, and demand-driven `workbench-render.js` are reused. Its three evidence views compare documented aggregate values on a shared zero baseline, using the already-resolved entry metrics rather than duplicating them in the renderer. No external design pattern, imagery, runtime library or animation is introduced. Existing portfolio typography, palettes, controls, light/dark states and all 20 design exclusions apply. The numeric comparison table and textual evidence remain accessible without canvas or scripts.

## Verification and footprint

- `npm run test:workbenches:browser`: all 14 project previews and readers at 1280px and 390px, all control states, theme redraws, zoom/labels and destinations.
- `npm run test:study:browser`: all 14 project overview layouts and index links in both themes, SPA sequence/history and persistent corridor; strengthened with table-caption geometry assertions.
- A focused check of the final new page verified all nine comparison rows, exact workbench measurement text, mobile/desktop overflow and supporting-section navigation, plus a 390px no-JavaScript table. Visual inspection identified a pre-existing mobile block-table caption sizing defect: the caption was rendered in an anonymous narrow table after its parent changed to `display:block`. The shared responsive table rule now gives captions the full width of the stacked table. The subsequent screenshots and layout regression passed.
- `npm run build:verified`: regenerated canonical sitemap, llms.txt, redirects and static documents; validated data, types, links, discovery, geometry, budget and protected content.

| Release measure | Before | After | Delta |
| --- | ---: | ---: | ---: |
| Projects | 13 | 14 | +1 |
| Canonical pages | 18 | 19 | +1 |
| Total static output (bytes) | 5,280,445 | 5,402,179 | +121,734 |
| JavaScript (bytes) | 145,087 | 147,104 | +2,017 |
| Physical assets | 1,270 | 1,284 | +14 |
| External destinations | 12 | 12 | 0 |

The additional output is primarily the new case-study HTML, redirects, and catalogue data repeated across existing reader/section documents. The workbench remains demand-driven, with no added network requests or idle animation. Verification is local; publication has not been requested.
