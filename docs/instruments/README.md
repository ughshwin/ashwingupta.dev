# Instruments

[Instruments.html](Instruments.html) runs as one file in a browser. [Instruments.mp4](Instruments.mp4) shows the interactions in 43 seconds. [Collection.png](Collection.png) and [Exploded.png](Exploded.png) compare the shapes and the moving parts. [Studies.png](Studies.png), [Reader.png](Reader.png) and [Phone.png](Phone.png) show the list and readers at desktop and phone sizes.

## Try the readers

Open Work and hover or focus a row to preview it. On a phone tap a row to open its study. Drag an object to turn it. Select a named component to separate the assembly and highlight that part. The slider controls how far the parts move. The primary navigation and catalogue work independently of the models.

Use In this study to go directly to an original heading, including a heading inside a different tab. Try the Before and After panels in Conversational Analytics, or Foundation and Enterprise Framework in PINNs. Enlarge any of the eight architecture diagrams and use Escape to dismiss it. Left and right step between the filtered projects when a slider or select is not active. Escape closes the reader.

## What changed

The [previous study](../assembly/README.md) reused two basic housings. It separated every project along the vertical axis and drew different top covers. That made a routing decision, an engineering test and an article look alike. The original reader also rendered short project records instead of the full page bodies. The new reader uses an independent object definition for each project and imports the complete rendered case content.

The microphone separates from its yoke and stand. The switch exposes its internals and disconnects its leads. The cantilever rig releases its test load. The searchable index has a sliding file drawer. The car separates its cabin, body and wheels. These physical models are visual analogies. They do not claim to represent equipment deployed by any client.

The [private Higgsfield scene](https://higgsfield.ai/3d-jutsu/83954a65-7d57-4c84-b3ac-654f08dc4957) contains 13 editable groups using procedural Blender geometry. Revision 3 corrects the viewing angles of the book and question sheet. The live WebGL version uses the same dimensioned parts, colours and transforms, plus camera measurements from that scene. It constructs the geometry locally and adds rotation, hit testing and reversible motion. The Blender checkpoint render could not be downloaded from its storage host on this computer. Camera bounds were verified in Higgsfield and the images and movie here are browser renders. An alternate Canvas renderer draws the project geometry when WebGL is unavailable.

## Content

The study uses the rendered documents from [work](../../src/pages/work/) and [research](../../src/pages/research/) and their [content records](../../src/content/portfolio/documents/). All eight work pages and four research pages keep their headings, text, metrics, tables, tabs and references. Return navigation points to the local catalogue. The portfolio's bundled Mermaid renderer converted six flowcharts and two sequence diagrams to inline SVG. The NCISCT item links to a [four-page published paper](https://ijiset.com/conference/NCISCT-2022/IJISET-NCISCT-220520.pdf). Its reader loads the original on request and offers a direct link for browsers without inline PDF support. This item and external destinations require a connection. There is no separate local case page for the paper.

The file is a design snapshot. No production page, external publication or portfolio content record changed. The typed case text takes precedence over editorial exclusions when preserving the author's original words. The new interface uses Geist and follows the typography, motion, control and layout review in the [design reference](../design-reference.md).

## Design references

This continues the [Assembly reference review](../assembly/README.md). No third-party component runtime was added.

| Reference | Decision |
| --- | --- |
| [GetLayers Process Layers](https://www.getlayers.ai/layer/process-layers) and [Blueprint Tabs](https://www.getlayers.ai/layer/blueprint-tabs) | Relate the selected part to a physical mechanism with its own direction of travel. |
| [React Bits Tilted Card](https://reactbits.dev/components/tilted-card) | Limit drag to the project image and keep type stationary. |
| [Watermelon UI Blog Section Blocks](https://ui.watermelon.sh/blocks/blog) | Pair an illustration and long document at wide sizes, then put the title first on phones. The prior review informed this layout. |
| [Kokonut UI Scroll Index](https://kokonutui.com/docs/navigation/scroll-index) | Track the current heading and select a destination across tabs. |
| [Apache ECharts accessibility](https://echarts.apache.org/handbook/en/best-practices/aria/) | Preserve text values and comparison labels when the table becomes a phone list. |
| [Anime.js Timeline](https://animejs.com/documentation/timeline/) | Drive different part paths from one reversible progress value per object. |
| [NullMotion public/sections.mjs at eca79b14ce8ac39343d0a1e1064145da229d7fe7](https://github.com/blixvip/NullMotion/blob/eca79b14ce8ac39343d0a1e1064145da229d7fe7/public/sections.mjs) | Separate the walkthrough timing plan from the component renderer and advance it at a fixed frame rate. |

## Checks

Run `node docs/instruments/verify.mjs` from the repository root with a current Astro build. It compares normalized source text, references, figure counts and navigation targets. The check treats a diagram and its source program as corresponding figures, and checks for rendered nodes or actors. It does not establish pixel equivalence.

- All 12 local document comparisons passed. All 13 entries opened and closed at 13 widths from 320 to 1920 CSS pixels. The browser tests covered the mobile header order, all 39 part selections at 390 and 1440, filters, empty results, focus return, diagram expansion, controls, keyboard navigation, motion reversal and reduced motion.
- Rendering caught an inverted bounding box that made the new objects too small to see. Correcting the bounds restored the fitted camera. Nested diagram titles initially overlapped connection lines. The revised layout gives titles space and offsets them from central connectors. Per-diagram marker IDs prevent the two sequence charts sharing marker definitions.
- In Brave Chromium on Windows, the lowest contrast was 5.95 to 1 for 30 sampled text regions in both forced dark mode and a simulated dark body override. A solid-background check covered 1,025 text instances per run. All 13 readers also opened without JavaScript. A separate test disabled WebGL and checked the Canvas fallback.
- `npm run check:data` and `npm run check:seo:config` passed. The walkthrough decoded through all 1,032 frames at 1440 by 884 and 24 fps. Physical phones, Safari, screen readers and inline PDF behaviour on the target device remain unverified.
