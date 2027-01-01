# Isometric space — perspective depth

The owner asked for the isometric background to appear to extend farther into the display, not merely move more quickly or become more opaque. The previous rendering was still orthographic: the pitch and orientation of a cell remained constant regardless of screen location. Its two independently translated layers and upright node stems suggested depth, but provided no foreshortening or vanishing points. The earlier captured [light](isometric-renders/after-light.png) and [dark](isometric-renders/after-dark.png) renders remain available as evidence and the renderer is retained at **0% Z depth**.

## Compare

- [Isometric-Studio.html](Isometric-Studio.html) defaults to Isometric space. Set **Z depth** to 0% for the earlier parallel projection, 90% for the revised default or 100% for maximum recession. **Intensity** still independently controls line visibility. Move the pointer across a cell and scroll normally.
- [Perspective-light.png](Perspective-light.png) and [Perspective-dark.png](Perspective-dark.png) compare the previous grid, the new one, and a pointer frame. [perspective-renders](perspective-renders) contains individual desktop, mobile, inked section, case and 2560 × 1600 renders, including the maximum-depth frame.
- Local whole-site preview: `node docs/background-studies/serve.mjs`, then http://127.0.0.1:4350/?background=lattice&perspective=90 .

## Geometry and interaction

`perspective.js` projects points with a camera-space denominator that varies along a tilted plane: `D = z - tilt*(y-cy)/h`. The image coordinates are `cx+(x-cx)/D` and `cy+(y-cy)/D`. The projective transformation makes the two indexed line families converge toward their vanishing points, and a shared world pitch appears approximately **6.77 times larger at the near bottom than at the distant top** of the 1280 × 820 viewport at 90% depth. The horizon stays outside the overscanned canvas even at extreme pointer positions and short aspect ratios. The two depth planes retain their neutral theme ink; the far grid is less prominent and scales with camera distance.

Ambient registration points now extend away along the projected Z direction. Sparse open depth bays have matching wireframe corners joined by depth rails; on pointer proximity, their rear face recedes smoothly and becomes smaller. There are no solid terrace faces, accent colors, glows, images or simulation claims. The existing reading-zone attenuation protects the editorial hierarchy. Camera motion retains the elapsed-time scroll filter, native page scrolling, pause, reduced motion and the document-space layout cache. Cells too distant for visible node details are not enumerated, while the indexed lattice remains full coverage.

The preview studio owns the new Z-depth control. It is shown only for Isometric space. The value is keyboard adjustable, session-persisted and reflected in the preview query (0–100). Zero selects the exact prior renderer. The inline standalone export includes both algorithms; other preview studies do not inherit the perspective transform.

## Verification

- `node docs/background-studies/test-isometric.mjs` continues to check the earlier parallel projection and scroll filter.
- `node docs/background-studies/test-perspective.mjs`: 2,160 coverage cases with 4,320 corner inverse/forward round trips and 105,597 indexed line checks over nine aspect ratios, five scroll offsets, three pointer positions and four depth amounts. Confirms no missing diagonal family, finite endpoints, 6.77× projected pitch difference, recession toward the camera center, neutral draws, and fixed-time pointer geometry.
- `node docs/background-studies/verify-isometric.mjs --perspective`: actual built homepage at desktop and phone size, both themes, 2560 × 1600, case reader, native scrolling, unchanged hero geometry and content, keyboard depth control at 0%/100%, pause and reduced motion, collection switching, and standalone file search without external requests. See [verification.json](perspective-renders/verification.json).
- The complete original/depth studio regressions (`verify.mjs`, `verify-offline.mjs`, `verify-depth.mjs`) also passed; the new control did not alter the other treatments' layout or content.
- Sampled desktop hero text contrast remained at least 5.75:1. While scrolling in software-rendered Brave, recorded median full-canvas paint-submission intervals were 18.3ms in light and 18.2ms in dark. Not an end-to-end GPU or physical-display measurement; Safari, physical phone and high-refresh testing remain open.

## Reference and review

This extends the existing background pattern, retaining [ISOMETRIC's exact reference ledger](ISOMETRIC.md#references-and-design-review) and the [Depth ledger](DEPTH.md#references). Specifically, the design guide's [MDN perspective](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/perspective) and [translateZ](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/transform-function/translateZ) references describe the depth behavior now implemented in the original Canvas projection, rather than introducing 3D CSS or another rendering dependency. GetLayers [Backgrounds](https://www.getlayers.ai/backgrounds) and [3D scenes](https://www.getlayers.ai/3d-scenes) remain compositional references, with the existing React Bits, Watermelon UI, Kokonut UI, ECharts, Anime.js and NullMotion (exact prior file/revision documented in the preceding ledger) references retained for the already established interaction, typography and timing patterns. No new third-party source, media or runtime has been adopted.

All 20 design exclusions were checked against the new layer and preview-only control. The site content, foreground 3D models, type, navigation and layout remain untouched; decorative canvas remains inaccessible to pointer and assistive technology. This is a design preview only, not a production migration.
