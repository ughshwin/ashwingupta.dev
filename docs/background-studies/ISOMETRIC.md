# Isometric space — interaction and scroll refinement

The selected original isometric lattice remains a lightweight architectural backdrop. This revision adds depth and feedback without changing the portfolio layout or replacing the lattice with terraces or signal routing. It is still a preview. The existing foreground accent remains reserved for the site's models and actions.

The next revision adds a perspective-projected Z dimension, documented in [Perspective depth](PERSPECTIVE.md). Depth Studio defaults to 90% perspective; select 0% Z depth to experience this earlier parallel-projection revision.

## Preview

- Open [Isometric-Studio.html](Isometric-Studio.html) directly in a desktop browser (standalone current homepage, defaulting to Isometric space).
- Full route preview: run `node docs/background-studies/serve.mjs` and open http://127.0.0.1:4350/?background=lattice .
- [Light comparison](Isometric-light.png) and [dark comparison](Isometric-dark.png) show the old and new grids plus a pointer-response frame. Additional desktop, mobile, inked section, 2560 × 1600, scroll and case frames are in [isometric-renders](isometric-renders).

## Reproduction and root cause

The original lower-right gap was not intentional fading. The two diagonal families shared a row-index interval derived from viewport height and an allowance only on the lower index. For the negatively sloping family, right-edge intercepts require higher row indices as width increases. Recording the actual original renderer's stroke endpoints at 1280 × 820 found a 393.87px gap on the right edge rather than its 86px pitch. At 2560 × 1600 it was 1014.27px, and at 3440 × 1440 the family could miss the whole right edge. Archived evidence: [before.json](isometric-renders/before.json), [light frame](isometric-renders/before-light.png), [dark frame](isometric-renders/before-dark.png). The original reproduction generated these before editing; do not overwrite the archived before files.

The old scroll lifecycle wrote raw `scrollY` on each scroll event, repainted on a cap of about 30 FPS, and wrapped the grid phase every cell. Although ordinary lines are periodic, the major-line cadence and hashed node identity were not periodic at one cell, causing visible changes at wrap boundaries. The scroll handler also did layout reads for sections and reading columns before the next paint. These were confirmed sources of discontinuity and redundant work; actual device frame pacing can also depend on the foreground WebGL scenes and browser.

## Owning changes

The isolated original `isometric.js` renderer derives both diagonal ranges independently from the viewport corners, including overscan. Line and node identities are indexed in unwrapped world coordinates. Nodes are placed at the exact intersections of those families, rather than using viewport-relative identities.

Two planes now have different spacing, scroll rates, and cursor parallax. The near plane moves by 0.30px per native scroll pixel and the far plane by 0.105px. Pointer horizontal travel on the near plane is 78px across the full normalized range (the old renderer used 14px), and the far plane travels 24px. Vertical range is also increased. The neutral far plane is intentionally sparse and faint to preserve the clean drafting appearance.

Hovering nearby intersections adds smooth, distance-weighted short line reinforcement, lifts registration diamonds upward and lets the posts settle as the pointer leaves. Scroll velocity adds a small amount of temporary lift to the ambient posts. These are decorative micro-interactions, not measured data, click effects or additional controls.

`studio.js` owns the single animation clock. This lightweight mode now paints on animation frames at the browser's available refresh cadence; the heavier modes retain the original cap. Its scroll camera follows the native scroll position with an elapsed-time exponential filter. Native wheel/touch/keyboard scrolling is not intercepted, delayed or replaced. The isometric renderer caches ordinary section and reading-column bounds in document coordinates; only sticky reading panes need live rectangles. Change or resize notifications invalidate the cache, and scroll no longer forces a full layout scan in this mode. The readings are still clipped to the original section surfaces. Stronger neutral lines exposed a contrast issue in the hero description, so the existing paper-toned reading-zone attenuation is reused selectively, rather than changing text or obscuring the whole background. Manual pause holds the current frame; reduced motion uses a static, unshifted plane.

## References and design review

This is a refinement of the approved earlier pattern, not a new external design. See the [original study's reference ledger](README.md#references-and-decisions) and [depth ledger](DEPTH.md#references) for all seven references and the Higgsfield instrument work. Specific retained behavior: [React Bits Grid Distortion](https://www.reactbits.dev/backgrounds/grid-distortion) for localized pointer response; [GetLayers Backgrounds](https://www.getlayers.ai/backgrounds) for independent visual layers under primary content; [Kokonut UI BG-05 Topo Background](https://kokonutui.com/docs/backgrounds/topo-background) for restrained line hierarchy; [Anime.js Timeline](https://animejs.com/documentation/timeline) and [NullMotion public/sections.mjs at eca79b14ce8ac39343d0a1e1064145da229d7fe7](https://github.com/blixvip/NullMotion/blob/eca79b14ce8ac39343d0a1e1064145da229d7fe7/public/sections.mjs) for authoritative elapsed time and frame inspection. [Watermelon UI Hero 25](https://ui.watermelon.sh/block/hero-25) and [ECharts ARIA](https://echarts.apache.org/handbook/en/best-practices/aria/) were retained for foreground hierarchy and decorative semantics. No third-party source, assets, scroll runtime or additional animation library reused.

The existing 20-exclusion audit and Geist typography remain intact: no new portfolio copy, badges, glows, cursor replacements, scroll-controlled content opacity, decorative accent borders, or new components. Pointer events go through to the site; the canvas is nonsemantic and motion can be paused or disabled.

## Verification

- `node docs/background-studies/test-isometric.mjs`: 2,688 edge-coverage checks on eight viewport sizes (390px through 5120px), both planes, both diagonal families, several scroll offsets and three pointer offsets. Maximum vertical near-plane gap 86px at desktop or 66px at phone. Forty shared rule identities retained across the old phase boundary. Equal scroll-filter outcomes at 30, 60, 120 and 165Hz; fixed-time pointer response and neutral color checked.
- `node docs/background-studies/verify-isometric.mjs` with `CHROMIUM_PATH` set to the installed browser if required: real portfolio at 1280 × 820 and 390 × 844 in both themes, 2560 × 1600 light, case reader, native wheel scroll, unchanged original hero bounds and text, reduced motion, pause, depth collection switching, and offline homepage search with no external requests. The sampled lowest hero text contrast in the focused desktop checks was 5.68:1. Screens and results: [verification.json](isometric-renders/verification.json).
- Shared runtime regressions passed: `verify.mjs`, `verify-offline.mjs`, and `verify-depth.mjs` re-rendered all ten original treatments and eight depth treatments in both themes and at mobile width, including the standalone studios. No page errors or reported layout/content changes.
- In software-rendered Brave, a 540px native wheel scroll recorded median full-canvas paint-submission intervals of 16.7ms light and 21.6ms dark. These timings are observations from the test environment, not physical-display frame-rate guarantees. The user’s high-refresh laptop, Safari, physical phones and exhaustive all-text contrast tests remain unverified.
- The canonical site source and build remain unchanged. This is a read-only preview using the built portfolio, with the standalone HTML verified independently of a server.
