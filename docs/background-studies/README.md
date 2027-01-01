# Background studio

The current Instruments layout is the reference, not a recreated mockup. Ten original live backgrounds are applied to the built website without changing its layout, project models, copy, or routes. This is a design study, not a production release.

The follow-up [Depth studio](DEPTH.md) develops Field contours and Isometric space into eight new, independently interactive treatments. [Open the portable Depth-Studio.html](Depth-Studio.html).

The original Isometric space has since been refined in [the isometric motion study](ISOMETRIC.md), with corner coverage, two-plane parallax, native-scroll easing and local node interactions. Open [Isometric-Studio.html](Isometric-Studio.html) to start directly on the refined lattice.

The newest [Horizon space study](HORIZON.md) follows the owner's one-point perspective reference, with a visible horizon and actual Z-axis camera travel on scroll. [Horizon-Studio.html](Horizon-Studio.html) opens it directly; the previous ten treatments remain available.

The [three spatial variants](SPACE.md) inherit that camera and add a diamond-pattern floor, floor and ceiling, or a continuous four-surface tunnel, with moderate 3D particles. Open [Diamond-Field.html](Diamond-Field.html), [Open-Corridor.html](Open-Corridor.html), or [Spatial-Tunnel.html](Spatial-Tunnel.html) directly.

## Preview

- Open [Background-Studio.html](Background-Studio.html) in a browser for a portable, interactive copy of the current homepage. It includes the original 3D models, disclosure controls and catalogue search. Select a treatment in the bottom-left studio; move the pointer, scroll, switch theme, change intensity, pause, or collapse the studio. No external assets are requested. Live Kaggle counts stay at the build's recorded values. Case-study links point to the local preview server described below.
- [Backgrounds-light.png](Backgrounds-light.png) and [Backgrounds-dark.png](Backgrounds-dark.png) are the desktop comparison sheets. Individual 1280×820 renders and representative phone, inked section and case study renders are in [renders](renders).
- Preview the whole portfolio, including case-study routes and section navigation, by running:

```powershell
npm run build:verified
node docs/background-studies/serve.mjs
```

Open http://127.0.0.1:4350/?background=diamond-space . Select any of the fourteen backgrounds, or Original background for the baseline. Your choice persists for the session as you navigate between articles and studies. No choice is made for production.

## Design treatments

| Treatment | Inner behavior |
| --- | --- |
| Floating particles | Varied-depth drifting motes and bounded cursor repulsion. |
| Living blueprint | Minor and major technical lines, registration crosses and a localized lattice displacement. |
| Packet mesh | Drifting connected nodes and moving accent packets. |
| Field contours | Offset wave contours shift around the pointer. |
| Vector currents | Short directional marks turn in a smoothly changing flow field. |
| Orbital mechanics | Rotated ellipses, reference crosses and independently moving satellites. |
| Circuit routing | Orthogonal traces, endpoints and traversing signals. |
| Signal traces | Three parallel traces per band with slowly changing phases. |
| Isometric space | Projected diamond lattice with short depth markers and pointer parallax. |
| Horizon space | One-point perspective floor; forward and backward travel driven by native scroll. |
| Exploded drafting planes | Offset technical sheets, corner registration crosses and small perspective shifts. |

The recommendation is **Living blueprint** as a site-wide default. **Packet mesh** makes the connection to inference and systems especially explicit, but could compete with dense case-study diagrams. **Isometric space** complements the physical models. The remaining treatments offer alternate visual directions without changing the site identity. These are geometric analogies, not visualizations of measured data.

## Reproduction, owner and design constraints

The original verified homepage has a flat `--paper` canvas, with an opaque main surface and opaque inked sections. The existing explanatory models are active but the page surface is stationary. The old dev branch's [AIBackground.tsx](https://github.com/ughshwin/ashwingupta.dev/blob/aabf407d851df20d1d3ff0e60f67d4022c20d593/src/app/components/AIBackground.tsx) includes particles, connection edges, cursor repulsion, packet motion and an entrance assembly lifecycle. Reusing its black full-screen fill would override the current paper and ink surfaces.

The preview layer owns only the canvas treatment. It uses the current shared `--paper`, `--strong` and `--accent` roles, clips the drawing into the existing inked section boundaries, and leaves the navigation and all controls on their original surfaces. It is behind content, never intercepts the mouse, does not hide or move content, and has no new dependencies. One bounded-DPR 2D canvas renders at about 30 frames per second at most; motion stops while hidden, explicitly paused, or under reduced motion. Touch does not trigger cursor effects. The local preview server decorates responses and sends noindex headers; it doesn't modify the build output.

## References and decisions

All render algorithms are original; no third-party component or image source was copied, installed or extracted. The following references were consulted for this study or retained from the verified previous design cycle when a source was inaccessible.

| Reference | Decision |
| --- | --- |
| [React Bits Dot Grid](https://www.reactbits.dev/backgrounds/dot-grid), [Particles](https://www.reactbits.dev/backgrounds/particles), [Grid Distortion](https://www.reactbits.dev/backgrounds/grid-distortion) | Local field displacement, pointer response and independent particle movement. No full image distortion or glow. |
| [Watermelon UI Hero 25](https://ui.watermelon.sh/block/hero-25), with the existing [blog section composition](https://ui.watermelon.sh/blocks/blog) documented in the prior Instruments study | Reviewed the separation of hero hierarchy and supporting visual effects; keep the actual hero layout instead of adopting its entrance or glass controls. |
| [Kokonut UI Swipe Tabs](https://kokonutui.com/docs/navigation/smooth-tab) | One selected treatment at a time. Use a native select plus previous/next buttons for the studio rather than add a navigation runtime. |
| [Apache ECharts ARIA guidance](https://echarts.apache.org/handbook/en/best-practices/aria/) | Background paths are decorative and must not impersonate quantitative evidence; hide the canvas from assistive technology and leave actual metrics intact. |
| [Anime.js Timeline](https://animejs.com/documentation/timeline) | Use one authoritative elapsed time for geometry, independent of selection and rendering frequency. No animation library needed. |
| [GetLayers Backgrounds catalog](https://www.getlayers.ai/backgrounds), [Docs](https://www.getlayers.ai/docs), [Blueprint Tabs](https://www.getlayers.ai/layer/blueprint-tabs), [Terms](https://www.getlayers.ai/terms-of-use) | Design composable background layers beneath the original editorial layout. Use drafting marks as a technical visual language. No gated prompt or premium asset accessed. |
| [NullMotion README](https://github.com/blixvip/NullMotion/blob/main/README.md), prior cycle's verified [public/sections.mjs at eca79b14ce8ac39343d0a1e1064145da229d7fe7](https://github.com/blixvip/NullMotion/blob/eca79b14ce8ac39343d0a1e1064145da229d7fe7/public/sections.mjs) | Independent scene descriptions and a single elapsed time; support repeatable, paused comparison frames. The current direct drafts and sections URLs were inaccessible; no source was copied. |
| [Higgsfield Instruments scene](https://higgsfield.ai/3d-jutsu/83954a65-7d57-4c84-b3ac-654f08dc4957), documented in the [Instruments study](../instruments/README.md), and the connected 3D model catalog (read-only review of Auto, Meshy and Tripo models) | Preserve its existing dimensioned physical models as the focus. Generated background video or another competing 3D scene would be expensive and less responsive; procedural Canvas is more appropriate. No new paid generation was submitted. |

## Verification

- `npm run build:verified` passed on the unchanged canonical build (data, Vibe Check, types, SEO, content and shared presentation checks).
- `verify.mjs` loads the exact same decorated build responses in installed Brave via Playwright, since loopback requests timed out inside the execution sandbox. It compares all ten treatments at 1280×820 in both themes against the original homepage's visible text and hero dimensions, checks all ten at 390×844, previews an inked section and the HSBC reader, and tests pointer/time movement, pause, keyboard, intensity, baseline, persistence and reduced motion.
- `verify-offline.mjs` checks the portable file directly in a browser, all ten switches, the retained models and search, and local case route links. The initial file:// catalogue links resolved to the disk root and its live metrics attempted a Kaggle request; the portable export now normalizes case links for the HTTP preview and retains recorded counts without that request.
- The 20 exclusions were reviewed against **new studio UI and backgrounds**: no new portfolio copy, palettes from a template, cards, decorative badges, heading changes, status pulses, blur glows, scroll fades or dithering. Native select/button controls have labels, visible focus, touch-safe hit areas and a motion pause. All original typography and source content are unchanged. Screens reviewed in both themes; no layout overflow detected.
- The preview remains an experiment. Full WCAG contrast sampling of every patterned text pixel and GPU/CPU profiling on physical devices have not yet been completed, nor has Safari or physical phone testing. These remain required before adding a selected background to production. The local listener started successfully but the sandbox could not connect to loopback; the read-only response path was verified in Chromium and the standalone file opens without a server.

To repeat: rebuild, run `node docs/background-studies/offline.mjs`, set `CHROMIUM_PATH` to an installed browser if needed, then run `node docs/background-studies/verify.mjs` and `node docs/background-studies/verify-offline.mjs`.
