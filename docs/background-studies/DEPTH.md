# Depth studio — second design round

Eight original background treatments rendered on the current Instruments portfolio, not a substitute hero. The earlier Field contours and Isometric space remain selectable for a direct comparison. No production implementation or deployment is selected here.

The third review pass refines Terraced grid and Spatial signal routing into stronger neutral drafting treatments. See [Spatial refinement](SPATIAL.md) for before/after comparisons and verification. The interactive Depth Studio now includes the revised versions.

## Open the preview

- [Depth-Studio.html](Depth-Studio.html) is a self-contained, interactive offline homepage: open it in a desktop browser. Choose a background in the lower-left controls, move the pointer over the page, scroll, change intensity or appearance, or pause. The original 3D instruments and catalogue are retained.
- [Depth-light.png](Depth-light.png) and [Depth-dark.png](Depth-dark.png) compare all eight in the site's existing appearances. The stills show only one moment in the animation. Individual desktop, cursor, phone and case study previews are in [depth-renders](depth-renders).
- To preview all routes, including project readers, run the local read-only server from the repository root (rebuild when the canonical site changes):

```powershell
npm run build:verified
node docs/background-studies/serve.mjs
```

Open http://127.0.0.1:4350/?collection=depth&background=terrain . The studio selection is retained when navigating across the portfolio. The offline file's case study links also target this server.

## Root cause and change

The first Field contours prototype varied similarly spaced, horizontally offset sinusoids; there was little sense of height or topology. Isometric space used a regular diamond lattice and mild parallax, which conveyed a technical surface but not actual depth. Both had limited variation in the spatial structure. The second round puts that geometry itself under animation, rather than adding decoration to the old shapes.

| Family | Treatment | Design and interaction |
| --- | --- | --- |
| Field contours | Contour terrain | Marching-squares isolines of an animated multi-peak scalar field; the pointer contributes a local deformation to the field itself. |
| Field contours | Folded field | Continuous, non-crossing bands compress and expand in a directional flow; the pointer warps their spacing. Accents travel along the folds. |
| Field contours | Vortex field | Two curling fields create areas of calm and compression, with localized pointer warp and moving accents. |
| Field contours | Resonance contours | Interference of two oscillators generates changing enclosed isolines; the pointer becomes a third input to the field. |
| Isometric space | Elastic spatial mesh | Isometric coordinate projection of a raised and lowered surface; the cursor moves the surface height, and the nearby mesh and faces follow. |
| Isometric space | Terraced grid | Extruded cells with visible top and side faces create stepped relief that rises near the pointer. |
| Isometric space | Suspended coordinate planes | Multiple projected sheets, registration marks and fine height guides separate in depth with pointer parallax. |
| Isometric space | Spatial signal routing | Raised isometric pathways carry moving accent packets and connect to a nearby node in response to the cursor. |

The field-based and projected-space renderers live in `depth.js`, behind the site UI through the existing preview canvas. They are decorative geometry, not actual measurements or simulations of the user's research. Canvas, motion lifetime, session state and the selected ink/paper surfaces remain owned by the studio. The original ten treatments are unchanged. No foreground positions, fonts, project content, production colors, or controls are replaced.

Highly structured patterns needed stronger text separation. The depth layer now attenuates geometry behind reading columns with a feathered layer using the existing paper token. The first gradient implementation created dark halos because its transparent endpoint did not retain the paper channels. Both endpoints now use the same paper RGB with differing alpha; no foreground blur or added panels. Contours reuse crossings and defer allocation where possible. Cells have visible face occlusion rather than accumulating transparent wireframe overlap. The preview remains responsive, touch-safe and keyboard-operable, and static when reduced motion is requested.

## References

These extend the original [reference ledger](README.md#references-and-decisions); no third-party code, generated imagery, or paid assets were copied or installed.

| Exact reference | Adapted principle |
| --- | --- |
| [React Bits Waves](https://reactbits.dev/backgrounds/waves), [Ripple Grid](https://reactbits.dev/backgrounds/ripple-grid) | Directional field deformation and pointer-localized motion. Implement original scalar and projection geometry rather than adopting a repeating wave shader. |
| [Kokonut UI BG-05 Topo Background](https://kokonutui.com/docs/backgrounds/topo-background), [Background Paths](https://kokonutui.com/docs/backgrounds/background-paths) | Contour line density, supporting path hierarchy and the balance between paths and content. |
| [Kokonut UI Swipe Tabs](https://kokonutui.com/docs/navigation/smooth-tab) | One live selection at a time, with a native select for accessible switching. |
| [GetLayers Backgrounds](https://www.getlayers.ai/backgrounds) | Background treatments as independent compositional layers, with the actual instruments remaining primary. |
| [Watermelon UI Hero 25](https://ui.watermelon.sh/block/hero-25), [ECharts ARIA](https://echarts.apache.org/handbook/en/best-practices/aria/) | Retain the editorial hero hierarchy and keep decorative geometry out of the accessibility tree; no false metrics. These prior-cycle references are retained. |
| [Anime.js Timeline](https://animejs.com/documentation/timeline) | One elapsed time drives the scene; the preview can pause or use reduced motion without disrupting content. |
| [NullMotion public/sections.mjs, revision eca79b14ce8ac39343d0a1e1064145da229d7fe7](https://github.com/blixvip/NullMotion/blob/eca79b14ce8ac39343d0a1e1064145da229d7fe7/public/sections.mjs) | Independent, repeatable scene descriptions on the existing preview's single clock. Retained prior verified source revision; no upstream implementation copied. |
| [Higgsfield Instruments work](../instruments/README.md) | Preserve the already constructed physical models; procedural backgrounds are a better fit for precise real-time pointer response than generated video. |

## Verify

Run `node docs/background-studies/offline.mjs --depth` and `node docs/background-studies/verify-depth.mjs` with the installed browser path in `CHROMIUM_PATH` if necessary.

The verified canonical build passed. Chromium/Brave checks compare desktop geometry and visible content to the baseline, render the eight variants in both themes and at phone width with reduced motion, capture cursor frames, sample canvas-only background contrast beneath hero text boxes, and exercise catalogue search, keyboard selection/intensity, pause, and the standalone file without external requests. Results: [depth-verification.json](depth-verification.json).

The design-guide review covers all 20 exclusions and the existing typography. No new UI copy on the site, permanent labels, badges, new visual identity, glass panels, glow/blur decoration, new typography, or scroll entrance theatrics; the only added controls are for comparing the treatments outside production. Review of physical-device GPU usage, Safari rendering and contrast across every text region is still required before production. The CPU timings in the verification are draw-submission estimates, not frame-rate or GPU measurements. The local listener starts, but loopback was unavailable from the restricted execution sandbox; tests fulfill the same decorated responses in Brave and open the portable HTML directly.

## Recommendation

Contour terrain has the best continuous background rhythm for reading; Elastic spatial mesh has the clearest relationship to the current engineering models and the strongest pointer-dependent change. Terraced grid is a more architectural alternative. These three deserve the next refinement; the other five intentionally explore more distinctive movement or geometry at the cost of additional attention.
