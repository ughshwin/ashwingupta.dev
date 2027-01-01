# Spatial background refinement

Feedback on the second design round selected Terraced grid and Spatial signal routing: the orange in the background competed with the instrument/control accent and the linework lacked visibility on paper. The old build's still frames reproduced both problems on the hero at 1280 × 820. The two requested treatments are revised in place in Depth Studio; the other six and the canonical portfolio remain unchanged.

## Preview

- [Depth-Studio.html](Depth-Studio.html): self-contained homepage with the revised interactive treatments. Select Terraced grid or Spatial signal routing. Move the pointer across the open canvas and try the intensity control. Theme switching and reduced motion remain supported.
- [Spatial-light.png](Spatial-light.png) and [Spatial-dark.png](Spatial-dark.png): before/after comparisons. The four previous renders are retained in [spatial-renders](spatial-renders), alongside the revised stills, pointer frames, mobile frames, and representative case reader.
- For all routes, run `node docs/background-studies/serve.mjs` and open either http://127.0.0.1:4350/?collection=depth&background=voxel-relief or http://127.0.0.1:4350/?collection=depth&background=routing-space .

## Cause and implementation

The original spatial renderers inherited the shared action accent directly. Their lattice was also drawn primarily at 0.7px with 7.5–14% opacity, over an already low-contrast line token. Voxel edges were mostly 0.82px and only 19–23% opaque. Routing used 1.15px lines at 30% opacity. The combination made geometry indistinct on the light surface, even when the intensity slider was at its default. The earlier contrast test only verified the foreground rather than the visual separation of the pattern.

In `depth.js`, both architectural modes now derive their entire canvas palette from the existing ink and paper semantic roles, not the action accent. Their shared drafting lattice uses 1.05px minor and 1.35px major rules with more ink; raised cells have thicker, graded faces and edges, sufficient elevation, and a continuous local cursor lift. The routed paths distinguish their base bed, raised conductor, terminals, and active packets by stroke width, height, and neutral value. Packet tails continue around corners instead of disappearing at joints. The active branch selects a destination on the underlying lattice. Dark and mobile surfaces use a slightly reduced default amount rather than simply reusing the stronger paper setting.

The studio palette is still owned by `studio.js`; the canonical colors are unchanged. The existing paper-toned feathering behind reading columns is slightly stronger for dense case/catalogue columns in these two modes so that the heavier architecture does not reduce editorial legibility. Backgrounds only; no foreground recoloring, added graphics, dependencies, or production changes.

## Reference continuity

This is a refinement of existing patterns, not a new reference-derived design. The exact references and revision used in the earlier background development are in [the Depth ledger](DEPTH.md#references) and [the original seven-source ledger](README.md#references-and-decisions). Retained principles: [GetLayers Backgrounds](https://www.getlayers.ai/backgrounds) for independently composable layers; [React Bits Grid Distortion](https://www.reactbits.dev/backgrounds/grid-distortion) for localized field response; [Kokonut UI BG-05 Topo Background](https://kokonutui.com/docs/backgrounds/topo-background) for line hierarchy; [Anime.js Timeline](https://animejs.com/documentation/timeline) and [NullMotion public/sections.mjs at eca79b14ce8ac39343d0a1e1064145da229d7fe7](https://github.com/blixvip/NullMotion/blob/eca79b14ce8ac39343d0a1e1064145da229d7fe7/public/sections.mjs) for independently inspectable scene timing. Watermelon UI Hero 25 and ECharts ARIA remain in the previous ledger for foreground priority and decorative semantics. No third-party source or assets reused. No new motion or media runtime.

## Verification evidence

The archived [before.json](spatial-renders/before.json) and [after.json](spatial-renders/after.json) are from the real preview canvas at the same viewport, reduced-motion state and default intensity. The new test measures mean absolute 8-bit luminance difference from the paper color over the right-hand hero region, and the percentage of samples at least 22 levels from paper. This is a relative background visibility measure (not WCAG contrast or frame rate).

| Appearance | Treatment | Mean difference before → after | Strong pixels before → after |
| --- | --- | ---: | ---: |
| Light | Terraced grid | 3.262 → 14.194 | 2.775% → 17.231% |
| Light | Spatial signal routing | 0.886 → 3.469 | 0.874% → 5.284% |
| Dark | Terraced grid | 3.892 → 12.098 | 3.365% → 16.254% |
| Dark | Spatial signal routing | 1.022 → 2.956 | 1.249% → 3.159% |

No pixels in the sampled revised canvas deviated from the theme's paper-to-ink color axis beyond the four-channel-value rounding tolerance. The test also checks active-pointer frames for chromatic drift and sampled hero text contrast; the still-state minimum remains 6.25:1. This only verifies the tested regions and frames, not every possible composition.

Re-run with `node docs/background-studies/verify-spatial.mjs`, setting `CHROMIUM_PATH` to an installed Chromium browser if necessary. The old measurements are retained; do not re-run `--before` on the revised renderer. The script exercises 1280 × 820 and 390 × 844, both appearances, reduced motion, animated pointer frames and a representative case reader. The baseline contained the actual earlier renderer. Verification uses the current built site with the same decorated responses in Brave. The complete Depth verifier additionally exercises all eight alternatives, keyboard controls, geometry/content parity, and the portable HTML.

Design review: no new website text, foreground badges, gradients/glows, generic cards, status indicators, typography or section fades. Native scrolling, pointer and controls are retained. Physical phone, Safari, device-level performance and full-page contrast profiling remain prerequisites for production integration.
