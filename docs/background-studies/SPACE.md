# Horizon variations — diamond field, open corridor, spatial tunnel

The accepted one-point Horizon projection remains the camera reference. The owner requested the earlier isometric line treatment, particles styled after the deployed dev branch, and three experiments: a floor, floor plus ceiling, and four surrounding surfaces. The baseline Horizon remains available for comparison.

The Open corridor has subsequently been refined into the [isometric graph-paper corridor](CORRIDOR.md), with the original line weights and finer indexed subdivisions at 60%. The three-variant comparison sheet below shows the earlier iteration.

## Preview

| Variant | Portable HTML | Live preview |
| --- | --- | --- |
| Diamond field | [Diamond-Field.html](Diamond-Field.html) | http://127.0.0.1:4350/?background=diamond-space&controls=0 |
| Open corridor | [Open-Corridor.html](Open-Corridor.html) | http://127.0.0.1:4350/?background=dual-space&controls=0 |
| Spatial tunnel | [Spatial-Tunnel.html](Spatial-Tunnel.html) | http://127.0.0.1:4350/?background=enclosed-space&controls=0 |

The three portable files default to their own treatment, with studio controls for comparison and intensity. Use `node docs/background-studies/serve.mjs` for the complete local routes. [Dark comparison](Space-dark.png), [light comparison](Space-light.png), [individual renders and verification](space-renders).

## Implementation

`space.js` shares Horizon's camera, scroll easing, pointer response and document-space reading masks. It projects two indexed diagonal families onto horizontal or vertical planes in a common 3D coordinate system. On the enclosed tunnel, continuous perimeter coordinates maintain cell geometry across seams; occasional transverse registration rules and restrained corner rails communicate travel direction. Sparse diamond intersection nodes preserve the drafting language without the prior wireframe boxes. Each plane fades into the centre and uses the site's neutral ink; no orange or additional foreground effects. Both floor and ceiling are genuine world surfaces, not mirrored 2D backgrounds. Particles have stable world-space slab identities and distance-aware projection, opacity, size, entry/exit fades and subtle pointer displacement; native scroll drives Z travel in every variant.

The local `origin/dev` commit `aabf407d851df20d1d3ff0e60f67d4022c20d593` reported successful [Vercel status](https://vercel.com/spice14s-projects/portfolio/FamCDMJVGBc6aXiTTy8XRMsCkLS4). Its [AIBackground.tsx](https://github.com/ughshwin/ashwingupta.dev/blob/aabf407d851df20d1d3ff0e60f67d4022c20d593/src/app/components/AIBackground.tsx) uses 75 bouncing particles and 600 dust motes at desktop, 40 and 80 at phone width, with near/far size and opacity, slow breeze paths, sprite halos, and pointer repulsion. This preview adapts the two-scale dust behavior to the accepted 3D camera instead of copying the complete, much denser dev network; the live deployment itself could not be inspected because the browser connection dropped. Default rendered particle counts at 1280×820 are approximately 93–111 before visibility masks (42–58 at 390×844), with bounds proportional to viewport area and depth, rather than reproducing all 675 desktop dust/particle elements or network nodes.

The prior [Horizon reference ledger](HORIZON.md#references-and-review), including React Bits Grid Distortion, GetLayers Backgrounds/3D scenes, Kokonut UI Topo Background, Watermelon UI Hero 25, ECharts ARIA, Anime.js Timeline and NullMotion `public/sections.mjs` at `eca79b14ce8ac39343d0a1e1064145da229d7fe7`, remains applicable. The owner's existing isometric and dev implementation are the direct geometry and particle references; no third-party code or assets were added. Current typography, foreground content, existing theme tokens, controls and motion/accessibility requirements stay intact. Review the 20 exclusions: the only new elements are decorative background geometry and dust, with no page copy, badges, filters over content, scroll hijacking or content opacity animation. Reduced motion is static; manual pause freezes the frame.

## Verification

`node docs/background-studies/test-space.mjs` exercises five viewport sizes and forward travel, stable identities, perimeter closure, particle bounds and finite projected wireframes. `node docs/background-studies/verify-space.mjs` tests the current built portfolio across the three treatments, both themes, phone widths, 2560×1600, scrolling and standalone file navigation, pause, search, unchanged content/layout, sampled hero contrast and reduced motion. This is a preview-only change; no production source or deployment has changed. Live preview server behavior, Safari, physical-device GPU performance and exhaustive contrast remain separate checks.
