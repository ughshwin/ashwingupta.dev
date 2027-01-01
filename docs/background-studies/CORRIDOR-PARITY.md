# Open corridor - matched light and dark perception

The accepted dark corridor at 70% is the reference. The owner found the companion light surface too white and the floating dust barely visible. The [prior light render](corridor-parity-renders/before-light.png) and [prior dark render](corridor-parity-renders/before-dark.png) reproduce the issue. The source is the light surface token `#f6f5ef`, lower particle alpha (0.54/0.71 versus 0.65/0.88 on dark) and the absent bright-particle halo. Identical opacity across backgrounds would not guarantee perceptual parity.

## Owning changes

- `studio.css` scopes `--paper:#e5e6e4`, `--wash:#dcdfdc`, and `--line:#bfc2bd` to the light corridor in screen media. `studio.js` applies the study selector before reading the CSS palette, ensuring the canvas and existing site chrome share the same surface token on first render and mode switching. The separately inked sections retain their existing dark tokens. The original theme and all other studies are unaffected. `--muted:#353934` restores mobile body-copy contrast against the stronger dust and greyer surface without bringing back a colored mask.
- `space.js` increases only the light corridor's line multiplier from 1.17 to 1.45 and tunes the ordinary/bright dust multipliers to 0.885/1.12. The 1.45 multiplier modifies the existing fine drafting rule weight; the master intensity remains locked at 70%. Bright particles receive a low-opacity graphite halo with the same radius as the dark reference, alpha multiplier 0.145. Geometry, particle count, particle IDs, camera, motion and localized blur are unchanged; dark output is unchanged.

## Measured contrast

`measure-corridor-parity.mjs` rasterizes the actual grid and dust separately onto the actual CSS surface in Chromium at 1280x820 and 390x844, four deterministic camera positions per viewport. CIELAB L* is a perceptual lightness scale from 0 (black) to 100 (white). RMS grid difference uses all grid-layer pixels; particle contrast is median peak absolute difference in L* from the background across the same 381 ordinary and 124 bright particles (opacity >=0.20, in-frame). Bright particle energy sums absolute L* deviation across each particle's projected halo footprint, then takes the median. These are decorative contrast proxies, not WCAG text contrast or a guarantee of equal subjective appearance. Theme-independent geometry and exact dark metrics are asserted.

| Metric | Dark reference | Previous light | Matched light | Gap from dark |
| --- | ---: | ---: | ---: | ---: |
| Surface L* | 8.48 | 96.46 | 91.17 | Complementary lightness within 0.35 points |
| Grid RMS delta L* | 3.23 | 2.82 | 3.27 | +1.24% |
| Grid 95th percentile delta L* (marked pixels) | 9.70 | 8.50 | 9.71 | +0.10% |
| Ordinary particle median peak delta L* | 23.57 | 15.01 | 23.29 | -1.19% |
| Bright particle median peak delta L* | 38.57 | 23.26 | 38.42 | -0.39% |
| Bright particle energy (summed delta L*) | 197.59 | 84.20 | 210.20 | +6.38% |

A separate composited screenshot test verifies actual foreground contrast, native scrolling, theme switching, mode isolation, reduced motion, pause, mobile layout, and standalone search. Hero desktop body copy: 7.92:1 dark, 7.15:1 light; mobile body copy: 5.16:1 dark, 5.08:1 light. See `corridor-parity-renders/verification.json`, `before.json` and `after.json`. The final preview has no new content, layout, dependency, or copied asset. The unchanged [corridor reference ledger](CORRIDOR.md#reference-and-review) covers GetLayers Backgrounds and 3D scenes, React Bits Grid Distortion, Kokonut UI Topo Background, Watermelon UI Hero 25, ECharts ARIA, Anime.js Timeline, and NullMotion `public/sections.mjs` revision `eca79b14ce8ac39343d0a1e1064145da229d7fe7`. No new pattern was adopted. Geist, all 20 design exclusions, reduced motion, readability, and the existing review checklist were reviewed for this adjustment. No shipped output was changed. Physical-device and other-browser results remain unverified.

## Preview

- http://127.0.0.1:4350/?background=dual-space&intensity=70&controls=0
- [Open-Corridor.html](Open-Corridor.html)
- [Matched dark and light](Corridor-Parity.png), [light before/after](Corridor-Parity-light.png).

Run `node docs/background-studies/test-space.mjs`, `node docs/background-studies/measure-corridor-parity.mjs`, and `node docs/background-studies/verify-corridor-70.mjs --parity`. The `before.json` is the pre-change result, so do not overwrite it by re-recording the final revision as the baseline.

The approved preview has now been promoted into the production site. See [production migration](../whole-site/CORRIDOR-MIGRATION.md). The standalone HTML remains the historical approved design sample; normal local preview routes render the production component without studio injection.
