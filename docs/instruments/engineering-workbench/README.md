# Engineering workbench preview

Open [Engineering-Instruments.html](Engineering-Instruments.html) directly in a browser. Its font, styles, diagrams and interaction logic are embedded. No server is required. The external case-study links require a network connection.

## Why this approach

The existing common assembly interaction exposes components and attached numbers, but disassembly or rotation does not necessarily explain a decision, constraint or causal relationship. This study replaces that generic interaction with three project-specific mechanisms. In HSBC, switch architecture and trace the pipeline; in Controla, change the modality and VRAM constraint to see a route or an explicit queue; in ScholarOS, select or compare claims while preserving their source bindings. All visuals are original illustrations. Documented case metrics are explicitly separated from illustrative fixtures; this is not live telemetry or an implementation of the actual systems.

## References

The [development guidelines](../../development-guidelines.md) and [design reference](../../design-reference.md) take precedence. The visual layer is deliberately a standalone study rather than an alteration of the production catalogue:

- [GetLayers Process Layers](https://www.getlayers.ai/layer/process-layers) and [Blueprint Tabs](https://www.getlayers.ai/layer/blueprint-tabs): architecture selection and synchronized explanation, without using their assets.
- [React Bits Tilted Card](https://reactbits.dev/components/tilted-card) and [Watermelon UI blog blocks](https://ui.watermelon.sh/blocks/blog): the prior documented reference review informed media/content grouping; drag and tilt were deliberately omitted.
- [Kokonut UI Swipe Tabs](https://kokonutui.com/docs/navigation/smooth-tab): native focusable selection controls with visible selected states, not imported components.
- [Apache ECharts ARIA guide](https://echarts.apache.org/handbook/en/best-practices/aria/): visible text equivalents of canvas labels, real units, and non-colour state indicators.
- [Anime.js Timeline](https://animejs.com/documentation/timeline) and [NullMotion draft format](https://github.com/blixvip/NullMotion/blob/main/docs/drafts.md), [draft engine](https://github.com/blixvip/NullMotion/blob/main/public/drafts.mjs): state-driven progression. No timing runtime imported and no motion required to interpret the final state. React Bits, Watermelon and NullMotion were not accessible during the live recheck; their project guide's 2026-12-23 review remains the reference, not a claim of verifying a new revision.
- The standalone corridor painter copies the current working-tree `src/lib/instruments/corridor/geometry.js` and `particle-paint.js` without changing production: source SHA-256 respectively `F674141CE35262186C6399193C30A2C44E9D1736D1B1E0731EC7161134958D36` and `18B56D22DF5A0C1163A792E6D1749191F31D5BADD9AA86967F91889849F635CB`. The source is a working-tree revision, not committed code. The preview's background is static except on scrolling, resizing and theme changes, not a replacement for the site's animation.

## Verification

Run `node docs/instruments/engineering-workbench/build-preview.mjs`, then `node docs/instruments/engineering-workbench/verify.mjs`. The latter opens the self-contained HTML with Brave (override using PREVIEW_BROWSER), exercises original/refactored HSBC architectures and stage selection, Controla's eligible and queue cases, ScholarOS claim and conflict modes, light/dark and both 1440px/390px viewports. It checks canvas changes, no page-level horizontal overflow, and browser errors, and saves actual PNG screenshots. The illustration scales down on mobile; all key details remain readable in the accompanying HTML.

No production source, portfolio data, or deployment was modified by this study. The production build is not required until the prototype is approved and migrated.
