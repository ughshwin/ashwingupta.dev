# Instruments in the Astro portfolio

Try [Metrics.html](Metrics.html) to inspect all 13 project models offline, or watch [Metrics.mp4](Metrics.mp4) for direct selections in the catalogue and readers. The offline file uses the Astro viewer markup, project data, styles, renderer and controls with a standalone project switcher. Rebuild it with `node docs/instruments/export-metrics.mjs` after building Astro. The [navigation walkthrough](Explore.mp4), [initial recording](Migration.mp4) and [HTML reference](Instruments.html) document earlier iterations. The site uses [InstrumentsLayout.astro](../../src/layouts/InstrumentsLayout.astro) through the shared BaseLayout. Its pages do not load the samples or recordings.

## Persistent part markers

On the original HSBC reader the assembled microphone had no visible targets. Only one endpoint appeared after a selection and returning to Overview hid it. The SVG contained a single circle inside the same visibility rule as the line. The renderer also calculated a position only for the selected piece.

Each project viewer now projects three independent rings from the model coordinates. Only the connecting line and figures depend on expansion. The active ring fills in, and hovering over a ring highlights its matching label. The label buttons retain keyboard control. The rings share the existing canvas pointer handling, so rotating from a ring still works. At edge-on angles the renderer separates nearby markers while leaving the selected endpoint fixed. The design keeps the original Geist type and uses the same layer-selection and motion references listed below. The markers have no idle animation.

The verified build passed. Direct selections in the offline file passed for all 39 markers at each of 320, 390 and 1440 pixels. A projection sweep across camera angles checked that the rings stay apart and inside the viewport. The browser regression also checks marker visibility before selection, while reading metrics, after closing and after rotating the microphone, with WebGL and the 2D fallback. The walkthrough now uses the ring centres to select parts.

## Metrics on the selected part

On the built HSBC reader at 1440 × 900, selecting the microphone base, yoke or capsule while assembled opened “Call limit” every time. The pointer handler checked the selected mesh only when the object was already separated. The 2D renderer had no selection path and the catalogue associated each part only with a note and a link. Tests clicked the text controls and missed the first tap on the object.

[viewer.js](../../src/lib/instruments/viewer.js) keeps the pose at pointer down and selects on release unless the visitor dragged. [geometry.js](../../src/lib/instruments/geometry.js) resolves the visible surface by independent colour channels in WebGL and projected triangles in the 2D fallback. The leader follows the selected point as the part separates. A rotated model or keyboard selection uses a point on the selected component. Labels remain native buttons. The model, label, readout, explanation and link use the same part index. Clicking empty space does nothing.

The figures in [instruments.json](../../src/content/portfolio/instruments.json) reference shared project metrics where available. Other values describe the scope or setup in the source documents. Controla counts task categories and scoring dimensions, PINNs counts domains and benchmarks, and PHYSCLIP describes the proposed architecture. These are not performance estimates. The NCISCT figures come from sections 4.2 and 5 of the [published paper](https://ijiset.com/conference/NCISCT-2022/IJISET-NCISCT-220520.pdf). Its example of approximately 20 questions from a roughly 1,000-word essay is one reported example. The original case study documents are unchanged.

The [seven references below](#reference-decisions) inform this pass. Blueprint Tabs connects part and data selection, Tilted Card keeps interaction scoped to the object, and the Watermelon layout and Scroll Index keep the reader responsive and navigable. The ECharts accessibility example informed the labelled text equivalents. The animation timeline and NullMotion timing references informed the shared progress value and recording. No new runtime was added.

Verification on the generated files included the following checks.

- The verified build, SEO configuration, isolated content propagation test and original document comparison passed. All 12 local studies retained their text and links, including the eight HSBC diagram definitions.
- Browser tests exercised the mesh, keyboard controls, empty space, 2D fallback, direct links, filters and the no-script site. Additional pointer tests exercised 39 individual parts at 320, 390, 820, 1024 and 1440 pixels, plus part changes at 390 and 1440 pixels. All 273 selections matched the intended topic and figures. Phone tests used Chromium touch emulation.
- The style review checked the existing Geist hierarchy, both themes, motion preferences and the 20 exclusions. Across 146 layout and theme states, the minimum sampled solid-background text contrast was 5.95 to 1.
- Offline checks found a clipped label at 320 pixels. The preview now sets its viewport width explicitly to prevent the aspect ratio and minimum height from widening it. Selecting each part at 320, 390 and 1440 pixels passed on the revised file. The recording uses 1440 × 900 at 24 fps. No deployment was made.

## Assembly as navigation

Before the change, toggling six models changed the separation slider and the drawing. The text, links and open rows stayed the same. The renderer used one animation value for both a deliberate selection and the temporary motion between two projects. Tying the content directly to that value would have opened a detail view every time a model changed.

[viewer.js](../../src/lib/instruments/viewer.js) now distinguishes reading mode from animation progress. A toggle, a tap or dragging the slider across the halfway point changes the mode. The labels describe what the action reveals. [explore.js](../../src/lib/instruments/explore.js) connects each selection to the relevant content. This applies the layer selection, heading tracking and reversible motion decisions documented under [Reference decisions](#reference-decisions).

| Area | Assembled | Disassembled |
| --- | --- | --- |
| Home | Featured HSBC study and a direct link | Four links to Work, Research, Experience and Writing |
| Projects | Summary and full study | Three selectable topics with short explanations and passage links. On phones the project overview has direct topic links. |
| Reader | Study overview | Selected topic and the matching passage, including its tab. The link changes to “Reading now” while the destination heading is visible. |
| External paper | Publication and PDF controls | Three explanations, with the same published PDF as the source |
| Experience and Skills | Role or category list | The last selected row opens. Opening another row closes its sibling and updates the model. |
| Writing | Dates and linked titles | Titles with editorial previews |

The new notes live in catalogue data, outside the original documents. The verified build checks for three distinct topics per project and valid target headings. The browser test follows all 36 passage links in the 12 local studies, checks heading focus and return to overview, and exercises search, keyboard navigation, disclosure restoration and the external paper dialog. The content comparison matched the original 12 texts and links and eight diagrams. Additional checks covered 146 layout and theme states with 12,971 solid-background text samples. The lowest sampled contrast was 5.95 to 1.

The walkthrough initially froze the wall clock between frames, which made Mermaid reuse SVG IDs. Advancing the capture clock between ID requests restored all eight charts at 390 and 1440 pixels. The browser test checks distinct IDs and nonzero view boxes. The recording decoded through 900 frames at 1440 × 900 and 24 fps. The site uses the browser's own clock.

## Interaction and content

- The home page renders the project, career, results, skills, about, writing, recommendation and contact data on the server. The catalogue uses [instruments.json](../../src/content/portfolio/instruments.json) for display names, symbols and model metadata. [instruments.ts](../../src/content/portfolio/instruments.ts) joins that data to the existing project identities, links and long summaries. The numerical outcomes use the existing metric references or the original Controla and PINNs documents for the 19 backends and six benchmarks.
- The 12 local case studies still have their original routes, source documents, tables, tabs, scripts and links. The published NCISCT research has a reader and a direct PDF link. It contacts IJISET only on request. Search, category, previous, next and return links share the same selection. Readers retain independent URLs. The article index, three essays, section aliases, 404, CV and theme switch use the same presentation.
- The home model is a navigation aid. Each project has its own geometry, three part names and displacement vectors drawn from the [Higgsfield study](README.md). They illustrate concepts. They do not document client hardware. The browser builds the shapes locally using one shared WebGL context, a limited buffer cache and a Canvas fallback. The reader and catalogue remain usable when models or scripts are unavailable. Motion follows the operating system preference.
- The design review covered the 20 exclusions, hierarchy, typography, responsive layouts, focus and motion. Interface type uses Geist at 400, 500 and 600. Source prose, historical credits and existing punctuation are retained, including instances that predate the editorial exclusions.

## Failures and fixes

| Observation | Cause and correction | Evidence |
| --- | --- | --- |
| Two rows stayed open after a sequence of clicks in each of the five reference groups. | Each disclosure managed its own state and the bulk action could open every sibling. Named native disclosures now enforce one open row per group. Older browsers get a sibling check on toggle. The bulk action was removed. The new project overviews use their own sixth group. | The reference was checked again. The built site was exercised with clicks, Enter and Space, including JavaScript disabled. Other groups kept their state. |
| In the first migrated case study, computed heading colour was near white on a paper background. The reader overflowed its column. | Legacy article styles still set fixed widths, fonts and colours. The shared document boundary resets those inherited presentation rules outside protected diagrams. Theme tokens and layout now belong to the reader. | Desktop and phone checks on both themes measured at least 5.95 to 1 for sampled solid-background text. All eight diagrams rendered, including those revealed by switching tabs. |
| A fixed text button could cover the lowest visible plus control. | Its width exceeded the page margin. The page now uses an accessible up-arrow control in the desktop margin and keeps the footer return link at narrow widths. | Desktop and mobile screen review and full disclosure traversal. |
| The old build check failed on the five initial home canvases and expected a CV in the old sidebar. | The previous test encoded the retired layout. The updated checks verify the viewer inventory, part controls, symbols, route targets, named groups, unique CV and the original document and diagram safeguards. | The full verified build passes, including the six home viewers after adding the publication dialog. |

## Reference decisions

| Source consulted in the design cycle | Implementation |
| --- | --- |
| [GetLayers Process Layers](https://www.getlayers.ai/layer/process-layers) and [Blueprint Tabs](https://www.getlayers.ai/layer/blueprint-tabs) | Independent mechanisms, labels and the connection between selected parts and open rows. |
| [React Bits Tilted Card](https://reactbits.dev/components/tilted-card) | Restrict pointer movement to the illustration. Text stays stationary. |
| [Watermelon UI Blog Section Blocks](https://ui.watermelon.sh/blocks/blog) | The earlier layout review informed the paired reader columns and single-column phone order. |
| [Kokonut UI Scroll Index](https://kokonutui.com/docs/navigation/scroll-index) | Track visible headings and reveal the correct panel when jumping across tabs. |
| [Apache ECharts accessibility](https://echarts.apache.org/handbook/en/best-practices/aria/) | Keep accessible values, source labels and text equivalents beside visuals. |
| [Anime.js Timeline](https://animejs.com/documentation/timeline/) | Drive the assembly from a reversible progress value. |
| [NullMotion public/sections.mjs at eca79b14ce8ac39343d0a1e1064145da229d7fe7](https://github.com/blixvip/NullMotion/blob/eca79b14ce8ac39343d0a1e1064145da229d7fe7/public/sections.mjs) | Record the walkthrough with a separate sequence and a fixed browser clock. |

## Reproduction and verification

- `npm run build:verified` passed. The build checked portfolio data, mutation propagation, type safety, site presentation, SEO, content, redirects, the CV, project records, tabs and protected diagram definitions. `npm run check:seo:config` also passed.
- `node docs/instruments/verify.mjs` matched normalized case-study text and reference links against the design sample across 12 readers and checked eight diagrams.
- `npm run test:content:render` passed in an isolated copy. Changes to the underlying data reached the expected pages, article metadata and RSS.
- `node scripts/test-instruments.mjs` runs against the generated files with Playwright. Set `CHROMIUM_PATH` to use an installed Chromium browser. The local run used Brave on Windows. It checked the 17 canonical pages and 404 in both themes, group behaviour at 390 and 1440 pixels, keyboard use, search, filtered navigation, model controls, diagram enlargement, theme persistence and the no-script fallback.
- Additional browser checks covered widths of 320, 390, 820, 1024, 1280 and 1440 pixels, part selection, rapid reversal, dragging, rotation, the fallback renderer and reduced motion. The walkthrough decoded through all 664 frames at 1440 × 900 and 24 fps.
- The loopback preview connection timed out in this environment. Browser requests were fulfilled from the generated `dist` files. Hosting, live third-party requests, external PDF embedding, physical phones and Safari were outside the verified run. No deployment was made.
