# Project workbenches — implementation and review

## Intent and ownership

The approved standalone [engineering instruments prototype](engineering-workbench/Engineering-Instruments.html) demonstrated three task-specific pieces. The previous shipped project catalogue and study readers used the same rotating/separating Viewer contract for all 13 entries: the labelled parts exposed metrics without necessarily conveying a causal engineering relationship. This was reproduced by inspecting Work.astro, Reader.astro, Publication.astro, the model parts in instruments.json and the selection/rotation logic in site.js, explore.js and Viewer.astro. The previous browser regression explicitly required three rotating parts. The project-specific Workbench replaces that contract in the three consumers, leaving the non-project hero, experience, stack and writing instruments alone.

One state/readout contract in `src/lib/instruments/workbench-data.js`, a set of original scene functions in `workbench-render.js`, and a server-rendered `Workbench.astro` keep the homepage selection and project reader consistent. The same canvas and text update from the selected state. The catalogue maintains its filtering and deep-link behavior, with an explicit inline mobile inspection control. The paper retains the existing publication modal and PDF action rather than creating a new unsupported route. Case-study text, original charts and route identities remain in place. Every illustrative input or output is labelled as such; source evidence is read from the existing resolved catalogue metrics. The historical HSBC architecture comparison uses the previously approved case-study figures rather than a live monitor.

| Project | Inspection mechanism | Evidence context |
| --- | --- | --- |
| HSBC | Architecture switch and call-stage trace | Actual per-VM capacity, deployment architecture, projected cost, correlated logs |
| Controla | Task + VRAM constraints and candidate dispatch/queue | Documented backends, modalities, scoring dimensions; synthetic candidate profiles |
| PINNs | Fluid/beam/thermal domain and dual-loss constraints | Validated benchmark count, domains, loss terms; conceptual fields |
| ScholarOS | Source-bound claim A/B and contradiction report | March 2026 source chunks, claims and contradictions; synthetic statements |
| Process Dashboard | Onboarding, artefact phases, capture citation | Documented kickoff and phase/pane metrics; no client data |
| PHYSCLIP | Field/PDE pairing and latent-space matching | Encoders, shared latent space, proposed handoff; conceptual positions |
| Agent Control | Exact approval vs changed payload vs deny | Fields bound to approval and workflow tests; no executed action |
| Here.app | Language toggle with invariant specification | Languages, structured source, reported accuracy; invented vehicle value |
| Skill recommendations | Weighted skill graph and taxonomy extension | Relevance, P99 inference, retraining; illustrative nodes and paths |
| Azure documentation | Manual exports, live inventory and document output | Recorded turnaround, resource group context and fabricated-component count; invented inventory |
| PageIndexOllama | Provider switch and normalized completion traversal | Original provider dependency, supported local runtimes, offline API-key requirement |
| ashwingupta.dev | Animated DOM vs shared canvas architecture | Historical documented frame-time bounds and node removal, not a live benchmark |
| NCISCT 2022 | Passage, distractors and question assembly | Paper's reported example counts, not the illustrative passage |

## Implementation references and constraints

- [GetLayers Process Layers](https://www.getlayers.ai/layer/process-layers) and [Blueprint Tabs](https://www.getlayers.ai/layer/blueprint-tabs): meaningful architecture decomposition and selected view; original scene geometry, no copied artwork or runtime.
- [React Bits Source Stack](https://reactbits.dev/micro/source-stack): source-bound previews, applied to ScholarOS without downloading a component.
- [Kokonut UI Swipe Tabs](https://kokonutui.com/docs/navigation/smooth-tab): coordinated controls; native buttons expose names and pressed state.
- [Apache ECharts ARIA guidance](https://echarts.apache.org/handbook/en/best-practices/aria/): accompanying HTML readouts, units and evidence separate from illustrative canvas pixels.
- [Anime.js Timeline](https://animejs.com/documentation/timeline): explicit state transitions, deliberately immediate with no animation dependency.
- [Watermelon UI Blog Blocks](https://ui.watermelon.sh/blocks/blog) and [NullMotion draft format](https://github.com/blixvip/NullMotion/blob/main/docs/drafts.md), [draft engine](https://github.com/blixvip/NullMotion/blob/main/public/drafts.mjs): prior 2026-12-23 design-reference review informed media/text grouping and state-driven explanation. The live recheck did not retrieve these sources; no upstream code or media was copied.
- Working reference is the approved local prototype (documented source hashes in its README); all new diagram work is project-owned Canvas 2D. Geist and existing theme roles remain intact.

The design excludes decorative headings/badges, fake data, common disassembly controls, scroll hijacking, and decorative gradients. Diagram labels scale down in a compact preview, so a native, keyboard-dismissable enlarged view provides a scrollable full-size drawing on mobile. No-JS readers retain initial explanation and documented evidence and the existing content/navigation; unavailable canvas hides only the illustration. The sticky catalogue accounts for the actual measured instrument height so evidence is reachable. The corridor reading blur masks are registered around the new content using the existing compositor, not an opaque tinted panel. The full page and diagrams were reviewed at 390 and 1280 widths; actual screenshot contrast findings prompted stronger explanatory text and supporting-link colors.

## Verification

- `npm run test:workbenches:browser` covers every project state in catalogue and reader, text/metrics, canvas changes, supporting links, theme redraw, mobile inline placement, enlargement, focus restoration, no JavaScript, no horizontal overflow, and page errors. Screenshots at both themes and 390px/1280px are generated in `docs/instruments/workbench-renders/` (local generated PNGs ignored by git; verification JSON retained).
- The pre-existing instrument regression retains non-project motion/navigation/grouping and replaces obsolete generic mesh tests with architecture and supporting-section checks.
- `npm run test:diagram:browser` covers all original HSBC architecture figures in both themes, desktop and phone, without modifying the original diagram sources.
- `npm run test:corridor:browser` covers rendered background/contrast, including the new workbench regions. Reduced-motion regression waits for the actual hidden control instead of relying on a timing guess.
- `npm run build:verified` is the shipped-site gate.
