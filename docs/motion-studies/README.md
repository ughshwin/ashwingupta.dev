# Portfolio motion studies

Open any HTML file directly in a browser. Each includes its own Geist font, CSS, graphics, content and controls. External links open the existing site, paper or public profile. No server, microphone, audio playback, tracking or package installation is needed for these samples.

[Watch the comparison](Motion-studies.mp4) or [compare the phone views](Mobile.png). The silent recording condenses the interactions into 26 seconds. The HTML files use the full timing and support direct manipulation.

| Direction | First interaction | What to try in Selected work |
| --- | --- | --- |
| [Voiceprint](Voiceprint.html) · [Desktop](Voiceprint.png) | Select a call stage. The continuous waveform becomes discrete units and then separates into streams. | Switch from threaded handling to async workers. A filled row represents 20 sessions. The outlined row shows the range above 140. |
| [Exploded view](Exploded.html) · [Desktop](Exploded.png) | Assemble or separate the three layers of a conceptual model of controla. | Follow one request from classification to scoring and dispatch. |
| [Heat field](Heatfield.html) · [Desktop](Heatfield.png) | Drag the time control. Shorter waves smooth out faster than broader ones. | Vary the load applied to a cantilever and watch the free end move while the fixed end stays level. |

## Recommendation

Lead with Voiceprint if the first audience is hiring for production AI. The first graphic names a system Ashwin worked on, and the first interaction in the case study makes the engineering decision measurable. The strongest visual for a systems portfolio is the exploded assembly, but a chip on the homepage can suggest hardware design. Keep it inside the controla story with the software stages visible. The landscape works best as a distinctive entry into scientific ML.

The existing [homepage](../../src/components/static/PortfolioHome.astro) puts the six featured stories after biography, experience and results. The older [entrance](https://github.com/ughshwin/ashwingupta.dev/blob/aabf407d851df20d1d3ff0e60f67d4022c20d593/src/components/Entrance.astro) and [backdrop](https://github.com/ughshwin/ashwingupta.dev/blob/aabf407d851df20d1d3ff0e60f67d4022c20d593/src/app/components/AIBackground.tsx) spend motion on an introductory choice and orbiting particles. The studies move one project into the opening view and keep its explanation adjacent to its controls. Every visitor can scroll immediately or use View work. The long page has a section index, independent disclosures and an Expand all control for the six featured entries.

## Content and scope

The editorial source is the local [portfolio catalogue](../../src/content/portfolio/) at main revision `a3b0686c4dd2c7f7c50d5eba8bbac6914fe7b6b2`, resolved through [the data module](../../scripts/portfolio-data.mjs). The comparison branch is `origin/dev` at `aabf407d851df20d1d3ff0e60f67d4022c20d593`. The studies are independent snapshots in docs. Nothing here changes Astro routes, assets, themes, site dependencies or hosting.

Each version carries 13 project and research entries, 47 results across seven areas, eight employment and education entries, biography, principles, awards, five recommendations, seven stack categories, three article links and contact channels. New hero copy, shortened titles, reordered stories, edited labels and one marked quotation excerpt illustrate the hierarchy. The full recommendation is linked. Detailed articles and case studies remain on the portfolio. Kaggle counts are the recorded values in the catalogue.

- [Featured narratives](../../src/content/portfolio/featured.json) and [project metrics](../../src/content/portfolio/projects.json) supply the HSBC comparison of 20 and 140–160 sessions per VM, the 7× capacity figure, 1,600+ concurrent sessions at peak and under two seconds from speech to screen. Savings are projections. The waveform is illustrative and contains no customer audio or traces.
- The same narratives and [impact data](../../src/content/portfolio/impact.json) supply controla's 19 backends, seven modalities and six scoring dimensions. The drawing represents routing software. Its physical parts have no hardware specification.
- The PINNs story describes six benchmarks across fluid, structural and thermal problems. The landscape dampens higher spatial frequencies faster. The beam uses a normalized cubic profile for a fixed-end cantilever with a tip load. These figures illustrate concepts and do not report model output.

## Implementation references

Consulted on 23 December 2026. These are public pattern references. All drawing, interaction and timing code in the samples is original. No external scene assets, premium sources or third-party animation runtimes are included. The local Geist Latin variable font includes its license in each document.

| Reference | Decision |
| --- | --- |
| [Watermelon UI block catalogue](https://ui.watermelon.sh/blocks), Hero Section Blocks and Blog Section Blocks | Separate the opening visual and action from long article-length reading. Use a single column for narrower screens. The individual Hero 26 preview was unavailable. |
| [React Bits, Tilted Card](https://reactbits.dev/components/tilted-card) | Keep pointer feedback local to the voice illustration. Keep typography and article surfaces steady. |
| [Kokonut UI, NV-03 Swipe Tabs](https://kokonutui.com/docs/navigation/smooth-tab) | A moving underline reinforces the selected stage. Native pressed buttons also work by keyboard. |
| [Apache ECharts, Web Accessibility and Chart Labels](https://echarts.apache.org/handbook/en/best-practices/aria/) | State the units, values and comparison in text. Use outlines to distinguish the upper end of the range. |
| [Anime.js, Timeline](https://animejs.com/documentation/timeline/) | Scope playback and seeking to the drawing. The native animation clock stops when the illustration leaves the viewport. |
| [GetLayers, Process Layers](https://www.getlayers.ai/layer/process-layers) and [Blueprint Tabs](https://www.getlayers.ai/layer/blueprint-tabs) | Use physical separation to explain logical stages, and tie control selection to both drawing and explanation. The three plates are original SVG geometry. |
| [NullMotion, public/sections.mjs at eca79b14ce8ac39343d0a1e1064145da229d7fe7](https://github.com/blixvip/NullMotion/blob/eca79b14ce8ac39343d0a1e1064145da229d7fe7/public/sections.mjs) | The planSections and beatStarts functions informed the separation of timing from drawing. Voiceprint uses one clock with boundaries at 0, 4, 8 and 12 seconds. Assembly runs for 1.15 seconds and reverses from its current position. The heat field covers 12 seconds with direct seeking. |

## Review and verification

The initial waveform extended into the navigation because its amplitude was unbounded relative to the cover. The renderer now limits the excursion and reserves text space. SVG labels initially scaled down with the whole assembly on phones. The label size now responds to viewport width. A gradient ID also collided with the home anchor. The gradient has its own name and the verification checks unique IDs.

- `npm run check:data` passed, including the catalogue mutation tests. The samples do not affect shipped output. No production rebuild or deployment was performed.
- Playwright with Brave Chromium 159 on Windows checked widths of 320, 360, 390, 500, 760, 761, 800, 950, 1024, 1280, 1440 and 1920 CSS pixels. The default and expanded layouts had no detected horizontal page overflow. Visual review included 390, 800 and 1440 pixel opening views and 1280 pixel project views.
- Checked keyboard selection, focus, menu dismissal with Escape, jump links, all project IDs, expand and collapse, stage seeking, pausing and replay, interrupted assembly, slider endpoints and reduced motion. With JavaScript disabled, headings, navigation, disclosures and case-study links still work. Canvas illustrations require JavaScript.
- Reviewed the 20 design exclusions against the sample UI. Upright Geist headings, visible text at first paint, native scrolling, one primary action, visible selection and text equivalents are shared. Regular body and secondary text on the solid reading surfaces exceed 4.5 to 1 contrast. Physical device testing, a full assistive technology audit and Safari testing remain outside this preview.
- Matched portfolio destinations to the existing build. Some remote pages and downloads could not be fetched by the preview environment. Check live availability before shipping. The recording decoded through all 624 frames at 1280 × 800 and 24 fps.
