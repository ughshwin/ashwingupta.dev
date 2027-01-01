# Product performance audit — 29 December 2026

**Verdict: FAIL for CPU-only / low-end laptop smoothness.** The release artifact passes the earlier structural release verifier, but cannot be called performance-ready across the requested hardware envelope. This is an audit, not a performance implementation. The approved visual design, content, navigation and parked stats API are unchanged.

## Methodology and reproducibility

- Candidate: existing `dist/` production build, 26 HTML documents, 5,657,653 bytes total emitted, 383,421 bytes emitted JavaScript. `node scripts/verify-release.mjs` passed. Attempting a fresh `npm run build:verified` encountered Windows `EPERM` renaming `.astro/content-assets.mjs.tmp`; this audit uses the last successfully built artifact, not a purported fresh build.
- Browser: Brave/Chromium 159, Windows, Intel Core Ultra 9 275HX (24 logical CPUs), 31 GB RAM. Representative accelerated run is a high-end host baseline, **not** a low-end device result.
- Primary constrained profile: 1280×800 CSS px, DPR 1, light theme; CDP 4× CPU slowdown with GPU compositing, accelerated Canvas, WebGL and GPU raster disabled. SystemInfo confirms software execution. Chromium software WebGL (ANGLE SwiftShader) was also tested separately.
- Loopback HTTP with gzip, normal cache, CSP headers. Cold independent browser contexts. Vercel analytics/Speed Insights endpoint scripts are stubbed, so their CDN delivery and execution costs are excluded. CDP CPU throttling is diagnostic, not a physical hardware equivalent. No claims about production TTFB, real-world Core Web Vitals, battery drain or thermals.
- Frames count `requestAnimationFrame` intervals (not presented FPS); idle and programmatic scrolling capture responsiveness, with very few samples in slow windows. Values are illustrative single-run lab measurements, not population percentiles. Main-thread utilization is CDP TaskDuration divided by measured elapsed time. Trace durations are inclusive and may overlap; do not add them together.
- All sitemap pages, eight legacy section-alias documents and a missing route are tested. Local alias fixtures serve their emitted HTML; production may rewrite those paths to `/`. Component tests exercise representative states, not every possible combination or animation state; browser trace samples do not certify all possible user actions or combinations.
- Re-run with `node scripts/audit-performance.mjs routes`, `components`, `network`, `memory`, `layout`, `foreground`, `surfaces`, `remaining`, or `all`. Optional `CHROMIUM_PATH` overrides the local Chromium executable. Raw JSON captures exact browser flags, route payload, DOM and canvas geometry, long tasks, rAF intervals (component/newer harness runs), resource timings, diagnostic traces and errors. No production requests are generated.

## 1. All route baseline (4× CPU, native software renderer)

Each row is a separate cold navigation, then idle and scroll windows. LCP is local initial sample, **not** field LCP. Scroll maximum long task in ms. CLS is largest initial non-input shift session. Canonical pages are the first 17; legacy aliases and the 404 follow.

| Route | Local LCP (ms) | Initial CLS | Idle rAF/s | Scroll rAF/s | Longest sampled scroll task (ms) | DOM elements (static) | HTML gzip KiB |
|---|---:|---:|---:|---:|---:|---:|---:|
| `/` | 476 | 0.105 | 2.73 | 1.97 | 646 | 1,979 | 34.7 |
| `/articles` | 436 | 0.007 | 2.65 | 2.17 | 534 | 153 | 9.1 |
| `/articles/the-layer-nobody-talks-about` | 484 | 0.007 | 2.57 | 2.90 | 372 | 187 | 14.1 |
| `/articles/the-space-between-stars` | 444 | 0.007 | 2.69 | 2.93 | 419 | 240 | 18.3 |
| `/articles/what-it-takes-to-leave-a-system-alone` | 492 | 0.007 | 3.10 | 3.29 | 372 | 214 | 14.6 |
| `/research/controla` | 448 | 0.100 | 3.53 | 2.95 | 403 | 228 | 15.1 |
| `/research/physclip` | 460 | 0.070 | 3.05 | 2.86 | 406 | 179 | 12.9 |
| `/research/pinns` | 400 | 0.061 | 3.16 | 2.81 | 407 | 242 | 16.1 |
| `/research/scholaros` | 508 | 0.076 | 2.77 | 2.14 | 479 | 209 | 13.5 |
| `/work/agent-control` | 404 | 0.084 | 2.95 | 2.77 | 402 | 181 | 12.2 |
| `/work/ashwingupta-dev` | 520 | 0.080 | 3.00 | 2.50 | 425 | 225 | 14.0 |
| `/work/azure-infra-docs` | 608 | 0.080 | 2.34 | 2.89 | 436 | 193 | 12.7 |
| `/work/here-app` | 384 | 0.060 | 2.47 | 3.24 | 386 | 213 | 13.2 |
| `/work/hsbc` | 468 | 0.078 | 2.90 | 2.43 | 439 | 1,712 | 44.0 |
| `/work/pageindexollama` | 448 | 0.070 | 3.38 | 2.82 | 442 | 185 | 12.8 |
| `/work/process-dashboard` | 532 | 0.073 | 2.90 | 2.86 | 401 | 292 | 14.2 |
| `/work/skill-recommendation-engine` | 468 | 0.078 | 3.21 | 2.73 | 424 | 194 | 12.8 |
| `/about` | 536 | 0.002 | 2.69 | 2.28 | 551 | 1,979 | 34.8 |
| `/impact` | 484 | 0.105 | 3.33 | 2.57 | 564 | 1,979 | 34.8 |
| `/stack` | 576 | 0.105 | 1.45 | 1.26 | 897 | 1,979 | 34.8 |
| `/experience` | 508 | 0.000 | 3.16 | 2.65 | 396 | 1,979 | 34.8 |
| `/recommendations` | 520 | 0.105 | 2.90 | 2.86 | 558 | 1,979 | 34.8 |
| `/featured` | 712 | 0.340 | 3.10 | 2.57 | 418 | 1,979 | 34.8 |
| `/projects` | 416 | 0.340 | 3.20 | 2.69 | 442 | 1,979 | 34.8 |
| `/contact` | 468 | 0.105 | 1.56 | 1.58 | 719 | 1,979 | 34.8 |
| `/audit-missing-route` | 324 | 0.007 | 3.24 | 3.29 | 349 | 72 | 2.7 |

Median idle 2.92 rAF/s; median scrolling 2.75 rAF/s. Median main-thread occupancy 99.94% idle and 99.94% while scrolling. All pages miss even a 30 FPS target; text-only articles and 404 are affected. `/stack` and `/contact` are especially bad. CLS on `/`, `/impact`, `/stack`, `/recommendations`, `/contact` is over 0.1; `/projects` and `/featured` are 0.34.

### Control profiles

| Route / mode | Idle rAF/s | Scroll rAF/s | Idle main thread | Scroll main thread | Local LCP (ms) |
|---|---:|---:|---:|---:|---:|
| `/` / normal | 60.01 | 60.00 | 15.52% | 61.04% | 1620 |
| `/work/hsbc` / normal | 59.99 | 59.99 | 14.61% | 48.81% | 284 |
| `/articles/the-layer-nobody-talks-about` / normal | 59.99 | 60.00 | 15.29% | 28.23% | 148 |
| `/` / software-swiftshader | 3.05 | 3.12 | 99.93% | 99.94% | 660 |

The accelerated host reaches refresh rate; the same build collapses in software even with software WebGL available. The GPU baseline therefore hides a systemic fallback defect, rather than proving that the site is lean.

## 2. Causal isolation: background renderer

Matched homepage diagnostic (4× CPU, 1280×800 software renderer). Each variant separately loaded. Paused uses the existing stored background preference; no-blur turns off corridor and read-nav backdrop filter; no-corridor intercepts only the corridor client module. These are test interventions, not proposed changes to product appearance.

| Variant | Idle rAF/s | Scroll rAF/s | Idle main-thread | Scroll main-thread | Largest traced commit (ms) |
|---|---:|---:|---:|---:|---:|
| full | 3.31 | 2.42 | 99.93% | 99.88% | 495.97 |
| paused | 60.00 | 2.97 | 29.29% | 97.99% | 436.13 |
| no-blur | 3.14 | 2.75 | 99.97% | 99.98% | 368.29 |
| no-corridor | 60.00 | 57.34 | 14.67% | 64.67% | 46.55 |

**Root cause:** the persistent canvas/compositor workload. In the full diagnostic idle phase, main-thread utilization is 99.93%, yet recorded ScriptDuration is only 54 ms in 3,136 ms. Trace commit events peak at hundreds of milliseconds; JavaScript micro-optimizations cannot resolve this alone. Pause restores idle but not scroll because a paused background still repaints on scroll. Blur removal reduces some raster work but does not restore responsiveness. Removing the renderer changes idle from 3.31 to 60 callback/s and scroll from 2.42 to 57.34; hence there is a viable fast path without sacrificing foreground content.

The two fixed canvases at 1280×800 have 2,048,000 pixels combined, approximately 7.81 MiB combined for one RGBA buffer per surface (not browser process memory, not counting extra backing buffers). At 60 updates/s that's 122.88M pixels/s before rasterization, compositing, blur or foreground canvases. Actual DPR caps of 1.5 desktop and 1.25 mobile adjust that cost quadratically. Both surfaces redraw even when geometry is stationary.

## 3. Element-by-element audit and prioritized remediation

Measured signals and source-level findings are distinguished below. The target is preserve the current design and narrative, not strip the site down to a generic portfolio. The stats API stays parked. Astro has `prefetchAll: false` and hover-only default prefetch, which is appropriate; do not enable speculative viewport prefetch for dozens of projects. Existing reduced-motion and visibility handling and shared WebGL context/cache are also good design decisions to preserve.

| Priority | Element / subsystem | Finding | Required change / acceptance |
|---|---|---|---|
| P0 | Fixed corridor grid (`src/lib/instruments/corridor/site.js:117–190`) | Measured root cause. Every ambient tick fills and re-renders grid including region variants, even when camera is stationary. | Split geometry, background and particle dirtiness; cache projected grid/gradients and static surfaces; redraw grid only on meaningful camera/theme/resize changes. Do not force a full viewport canvas upload on every particle frame. |
| P0 | Particle motion / parallax (`corridor/site.js`, particle modules) | Full-screen second surface cleared and repainted; world geometry recomputed. No device-adaptive frame budget. | Cap background dust cadence to 24–30 Hz or lower by measured capacity; use low-res backing layer when needed, preserve sharp center sprite; freeze decorative motion on sustained missed frames. Keep section/pointer responsiveness ahead of ambience. |
| P0 | Software rendering / pause | 2.42 rAF/s while full scroll; paused still 2.97. SwiftShader is no remedy. | Adaptive quality based on measured frame pacing, not user agent or WebGL existence. Low tier should use cached/static original corridor with no per-scroll full canvas redraw; use CSS transform of cached geometry or precomputed slices where possible. Respect reduced motion and pause, provide explicit user override. |
| P1 | Reading blur, theme boundaries, sticky read nav | Blur-only isolation failed to recover frame rate, but trace raster work dropped; costly overlapping backdrop filters, gradient masks, repeated grid rendering for palette regions. | Cache feathered masks; use inexpensive static soft tint/blur in software tier; cull first, batch geometry reads; preserve light/dark contrast and invisible fade edges. Avoid repeated geometry projection for palette clips. |
| P1 | Geometry / region measurement (`corridor/site.js:43–116`) | Source: invalidation already caches non-sticky document-space bounds; the costly invalidation path includes repeated geometry/style reads and nested deduplication, and scroll still recalculates live sticky bounds and masks. | Preserve existing document-space caching, narrow invalidation triggers, replace nested deduplication with ancestor lookup, batch live sticky measurements, cull before object creation, and keep visible-zone-only particle tests. |
| P1 | Global route pinning + study index (`section-pins.js`) | CLS for root and aliases fails recommended threshold; schedule uses rAF and ResizeObserver with repeated rect lookups. Source attribution below identifies hero viewer/header/catalog geometry changes. | Reserve intrinsic layout dimensions and ensure direct aliases initially position before paint where feasible. Preserve URL pinning/back/forward and search/deep link behavior. |
| P1 | Analytics and Speed Insights (`InstrumentsLayout.astro:90`, `src/app/SiteAnalytics.tsx`) | Sole React island imports React hydration bundle for two telemetry integrations. 212,836-byte emitted client runtime. | Replace with Astro-native integration exports after verifying package support. Keep both platform metrics; no unnecessary React island/hydration on static pages. |
| P1 | Parked metrics (`src/lib/instruments/site.js:199`, `metrics.ts`) | 33,610-byte emitted stats chunk (~11.8 KiB gzip), unconditionally dynamically imported for home even with live metrics parked. | Gate import and network activity behind actual live feature configuration; retain static honest labels and contact links; no API work now. |
| P1 | Canvas workbenches (`workbench.js`, `workbench-render.js:12–13,37`) | Source: eager init, duplicate render on selection, every draw resets dimensions and paints blurred shadow; up to DPR 3. Closed dialogs/offscreen widgets are not prevented from drawing. | Lazy init based on visibility or explicit open; resize only when dimensions change; cap DPR by tier; cache static board and dirty regions; draw once per state; preserve all 13 project controls. |
| P1 | Foreground viewer (`viewer.js:64–105,155,217`, geometry cache) | Shared WebGL renderer, visible-only lifecycle, fallback Canvas 2D; no permanent per-viewer idle animation. However synchronous readback/picking and label DOM reads/writes can block; software fallback restricts rotate/picking. | Keep shared context and caching; batch label geometry reads/writes; avoid synchronous readback where possible; use static fallback render once per state and native part selection controls in no-WebGL mode. |
| P1 | Home project catalog/search (`site.js:105–192`) | Source: unthrottled input scans rows, rewrites anchors, triggers potentially redundant workbench renders. Home 1,979 static elements. | Coalesce search/filter to one scheduled update and only changed rows/links; leave actual navigation immediate. Measure input-to-paint with populated results. |
| P1 | Layout stability (root/aliases, case studies) | Initial local CLS root 0.105; `/projects` and `/featured` 0.340. | Eliminate unexpected post-paint repositioning; reserve font/icon/media dimensions; test cold deep-link aliases and both themes, while retaining canonical paths. |
| P2 | Awards marquee / recommendations | Awards code already observes visibility, focus, hover and reduced motion; repeated logo list and JS scrollLeft animation can add work when visible. | Keep marquee; reduce cadence or freeze on low rendering tier, avoid eager duplicates; no offscreen updates. Recommendation blocks remain static. |
| P2 | Native disclosure groups, tables, article body, links | Most content static; 43 home details and 8–13 SVG diagrams in major areas. Text article still slow with corridor enabled, so simplify neither text nor tables to chase this issue. | Keep native controls and semantic content; selectively contain long below-fold panels with reserved dimensions if profiling warrants, without breaking section pinning or browser find. |
| P2 | HSBC SVG and zoom dialogs | 1,712 static elements and 243,054 bytes HTML (45,105 gzip), largest route. Inline diagrams can be expensive to raster and repeated hidden content costs DOM/style. | Do not remove diagram detail; retain static accessible SVG; only mount zoom affordance when needed, cache reused imagery, measure opening each of 8 diagrams. |
| P2 | Fonts / CSS | Primary Geist 29,400-byte WOFF2; preload appropriateness good, old fonts present as emitted inventory; stylesheet shared across readers and portfolio. | Preserve approved typography. Verify unused font assets/imports and split only genuinely route-specific CSS; avoid font-induced shifts with matching fallback metrics. Dark model contrast/brightness and sticky nav backdrop filters should be individually profiled before changing. |
| P2 | Asset hygiene / logos | Large raster logos, portrait and unused review assets in emitted dist. Total build size is not initial transfer. PDF/OG only on demand; do not downsample proof assets blindly. | Size actual browser-requested logos to display+DPR; use efficient lossless WebP/SVG when authorized; preserve crisp logos. Audit emitted but unreferenced artifacts and avoid eager offscreen logos. |
| P1 | Router / state cleanup | After 16 transitions + forced GC, CDP documents increase 9→25, nodes 3,850→27,062, listeners 308→1,405 while JS heap and live background count stabilize. Retention warning; exact retainer unproven. | Profile detached-document retainers; distinguish browser/router cache vs app-owned retention; fix unbounded retention, cancel RAF/observers, preserve one background instance. |
| P3 | Cache, transport and server metrics | Loopback audit establishes local behavior, not live CDN compression/cache or real-user INP. | Test deployed preview cache-control, Brotli/gzip, repeat visits and genuine telemetry; maintain no live stats API dependency. |

### Rendering-quality ladder (implementation design)

1. **Full:** same visual geometry/palettes, cache the settled grid; render particles at a lower cadence than foreground input; update camera and blur only on dirty state. Preserve native acceleration if available.
2. **Balanced:** use lower backing resolution and density for moving background layers, cache palette variants and precompose feathering. Scroll and pointer move update a cheap cached representation; never block foreground interaction to keep decorative particles smooth.
3. **Low-power / reduced motion:** retain a crisp static corridor plus still particles (no opaque boxes, no ambient loop). No full-surface repaint on each scroll; use cached composition and lightweight theme changes. Foreground controls and all content remain usable, with accessible part selection and no requirement for WebGL. Apply reduced-motion preference immediately.
4. **Adaptation:** start with a cheap first frame; sample pacing during real interaction and adjust quality with hysteresis rather than unreliable GPU/UA guesses. Offer explicit user control. Suspend in hidden tabs, stop entirely after static settling, and resume only on visibility or invalidation. Never repeatedly upgrade/downgrade during an interaction.

Moving JavaScript into a worker by itself is not the P0 fix: the isolation and trace show the full-surface raster/compositor commits dominate. OffscreenCanvas may be considered only after eliminating needless canvas uploads and validating real-browser support and memory costs.

## 4. Initial payload & asset inventory

Normal accelerated cold homepage sample (full hydration): 10 JS requests, 383,421 decoded / 133,541 gzip bytes; 2 CSS requests, 59,666 decoded / 13,889 gzip bytes. Typical reader JS 318,455 decoded / 106,941 gzip bytes. Under constrained CPU idle hydration is often starved so JS request totals measured during the early window are lower; those are not complete eventual payloads. Remove redundant hydration, rather than interpret deferred loading as a reduction. Installed Vercel packages both expose `./astro`, so Astro-native telemetry is available. React client (65,804 gzip bytes), React module (3,009), analytics wrapper (1,844), and parked metrics (11,837) total 82,494 gzip bytes (61.8% of measured homepage JS). This is a theoretical upper bound before adding native telemetry, not measured savings.

Homepage raw HTML 168,449 bytes / gzip 35,578, 1,979 elements, 84 image tags (21 not lazy), 46 SVGs, 8 canvases, 43 disclosures, 3 dialogs, 1 React island. Data attributes for `#inspect` entries (~10.3k chars) and catalog index (~6.3k chars) are repeated client initialization payload. The canvas backing sizes in the normal run total 18,087,416 bytes (17.25 MiB estimated single RGBA buffers); even the unopened paper workbench is allocated at 900×390. Alias pages repeat virtually identical output; production rewrites mean emitted duplication does not necessarily cost runtime transfer.

Largest emitted file items (not all requested initially):

| Asset | Bytes | Notes |
|---|---:|---|
| `PINNs_whitepaper.pdf` | 562,082 | Explicit download, retain |
| `review-assets/logos/kaggle-black.png` | 290,034 | Verify actual reference; no live stats change |
| `_astro/client.Cd-EeyjT.js` | 212,836 | React hydration candidate |
| `og-image.jpg` | 212,733 | Social preview; not browser initial payload |
| `_astro/profilePicture.BBy4YoIW.webp` | 211,476 | Optimize to actual displayed dimensions |
| `logos/scalene.png` | 116,310 | Check actual requested/display sizing |
| `logos/memray.png` | 99,024 | Check actual requested/display sizing |
| `logos/pjsip.png` | 51,043 | Check actual requested/display sizing |

## 5. Release performance gate (proposed budgets, not achieved)

- On the constrained software profile, target idle ~60 callback/s with no decorative repaint storms; foreground scroll target ~60, minimum sustained 30; p95 foreground frame interval ≤33.3 ms in long (≥10 s) repeated windows; no repeated >50 ms tasks at rest. Hardware measurements remain necessary.
- Main-thread idle target <10% after hydration/settling; sequential navigation after GC should stabilize without growing observers, canvases, or heap. Budget background frame work conservatively (e.g. <4 ms JS per active frame; compositor/raster also counted separately).
- Direct aliases and canonical initial CLS ≤0.1, stretch ≤0.05. Production field p75 LCP ≤2.5 s and INP ≤200 ms; local lab static performance is not a field claim.
- Proposed cold homepage transfer budgets: ≤70 KiB gzip JS, ≤20 KiB CSS, ≤40 KiB HTML; no React hydration for analytics, no parked metrics chunk. Budget images per actual visible size. No lazy offscreen diagram/workbench initial raster; no unnecessary extra network hits on initial load.
- Maintain existing theme appearance, corridor geometry/contrast and responsive layout. Full release checks plus functional keyboard/touch, no-WebGL, reduced-motion, pause, search/filter, all project controls, anchor routing, disclosure groups, modal, theme and actual low-end physical laptop tests.

## 6. Homepage section and interaction results

Each named section was scrolled into view and observed before and during a short further scroll. Visible layers are from the end of the scroll phase; they are not the cumulative page inventory. All results use software rendering + 4× CPU throttling.

| Section | Idle rAF/s | Scroll rAF/s | Max scroll long task (ms) | Active blur zones | Visible canvas layers |
|---|---:|---:|---:|---:|---:|
| `#hero` | 3.10 | 2.81 | 426 | 9 | 3 |
| `#about` | 3.40 | 2.73 | 436 | 5 | 2 |
| `#recognition` | 3.46 | 2.95 | 402 | 11 | 3 |
| `#experience` | 3.10 | 2.40 | 445 | 10 | 4 |
| `#work` | 2.95 | 2.69 | 468 | 8 | 3 |
| `#impact` | 3.10 | 2.57 | 440 | 4 | 2 |
| `#stack` | 1.40 | 1.52 | 673 | 9 | 4 |
| `#writing` | 2.90 | 2.77 | 385 | 6 | 2 |
| `#recommendations` | 2.86 | 2.61 | 478 | 6 | 2 |
| `#contact` | 1.33 | 1.12 | 1175 | 4 | 2 |
| `footer` | 1.36 | 1.02 | 1002 | 4 | 2 |

Contact/footer have no visible foreground canvas yet are worst or near worst, further ruling out the project illustrations as the dominant universal cause. Stack has extra visible canvas layers, but the backdrop remains the first optimization target.

Sampled home controls (max observed Event Timing duration per control; not a field INP metric):

| Action | Max event duration (ms) | rAF/s during sample |
|---|---:|---:|
| `#home .toggle` | 928 | 2.95 |
| `#experience-view .toggle` | 1312 | 2.03 |
| `#stack-view .toggle` | 1040 | 1.21 |
| `#writing-view .toggle` | 936 | 2.37 |
| `[data-category="Research"]` | 600 | 2.69 |
| `[data-category="All"]` | 1144 | 2.25 |
| `#inspect button[data-control]:not([aria-pressed=true])` | 992 | 2.34 |
| `#inspect [data-wb-enlarge]` | 1176 | 2.40 |
| `[data-theme-toggle]` | 1112 | 2.54 |

Playwright click wall duration contains auto-wait and stability checks and is intentionally not reported as actual user input delay. The direct Event Timing entries capture full processing/presentation delay where available; sample size is one action per control. Full home run did not capture the search input due to the earlier selector mismatch; the later foreground diagnostic uses the actual `#work input[type=search]` selector.

## 7. All project/case-study interactions

Full-background profile unless marked paused. `Event Timing` max observed duration, not field INP; one sampled action per control. Coverage: 12 standalone studies, publication modal (#13), HSBC all 8 zooms + before/after, PINNs enterprise tab. Zero recorded page/runtime errors across these component runs.

| Route | Actions sampled | Max event duration observed (ms) | Lowest sampled rAF/s | Runtime errors |
|---|---:|---:|---:|---:|
| `/research/controla`  | 2 | 1144 | 2.18 | 0 |
| `/research/physclip`  | 2 | 1016 | 2.14 | 0 |
| `/research/pinns`  | 3 | 1352 | 2.31 | 0 |
| `/research/scholaros`  | 2 | 1016 | 2.50 | 0 |
| `/work/agent-control`  | 2 | 920 | 2.95 | 0 |
| `/work/ashwingupta-dev`  | 2 | 920 | 2.07 | 0 |
| `/work/azure-infra-docs`  | 2 | 1368 | 1.94 | 0 |
| `/work/here-app`  | 2 | 1208 | 2.07 | 0 |
| `/work/hsbc`  | 12 | 1184 | 1.82 | 0 |
| `/work/pageindexollama`  | 2 | 1008 | 2.90 | 0 |
| `/work/process-dashboard`  | 2 | 1240 | 2.25 | 0 |
| `/work/skill-recommendation-engine`  | 2 | 920 | 2.90 | 0 |
| `/#paper-ncisct-2022` (paused) | 2 | 600 | 8.14 | 0 |

Full-background actions with observable Event Timing entries: 44 events sampled, median per-action maximum 952 ms, range 488–1368 ms. These are not field INP percentiles. The bottleneck is shared across projects.

## 8. Software desktop and mobile stress comparisons

| Scenario (homepage) | Idle rAF/s | Scroll rAF/s | Idle main thread | Scroll main thread | Initial CLS |
|---|---:|---:|---:|---:|---:|
| 1× CPU, 1280×800, light, DPR 1 | 11.00 | 7.62 | 99.93% | 82.36% | 0.112 |
| 6× CPU, 1366×768, dark, DPR 1 | 1.76 | 1.69 | 99.94% | 99.99% | 0.110 |
| 4× CPU, 390×844, dark, DPR 2 | 6.00 | 3.24 | 99.87% | 99.49% | 0.017 |

The unthrottled 1× software-rendered host is itself unacceptable (~11 idle / 8 scrolling callbacks/s), despite a high-end CPU. This is not merely an artifact of the 4× CPU throttling profile. The dark 6× and mobile emulation stress runs also fail; mobile viewport emulation is not a physical smartphone benchmark.

## 9. Code coverage and actual asset-load sweep

Coverage samples below use 1× software with corridor module intentionally stubbed, cold navigation plus 1.8 s dwell. This reveals initial execution and CSS coverage; unexecuted code includes legitimate future interactions and responsive/themed states. Do not delete all uncovered code. Corridor coverage is excluded because its real module was replaced for this diagnostic.

| Script / stylesheet | Home executed/used characters | HSBC executed/used characters | Total characters |
|---|---:|---:|---:|
| `ClientRouter.astro_astro_type_script_index_0_lang.4A8JW69r.js` | 1115 | 1115 | 13,983 |
| `InstrumentsLayout.astro_astro_type_script_index_0_lang.B5rbl7sp.js` | 29101 | 23540 | 60,771 |
| `SiteAnalytics.BetyGzEm.js` | 2832 | 2832 | 5,213 |
| `client.Cd-EeyjT.js` | 42840 | 42945 | 212,836 |
| `hsbc.CrZcb9pQ.css` | — | 3631 | 4,237 |
| `instruments.BZFYSimL.css` | 23046 | 16316 | 55,267 |
| `instruments._2PIlTJ3.css` | 1586 | 1610 | 4,395 |
| `metrics.DajRHTyF.js` | 31504 | — | 33,477 |
| `page.DdqQKad9.js` | 47 | 47 | 47 |
| `prefetch.DxIALaZb.js` | 1010 | 1010 | 2,493 |
| `react.CvnImTBr.js` | 2360 | 2360 | 7,909 |
| `styles.7gJHacS5.css` | — | 6046 | 22,705 |
| `viewer.Cl_swNUW.js` | 5969 | — | 31,354 |

Asset sweep (all home sections, visible named disclosure groups opened): 78 image resource entries, 92,634 encoded body bytes (90.5 KiB), 214,777 decoded bytes, including logo/brand resources. The dominant requested bytes are BMSCE and Guinness SVGs (12,020 and 11,621 gzip bytes at ~49×49 CSS px each). Most skill logos are efficient SVGs loaded lazily. Scalene/memray are requested as compact SVG variants (2,373 and 1,851 gzip bytes), **not** their large PNG siblings. The large portrait, raster Kaggle, large PNG logos and whitepaper were not requested in the sampled sweep. Accordingly, emitted large raster files are output hygiene candidates, not demonstrated runtime payload issues; don't optimize them before fixing the render loop. Verify actual source references before removing anything, including public download links and social assets.

## 10. Additional surface isolation and reduced motion

These CSS hiding tests intentionally leave renderer code executing; visibility alone is not equivalent to stopping rendering. CDP task percentages include protocol scheduling delays and differ in elapsed window length (especially when the grid is hidden); use them directionally rather than as a decomposition of exact per-surface CPU cost.

| Variant | Idle rAF/s | Scroll rAF/s | Idle main thread | Scroll main thread |
|---|---:|---:|---:|---:|
| grid-hidden | 5.75 | 5.00 | 6.08% | 7.16% |
| particles-hidden | 5.81 | 5.00 | 98.48% | 98.26% |
| both-hidden | 5.83 | 5.12 | 3.71% | 5.63% |
| reduced-motion | 60.00 | 5.37 | 24.62% | 98.10% |

Hiding either or both canvases with CSS is insufficient: the rendering loop continues and callback delivery stays around 5–6/s. The grid-hide intervention did reduce recorded task occupancy substantially, while hiding only particles left it near saturated. These uncontrolled scheduler/compositor differences are not exact component-level resource accounting. The reliable intervention is eliminating recurrent rendering, not just hiding elements. Reduced motion achieves ~60 at rest but collapses on scroll (5.37 rAF/s), so the current accessibility setting does not provide a usable software scrolling path.

## 11. Foreground-only performance (background module stopped)

4× software renderer, same viewport, corridor module intercepted only for diagnosis. Existing content, native controls, foreground canvases and site logic continue running. This measures the ceiling, not an implemented design change.

| Home section | Full scroll rAF/s | Foreground-only idle rAF/s | Foreground-only scroll rAF/s | Foreground-only scroll task occupancy |
|---|---:|---:|---:|---:|
| `#hero` | 2.81 | 60.01 | 60.00 | 31.54% |
| `#about` | 2.73 | 60.00 | 59.99 | 38.10% |
| `#recognition` | 2.95 | 60.00 | 60.01 | 39.77% |
| `#experience` | 2.40 | 59.99 | 60.01 | 31.88% |
| `#work` | 2.69 | 60.00 | 59.99 | 27.69% |
| `#impact` | 2.57 | 60.01 | 59.99 | 32.35% |
| `#stack` | 1.52 | 60.01 | 60.00 | 33.89% |
| `#writing` | 2.77 | 60.00 | 60.00 | 30.01% |
| `#recommendations` | 2.61 | 60.00 | 60.00 | 30.92% |
| `#contact` | 1.12 | 60.00 | 60.01 | 17.33% |
| `footer` | 1.02 | 60.01 | 60.00 | 13.61% |

All 11 sections regain near-refresh-rate scroll pacing. The foreground-only interactions show residual costs worth optimizing *after* the renderer: home experience assembly averaged 44.75 callbacks/s during its animation, stack disclosure 47.8, search 55.38. Most sampled event durations are below 80 ms. HSBC workbench enlarge peak is 152 ms and one sampled long task of 70 ms; several individual SVG zoom actions produce 60–66 ms long tasks. Retain the diagrams, optimize sizing/rendering and avoid redrawing hidden surfaces.

| Foreground-only action | Max Event Timing duration (ms) | Sample rAF/s | Longest task (ms) |
|---|---:|---:|---:|
| `/` / `#home .toggle` | 48 | 52.76 | 0 |
| `/` / `#experience-view .toggle` | 56 | 44.75 | 0 |
| `/` / `#stack-view .toggle` | 40 | 58.97 | 0 |
| `/` / `#writing-view .toggle` | 40 | 58.97 | 0 |
| `/` / `#work input[type=search]` | not collected | 55.38 | 0 |
| `/` / `[data-category="Research"]` | 64 | 57.94 | 0 |
| `/` / `[data-category="All"]` | 40 | 58.97 | 0 |
| `/` / `#inspect button[data-control]:not([aria-pressed=true])` | 32 | 60.00 | 0 |
| `/` / `#inspect [data-wb-enlarge]` | 80 | 57.93 | 0 |
| `/` / `#impact details:not([open]) > summary` | 48 | 58.97 | 0 |
| `/` / `#stack details:not([open]) > summary` | 40 | 47.80 | 0 |
| `/` / `[data-theme-toggle]` | 72 | 57.94 | 0 |
| `/work/hsbc` / `#case-view button[data-control]:not([aria-pressed=true])` | 56 | 58.85 | 0 |
| `/work/hsbc` / `#case-view [data-wb-enlarge]` | 152 | 53.08 | 70 |
| `/work/hsbc` / `tab before` | 16 | 60.00 | 0 |
| `/work/hsbc` / `diagram before 1` | 56 | 58.70 | 0 |
| `/work/hsbc` / `diagram before 2` | 48 | 58.70 | 0 |
| `/work/hsbc` / `diagram before 3` | 72 | 57.40 | 64 |
| `/work/hsbc` / `tab after` | 56 | 58.85 | 0 |
| `/work/hsbc` / `diagram after 1` | 72 | 57.40 | 61 |
| `/work/hsbc` / `diagram after 2` | 80 | 57.40 | 66 |
| `/work/hsbc` / `diagram after 3` | 72 | 57.33 | 60 |
| `/work/hsbc` / `diagram after 4` | 72 | 57.40 | 62 |
| `/work/hsbc` / `diagram after 5` | 80 | 57.34 | 66 |
| `/research/controla` / `#case-view button[data-control]:not([aria-pressed=true])` | 24 | 60.01 | 0 |
| `/research/controla` / `#case-view [data-wb-enlarge]` | 56 | 58.85 | 0 |
| `/research/pinns` / `#case-view button[data-control]:not([aria-pressed=true])` | 24 | 60.00 | 0 |
| `/research/pinns` / `#case-view [data-wb-enlarge]` | 56 | 58.86 | 0 |
| `/research/pinns` / `enterprise tab` | 24 | 60.00 | 0 |

## 12. Throttled network, CLS attribution and navigation lifecycle

### Throttled network

4× CPU/software raster, CDP 100 ms latency, 200,000 bytes/s down (~1.6 Mbit/s), 75,000 bytes/s up. Loopback server, gzip and local platform-script stubs. Network model excludes genuine CDN geography, TLS and third-party overhead. Single cold run per route. Early byte counts may exclude idle-hydrated JS; network is not the overriding observed bottleneck.

| Route | Local TTFB (ms) | Local LCP (ms) | Load event (ms) | Scroll rAF/s | Initial JS gzip KiB |
|---|---:|---:|---:|---:|---:|
| `/` | 102 | 1104 | 1824 | 4.93 | 61.4 |
| `/work/hsbc` | 102 | 1088 | 1275 | 4.92 | 35.4 |
| `/research/pinns` | 102 | 864 | 906 | 5.37 | 35.4 |
| `/articles` | 104 | 704 | 1207 | 5.54 | 35.4 |
| `/articles/the-layer-nobody-talks-about` | 102 | 764 | 1266 | 5.54 | 35.4 |

### Layout-shift attribution

| Route | Initial CLS | Observed shift sources |
|---|---:|---|
| `/` | 0.105 | `DIV#home.viewer main-view labelled`, `DIV#.nav-actions`, `DETAILS#.menu` |
| `/projects` | 0.340 | `DIV#.collection-grid`, `DIV#.entry`, `H2#work-title.` |
| `/featured` | 0.340 | `DIV#.collection-grid`, `DIV#.entry`, `H2#work-title.` |

On root, `#home.viewer` first occupies a 688×70 box, then 688×595; the top moves from y=401 to 138.5. `.nav-actions` and the menu also move horizontally by 314 CSS pixels. Later, viewer labels move. On `/featured` and `/projects`, the `.collection-grid` top changes from y=170 to 256 and an `.entry` leaves the viewport during initial catalogue layout. Fix the SSR/fallback geometry and pre-enhancement CSS so the hero viewer always reserves its final responsive size and the header uses stable widths. Apply initial catalogue control/layout state before visible first paint without deleting content, and handle alias scroll after dimensions are stable. Actual source attribution is stronger than guessing font swaps; retain font-metric checks as secondary.

### Repeated client navigation and GC

At 1× software; four rounds of home → HSBC → PINNs → article → home using the ClientRouter. Forced JavaScript GC before each mark. CDP DOM counters report browser-held documents, nodes, JS event listeners; these are not exclusively live document counts and may include detached, retained or cached documents. They are a **retention warning**, not proof of the retaining path or JS heap leak. Browser process/native/GPU memory was not measured.

| Home snapshot | JS heap after GC (MiB) | CDP documents | CDP nodes | JS event listeners | Canvas elements | Corridor grids | Pooled blur nodes |
|---|---:|---:|---:|---:|---:|---:|---:|
| initial home after GC | 3.12 | 9 | 3,850 | 308 | 8 | 1 | 4 |
| cycle 1 after GC | 3.66 | 13 | 9,656 | 583 | 8 | 1 | 8 |
| cycle 2 after GC | 3.67 | 17 | 15,458 | 857 | 8 | 1 | 8 |
| cycle 3 after GC | 3.94 | 21 | 21,260 | 1,131 | 8 | 1 | 8 |
| cycle 4 after GC | 3.34 | 25 | 27,062 | 1,405 | 8 | 1 | 8 |

After 16 SPA transitions, nodes increased by 23,212 (7.03× baseline), documents by 16, and event listeners by 1,097 (4.56×). JS heap did not increase monotonically and the live canvas/grid counts stay stable. That excludes duplicated visible corridor instances as the simple explanation, but does not clear the detached-DOM retention concern. Source has an AbortController and explicit viewer/workbench observer disconnect; those good cleanup patterns should remain. Investigate DOMParser/router caches, element listener closures, pending callbacks, detached nodes, telemetry island lifecycle, and persisted elements with heap-retainer snapshots. Compare real-link SPA navigation vs full-document navigation and corridor/telemetry-disabled control samples. Acceptance: repeated cycles stabilize DOM/accessor/listener counters after GC (and no app-owned detached documents continue growing). Do not declare the issue solved based only on JS heap or one active background canvas.

## 13. Release decision and next sequence

- **P0 release block:** software rendering/scroll frame collapse. Implement adaptive rendering, then rerun the exact baseline and foreground tests, including dark/mobile, paused/reduced motion and every canonical route.
- **P1 release block:** layout instability (confirmed source nodes), lifecycle retention warning (investigate and either fix or demonstrate bounded benign cache), and unnecessary hydration/parked metrics payload. Address these before calling the product lean, rather than accepting a green high-end GPU run as validation.
- **P1/P2:** defer off-screen canvas initialization, stabilize canvas sizing and draw calls; improve individual assembly/diagram interactions; remove actual payload waste and optimize only the assets that users load. Keep the user-approved aesthetic, content, section alias pinning, interactive project anatomy, light/dark themes, static discovery and existing links.
- **Final verification:** fresh clean build and structural/browser regression suite; repeat representative lab runs at least three times over longer windows; test genuine entry-level laptop with integrated graphics / hardware acceleration off, low-power mode and thermals; preview/CDN check and field CWV after deployment. No deployment, commit, visual changes or stats API activation performed during this audit.

### Evidence files

- `audit-routes.json`: 26 software baseline routes, 3 normal accelerated controls, 1 SwiftShader control; inventory, requests, static DOM and assets.
- `audit-components.json`: 4 causal diagnostics, 11 home sections, all 12 standalone study workbenches/publication, detailed HSBC/PINNs controls, coverage, home asset sweep, software unthrottled/dark/mobile stress.
- `audit-remaining.json`: surface visibility, reduced-motion, foreground-only section/control isolation, 5 network samples, 3 CLS attributions, 4 complete navigation cycles.
- `scripts/audit-performance.mjs`: shared reproducible browser harness. The baseline route file was generated before the subsequent addition of raw frame intervals, attribution and nearest-rank p95. All rows report observed rAF averages; short-window tail percentiles are not treated as statistically stable. The later files record the executed script hash individually.

All three runs completed with zero recorded audit exceptions/browser script errors/CSP violations in the sampled flows. This means the harness completed, not that the performance gate passed. A physical low-end device and production deployment were not tested. Every tested route was covered; the study interactions were representative shared controls plus the specified full HSBC diagram sequence, not a combinatorial exploration of every button state.
