# Impact — precision measurement bench

## Reproduction and design decision

In the pre-change 1280px built homepage, the Impact section's 466px-wide left column was only 37px tall (the heading); no rendered object existed. The ledger, seven native details groups and their canonical records occupied the right column. The cause was a missing visual at the owning `ImpactReadingPane.astro` component, not the background, scroll behavior, data, or column widths.

Impact is a collection of different measurements, not another individual project. A universal metrology workbench therefore makes more sense than seven unrelated hero objects, a trophy, or a single chart mixing incomparable units. Its chassis, camera angle, scale, mounting plane and controls stay fixed. Each result area swaps in a purpose-built head:

| Result area | Original physical render | What the mechanism explains |
| --- | --- | --- |
| Scale & Performance | Parallel flow manifold and timing gauge | Concurrent channels, throughput, response time |
| Cost & Efficiency | Beam balance with resource and output trays | Work delivered versus resources and time consumed |
| Accuracy & Quality | Probe and calibration target | Precision, relevance and validation against a reference |
| Reliability & Ops | Twin relay/signal routes | Recovery, redundancy, and repeatable operation |
| Reach & Languages | Radial distribution hub | Languages, audiences, and output endpoints |
| Systems Breadth | Modular I/O backplane | Heterogeneous capabilities sharing interfaces |
| Research & Publications | Optical inspection instrument, specimen, and evidence sheets | Investigation and documented evidence |
| All groups closed | Unoccupied docking tray | The common platform, ready to inspect the next area |

None of the head dimensions, gauge ticks, ports, or positions encode numeric results. The authoritative metrics, units, source names, freshness markers, ordering, and labels remain the existing native ledger.

## Implementation

- `ImpactReadingPane.astro` owns the selection and responsive placement. Native `details[name=impact]` remains the sole selection state, with exactly one group open or none. The desktop figure is selected with scoped CSS derived directly from `[open]`; mobile shows the same asset inside its corresponding disclosure. There is no second control to synchronize, no client script, no new WebGL context, and no new animation.
- `ImpactInstrument.astro` owns the shared figure metadata, meaningful alternative text, terse captions, and intrinsic image dimensions. The desktop closed state shows the empty mounting plate rather than stale evidence; on mobile the illustration is next to the expanded record list.
- `scripts/impact-instrument-scenes.mjs` creates the original meshes. `scripts/generate-impact-instruments.mjs` reuses the existing `src/lib/instruments/geometry.js` renderer/lighting and packs custom geometry offline. Ordinary interactive viewers retain the renderer's default model provider.
- Eight generated 960×740 transparent WebP files live under `public/instruments/impact/`. Each is approximately 47–53 KB; the entire set totals 395,362 bytes. The images retain transparency on both corridor themes and use lazy loading with reserved aspect ratio. The build does not depend on launching a browser for regeneration. Regenerate with `npm run generate:impact` (set `CHROMIUM_PATH` for a local Chromium executable where necessary).

## Implementation references and exclusions

- [GetLayers Blueprint Tabs](https://www.getlayers.ai/layer/blueprint-tabs) and [Process Layers](https://www.getlayers.ai/layer/process-layers) — one selected area changes the associated visual; original geometry and native disclosure state replace external implementation.
- [Kokonut UI Smooth Tabs](https://kokonutui.com/docs/navigation/smooth-tab) — coordinated selection, without adopting its tab UI or installing dependencies.
- [React Bits Source Stack](https://reactbits.dev/micro/source-stack) and [Apache ECharts ARIA guidance](https://echarts.apache.org/handbook/en/best-practices/aria/) — keep source-bound evidence accessible in HTML; no chart or secondary source preview is necessary here.
- [Anime.js Timeline](https://animejs.com/documentation/timeline) — explicit state-driven views. Immediate changes are sufficient; no timeline runtime.
- [Watermelon UI Blog Blocks](https://ui.watermelon.sh/blocks/blog) and [NullMotion draft format](https://github.com/blixvip/NullMotion/blob/main/docs/drafts.md), main branch — the prior 2026-12-23 review in `docs/design-reference.md` and `docs/instruments/workbench-implementation.md` documents content/media grouping and declarative state. A live recheck did not retrieve the two pages. No upstream source, artwork, or theme was copied.
- The controlling local reference is the existing portfolio renderer (`src/lib/instruments/geometry.js`, working-tree implementation) and original project workbench source. All typography, palette roles, corridor rendering, heading colors, normal scrolling, and layout conventions remain unchanged.

Reviewed against the design-reference exclusions: no ornamental dashboard, imported template, fake metrics, decorative numbering, gratuitous headline, stock photo, unreadable text in the asset, gradient card, scroll interception, or superfluous controls. Captions identify the mechanism; ledger text gives the evidence. No animation or extra dependency is introduced. Shared baseline styles remain unchanged; the component owns its Impact-specific styling.

## Verification

- `npm run build:verified` passed all build, type, data, discovery, content, protected-geometry, corridor and release checks.
- `CHROMIUM_PATH=... npm run test:impact:browser` passed all eight asset checks, all seven area transitions, one-open group behavior, fully closed state, original ledger counts, image decode, keyboard operation, responsive within-column bounds, and no section/page overflow or browser errors. Tested 1280px and 390px in both themes, 820px intermediate width, and JavaScript-disabled desktop and mobile.
- The existing `scripts/test-instruments.mjs` regression passed 1440px and 390px interactive sessions, both themes across 19 pages and 404, the existing model controls, and the no-JavaScript session.
- Local browser screenshots in `docs/whole-site/impact-instrument-renders/` include all heads and the section in both themes at 1280 and 390. The desktop and mobile section screenshots were visually inspected on the existing corridor, and all eight meshes were reviewed on a contact sheet.
