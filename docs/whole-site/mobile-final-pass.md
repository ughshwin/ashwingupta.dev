# Mobile rendering final pass — 2027-01-01

## Reproduction and owning causes

Rendered the production `dist` output in Chromium/Brave, before editing, at 390 × 844, using overlapping viewport screenshots down every document. The hero kept the desktop cover minimum height but switched to block layout: its content began 44 CSS px after the cover's start and ended 128 px before the cover's end. On case studies the 900 × 390 drawing was squeezed to approximately 348 × 151 CSS px: a 15 px drawing label became about 5.8 px. The controls remained wrapping rows, with shorter touch targets and uneven groups. The issue was shared composition and illustration sizing, not isolated HSBC content. On the process dashboard, phase disclosures measured approximately 30 px high. The paper dialog initially focused its return control, showing an outline on entry. The previous suite validated content, route geometry, and the presence of diagram state changes, but not balanced mobile composition or the actual on-page canvas aspect ratio.

## Owning changes

- `src/styles/instruments.css`: at phone widths use native flex centering for the cover with balanced vertical padding and space between the introduction and interactive assembly. On short phones the cover expands naturally rather than clipping. Maintain the original desktop layout and typography roles. Give reading columns intentional gutters, title/body spacing, full-width grouped controls (48 px), 44 px header targets and enlargement links, 48 px study index entries, and 64 px phase disclosure targets. Use two aligned comparison columns where space permits, rather than unrelated stacked values. Keep article text comfortably measured, preserving native details, semantic links, and all sourced content.
- `src/lib/instruments/workbench-compact.js` and `workbench-render.js`: original state-aware 360 × 300 inline compositions for all 14 projects. Their source state and metrics remain the canonical workbench contract. For HSBC retain its original compute-board rendering; give the selected stage a readable phone-sized annotation. For other studies reorganize diagrams to suit a portrait column. Preserve the 900 × 390 scene and its text equivalents in the existing enlargement dialog; all eight protected supporting diagrams remain unchanged. Select the compact scene only inside the phone figure, not the enlarged inspection view.
- `src/lib/instruments/workbench.js`: include both painted dimensions and dialog mode in draw invalidation. A browser regression revealed identical Azure live inventory and document scenes; the compact renderer now explicitly highlights the two stages separately.
- `src/lib/instruments/viewer.js`: increase the fit of assembled group previews only at phone width; expanded states and desktop unchanged.
- `src/lib/instruments/site.js`: focus the noninteractive paper opening landmark, with no focus rectangle on that programmatic reading target; controls retain keyboard-visible focus.

## References and design review

This is a responsive revision of existing native patterns, not adoption of new third-party components. The approved reference review in [design-reference.md](../design-reference.md) supplied the following precise principles: GetLayers [Process Layers](https://www.getlayers.ai/layer/process-layers) (preserve physical composition) and [Blueprint Tabs](https://www.getlayers.ai/layer/blueprint-tabs) (selection changes the explanatory view); Watermelon UI [Blog Section 1](https://ui.watermelon.sh/block/blog-1) (content/visual hierarchy); [ECharts accessibility](https://echarts.apache.org/handbook/en/best-practices/aria/) (honest data and text equivalents); Kokonut UI [navigation components](https://kokonutui.com/docs/navigation) (clear selected states), React Bits [Source Stack](https://reactbits.dev/micro/source-stack) (inspectable supporting material), and the existing Anime.js [Timeline](https://animejs.com/documentation/timeline) and NullMotion [draft timing guide](https://github.com/blixvip/NullMotion/blob/main/docs/drafts.md) review (one authoritative state, interruptible movement). No source code, work, premium assets, styles, runtime or new dependency from those references was imported. Existing canvas scene/state owners serve that behavior directly.

Checked the guide's twenty exclusions against the changes; no new filler, decorative badges, glow, animated status, arbitrary claims, card grid, scroll fade, new typeface, or library/theme substitution. No project content, published evidence, illustrations' desktop rendering, or routing was removed. Phone drawings that use illustrative data preserve the original qualification. Existing zoom and keyboard alternatives remain usable.

## Render verification

- 390 × 844: 193 overlapping viewport screens per theme (386 total). Includes all 19 canonical routes (13 standalone project studies, homepage, article index, four articles), paper modal (14th study), 404, and eight shared homepage section aliases. Screen sheets visually reviewed; specific changed screens rechecked at actual viewport size. The eight aliases are views of the same homepage, not eight separate layouts. Legacy preview/review URLs redirect rather than have separate renderings.
- First-screen review and responsive assertions across all 29 surfaces at 320 × 568, 320 × 844, 430 × 844, 768 × 900 and 1280 × 900. The full scroll capture is at 390 × 844; narrower and tablet/desktop checks include viewport geometry and existing interaction suites. No horizontal overflow, clipped text candidates, runtime errors or undersized visible main buttons/disclosures at the measured phone sizes. Backing-store and display aspect verified for all 14 workbenches. The hero at 390 × 844 has 66 px above and 66 px below (previously 44/128); at 320 × 568 the composition flows beyond a single viewport with balanced 32 px padding.
- All 55 combinations of workbench control choices captured and visually checked on a 390 px portrait display. Fix the skill graph paths to connect node boundaries instead of crossing their labels; all three revised states visually confirmed.
- `npm run test:release:browser`, `test:diagram:browser` (48 diagram opens/closes), `test:url-pinning:browser`, `test:study:browser` (14 readers in both themes/widths), `test:home:browser`, `test:layers:browser`, `test:workbenches:browser` (all 14 on both desktop and phone), `test:impact:browser`, `test:consistency:browser`, `test:typography:browser` (160 rendered checks, intended updated phone gutter), `test:corridor:browser` and `node scripts/test-instruments.mjs` passed. Existing reduced-motion, CPU-throttled handoff and no-JS checks passed. `npm run build:verified` passed, including the original protected static diagram/content baselines and the mobile hash revision chain.

## Reproduce

After building, set CHROMIUM_PATH to a locally available Chromium-compatible browser if Playwright's bundled browser is unavailable. Run:

```sh
npm run audit:mobile -- final 390 dark full
npm run audit:mobile -- final 390 light full
npm run audit:mobile -- final 320 dark top
npm run audit:mobile -- final 430 dark top
npm run audit:mobile -- final 768 dark top
npm run audit:mobile -- final 1280 dark top
npm run audit:mobile -- states 390 dark states
```

Set `AUDIT_HEIGHT=568` for the short-phone pass. Screenshots, contact sheets, and per-route measurements are generated locally in `playground/mobile-audit/` (ignored, not shipped). The audit checks overflow, suspect clipping, hero balance and touch dimensions, and compact versus wide backing-store ratio. The optional states mode captures all combinations of workbench choices. Browser emulation is not physical iOS/Android device verification. No deployment was performed.
