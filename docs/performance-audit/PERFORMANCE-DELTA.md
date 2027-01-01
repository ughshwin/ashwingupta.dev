# Production performance engineering — implementation record

Scope: the redesigned 26-document build of ashwingupta.dev, not the previously deployed version. The original audit and raw baseline files remain intact. The candidate is build output in `dist`, not a deployed preview. See [MEASURED-DELTAS.md](MEASURED-DELTAS.md) for the generated metric-by-metric tables for all routes, paired runs, exact pixel comparisons and lifecycle data. All figures are reproducible lab observations; production field metrics and the physical low-end device matrix remain release follow-up.

## Systemic design

The background was not a bandwidth problem. The original design regenerated full-viewport canvas surfaces and many filtered reading zones each frame; on software-rendered browsers this saturated the main thread. Removing the background was only a diagnostic, not an acceptable product solution. The new architecture keeps the approved scene and semantic foreground:

- A persistent main-thread scene controller owns camera, region/palette descriptors, pause and pointer/scroll state. A dedicated worker owns both canvas backing stores and paints the same corridor geometry and particle paths. The renderer acknowledges one submitted scene at a time; no backlog of stale frames. Main-thread fallback uses the same rendering module.
- The drafting grid is cached by camera, palette bands, geometry and dimensions, not the particle clock. At rest only the particle plane changes. Subpixel camera convergence avoids endless numerical redraws. Decorative updates use 30 Hz at rest while foreground and active movement retain refresh-rate scheduling. On sustained callback stalls the adaptive pacing budget increases; it recovers hysteretically. No GPU-model, user-agent or device-memory heuristic chooses the quality tier. Intentional idle intervals are not counted as dropped frames; reduced-motion media changes are reconciled at the pending frame and the control is hidden by CSS as well.
- Native CSS backdrop blur is retained initially for fidelity, with the same zone bounds, 8-step smootherstep feather, radius, opacity and order. If actual pacing falls behind, the worker replays the same blur on the cached opaque grid using a reusable padded scratch buffer. After the first raster acknowledgment, native zone elements are removed from compositing. Particle painting remains separately crisp. The fallback is not an opaque color mask. The raster path is an approximation of browser-native backdrop antialiasing, not a promise of mathematically identical RGB across engines.
- Models, labels, typeface, content, dimensions, colors, particle count/distribution, chapter palettes, navigation and interactions are not redesigned. Avoid deleting semantic content or lowering image resolution merely to win a benchmark.

## Root-cause isolation sequence

The original software profile (4× CPU) measured full scene 3.31 idle / 2.42 scrolling rAF/s; suppressing blur alone was 3.14 / 2.75, while removing the corridor temporarily yielded 60 / 57.34. This ruled out rewriting foreground content or blindly removing blur. Moving rendering and grid cache off the main thread first recovered most idle smoothness; native browser backdrop operations remained the principal scrolling bottleneck. At the worker/native stage, diagnostic suppression of blur gave 60 / 58.89 on the homepage and 60 / 59.45 on HSBC (see [performance-isolate.json](performance-isolate.json)). The adaptive raster implementation then recovered that class of frame pacing with the original reading-zone treatment still present. The full route sweep includes the real production compositor, not the diagnostic layer removal. Intermediate probes are retained separately and are not substituted for final measurements.

## Source-of-truth change ledger

| Area / files | Before → after operation | Measured signal / trade-off |
|---|---|---|
| `src/lib/instruments/corridor/site.js` | Main-thread render loop → bounded worker message queue with one frame outstanding, resize/theme/scroll/visibility invalidation, persistent backend/scene across route swaps; renderer error fallback | Per-route rAF, long-task and task-utilization deltas in measured tables. No unreliable GPU sniffing. |
| `corridor/frame-renderer.js`, `corridor/render-worker.js` | Redraw grid on ambient ticks → dirty-key cached grid and independent particle plane, same render commands; resolution caps unchanged | Idle background no longer redraws unchanged grid, one raw grid surface plus scratch in worker; not a claim of zero process/GPU memory. |
| `corridor/raster-blur.js`, `corridor/reading-blur.js` | Multiple full CSS backdrop-compositor operations → native path retained with adaptive worker raster equivalent only after observed stalls | Native and adaptive screenshot tables distinguish exact and noticeable pixel deltas. Raster reuses scratch, no new gradient-mask DOM. |
| `corridor/site.js` region measurement | Nested all-pairs deduplication → ancestor-set walk; old document zone references cleared on swap; existing cached document-space bounds retained | Reduces invalidation complexity and avoids retaining old zone targets; worker never receives DOM nodes. Original clipping and palettes preserved. |
| `InstrumentsLayout.astro`, `ReviewLayout.astro` | React hydration just for telemetry → official native Astro Analytics and Speed Insights custom elements | 0 analytics React islands on all 17 canonical docs, both platform scripts still requested. Retains real telemetry; actual hosted script delivery only testable after deploy. Content verifier now checks native tags and executable integration rather than framework identity. |
| `src/lib/instruments/site.js` | Always import parked metrics code → build-config gate; filter only changes mutated href/hidden values, route-scoped abortable listeners | No parked metrics requests/chunk; immediate search remains synchronous. Contact Kaggle URL and recorded numbers stay unchanged. |
| `src/lib/instruments/workbench.js`, `workbench-render.js`, `components/instruments/Workbench.astro` | Paint offscreen/closed surfaces and reset dimensions on every draw → lazy visibility and dialog lifecycle; 1×1 initial backing store, resize only on actual dimension changes, redraw once per changed state/size/DPR/theme/font | Existing display CSS dimensions untouched. For a 900×390 RGBA placeholder, 1,404,000 bytes of theoretical initial pixel backing per canvas become ~4 bytes before actual allocation. Real browser allocation depends on backend. | 
| `components/instruments/Viewer.astro`, `viewer.js` | Eager intrinsic backing size and mixed pin reads/writes → 1×1 initial placeholder, first visible frame and batched pin geometry | 660×520 ×4 = 1,372,800 theoretical bytes per old placeholder; actual display sizing and renderer DPR unchanged. Preserve all selection, rotation and fallback controls. |
| `ThemeHead.astro`, `instruments.css` | Late theme-toggle/workbench enhancement shifted initial geometry → reserve enhanced UI width and geometry pre-paint | CLS per route; no-JS experience still uses native fallback. |
| `section-pins.js` | Reapply current pin classes/ARIA repeatedly → change only the previous and next active section | Full URL-pinning and browser history regression preserved. |
| `awards.js` | Re-read viewport width each animation frame → ResizeObserver-driven cached width | Same marquee speed and loop, visible/focus/hover/reduced-motion behavior. Lazy loading award images was tested and **reverted** because it could delay horizontally offscreen logos. The production awards logos are unchanged. |
| `public/fonts/geist-latin-wght-normal.woff2`, `vercel.json` | Already self-hosted and preloaded 29,400-byte Geist variable WOFF2 → same file, now explicit public one-year immutable cache | Cold font fetch remains one; third-party font requests remain zero. Same SHA-256 `19f9c92546aa300c312235e3125af1b81394d8db9a4bc4a425cd5b641d2d54e1`. Warm visits should reuse cached bytes without revalidation; actual hosted CDN response must be checked. The release verifier locks that binary checksum; if file bytes change, version its URL and update both preload/CSS/header. The warm-cache lab verified 0 transfer bytes across three repeat navigations. |
| `scripts/prune-build-assets.mjs`, `package.json` | Vite emitted unreachable assets for legacy routes/islands and parked metrics → transitive generated asset graph rooted at all emitted documents and public text references; prune only unreachable `dist/_astro` assets | 11 unreferenced generated files, 450,655 bytes removed, 48 reachable assets retained in final build. Public downloads, proof assets, original images, metadata, font, SVGs and direct URLs never pruned. Regression tests cover CSS, worker imports, dynamic imports, manifests, public paths and empty graph safety. |
| `scripts/verify-release.mjs`, `verify-content.mjs`, `verify-release-live.mjs`, `sync-csp.mjs` | Framework-specific coverage and loose asset budget → 190,000 external JS byte budget; parked API exclusion; exact local font preload/cache rule; native telemetry checks and exact executable-inline CSP hash sync | No external font endpoint added. Live cache contract now asserts one-year immutability. Static SEO/discovery, content and 404 gates unchanged. |
| `scripts/compare-performance.mjs`, `summarize-performance.mjs`, CI workflow | One-off observation → repeatable software-rendering budget and raw artifacts; exact route deltas and screenshot evidence | Gate checks root, HSBC, article and project alias, >=40 idle / >=35 scroll rAF/s at 4× software, CLS <=0.1, <=72 KiB externally requested gzip JS, no CSP/runtime errors, no remote fonts or parked stats/React hydration; an additional reduced-motion homepage scroll is now required to pass the same gate; lab Event Timing max 300 ms on representative project search, workbench and diagram controls. CI gate uses the current artifact without requiring the historical baseline. Full audit modes support baseline comparison. |

## Verification evidence

The complete functional regression suite passed on the optimized candidate before the final, narrow motion-preference reconciliation. The final artifact additionally reruns native and software screenshot sampling, the software pacing/interaction gate, the full route sweep and the static release checks. A final 55-byte JS correction identified by the already-reduced-motion stress test was validated with separate stress, gate, outlier-retake and native screenshot runs; the preceding full route series remains preserved rather than rewritten. The generated tables identify inventory size for measurements captured during the earlier optimization stage.

| Check | Evidence |
|---|---|
| Static build and structural release | `npm run build:verified` (data, diagrams, type, SEO, content, review, geometry, release); 26 documents, 2,442 references, 1,252 asset references, 12 external destinations |
| Browser release/CSP | 52 document/theme combinations, canonical + aliases + 404, no-JS diagrams, direct Kaggle navigation, both Vercel integrations requested |
| Project diagram viewer | 48 open/close checks, 8 diagrams × 3 widths × 2 themes; SVG content, transparency, focus, restoration, panning preserved |
| URL pinning and persistent reading | Desktop/mobile home and study/article URL history; all 13 study overviews, light/dark and desktop/mobile; one background across transitions |
| Home/awards/skills/contact | Both themes at 4 widths, no-JS at 5 additional widths, print, marquee motion/pausing, parked Kaggle untouched |
| Workbenches | All 13 home and reader views at 1280px and 390px, state changes and diagram pixel changes verified |
| Consistency and typography | All 12 reader headers/links in both themes and widths, no-JS sequence, 144 rendered typography/spacing checks |
| Corridor and contrast | 104 document screens and 136 scrolled screens; 0 contrast findings, 0 page errors; particle readback sharpness in both themes and widths; live scroll/pause, reduced motion, native/fallback and worker contrast |
| Keyboard and instrument UX | Both themes on 17 canonical pages + 404, supporting links, 1440px and 390px keyboard, filters, controls, navigation, diagram and no-JS behavior; minimum sampled contrast 6.66:1 in instrument suite |
| Content propagation and restoration | Real temporary source mutations verified homepage, shared facts, identity, studies, metadata, RSS and discovery; source bytes and original output restored. This opt-in test also invokes the reachability pruner after its direct Astro build. |
| Performance profiling | 26-document software sweep, stress profiles, 24 matched profile runs, 49 component action windows over 14 groups, 5 throttled-network routes, warm font transfer, raster/native screenshots, GC-stabilized SPA counters |
| Asset pruning and release tests | Graph unit test, release and content negative tests, exact font checksum plus cache contract, zero parked API requests, no framework islands |

Interaction timing exhibits host/run variance. The earlier 140,190-byte candidate gate measured 40 / 72 / 64 / 72 ms (search, catalogue control, study control, diagram zoom). The subsequent 140,265-byte candidate was captured after the execution environment restarted, with 160 / 208 / 184 / 168 ms respectively; all still passed the 300 ms laboratory threshold. The full component JSON preserves the earlier 49 interaction windows, while the final 140,320-byte build gate JSON preserves the final qualifying counts and values. This is not evidence of a matched code-induced regression; compare field INP and repeated physical-device runs separately.

Network results are not uniformly positive: the single-run throttled homepage LCP rose from 1,104 to 1,196 ms; HSBC and PINNs load events rose from 1,274.7 to 1,447.5 ms and 905.5 to 1,156.5 ms respectively, even while their LCP improved by 8 ms. Do not hide these measurements. Early worker delivery replaces the old delayed hydration work, and these local samples do not establish a reproducible CDN regression; the full accelerated JS transfer, frame pacing and CLS are materially improved. Avoid speculative preload or destructive content/asset edits merely to chase a single synthetic timing. Confirm repeated cold/slow-network visits on the deployed preview.

## Deliberate non-changes

- Leave parked Kaggle API and its freshness labels alone. Contact links are direct.
- Do not strip inline HSBC SVGs or hidden native disclosure content: all eight original diagrams and accessible no-script content remain. No diagram source or content changes.
- Do not reduce model resolution, grid detail or particle density. Keep the approved typeface and actual font bytes; no cross-origin font calls. Keep public assets that may have externally referenced URLs.
- Preserve Astro static output, hover-only prefetch, theme persistence, route aliases, canonical sitemap and llms.txt; no blanket viewport prefetch, no external font CDN, no package or CDN replacement.
- The old renderer's code was instrumented to isolate the background, not to remove it. Explicit motion preference still takes precedence. Native fallback for unsupported browsers remains available; software tests target current Chromium with worker support.
- Not all cost is removable merely by optimizing. Large document/diagram content, lazy model rasterization on user interaction, image decode and font transfer on cold load are legitimate work. CSS shared stylesheet bytes were not reduced by deleting selectors without coverage evidence. Field INP, real network cache and battery/thermal behavior cannot be inferred from local rAF timings.

## Reproduction

Use the same dependency lock, build and browser for both artifacts. Preserve the original `dist` before making changes; baseline raw evidence is preserved as JSON, original baseline artifact for matched browser runs is available locally at `C:/workspace/ashwin-perf-baseline-20261229` during this task. Override with `PERF_BASELINE` to point to an independently preserved baseline.

```powershell
$env:ASTRO_TELEMETRY_DISABLED='1'
$env:PERFORMANCE_ASSET_LOG='1'
npm run build
npm run sync:csp
npm run build:verified
npm run test:release
node scripts/test-prune-build-assets.mjs
npm run test:browser
npm run test:performance:browser
node scripts/compare-performance.mjs allroutes
node scripts/compare-performance.mjs stress
node scripts/compare-performance.mjs compare
node scripts/compare-performance.mjs visual
node scripts/compare-performance.mjs visual-software
node scripts/compare-performance.mjs memory
node scripts/compare-performance.mjs memory-soft
node scripts/compare-performance.mjs cache
node scripts/audit-performance.mjs candidate-components
node scripts/audit-performance.mjs candidate-network
node scripts/summarize-performance.mjs
```

After deployment to a controlled preview, run the live release check with the preview/base URL as supported by `scripts/verify-release-live.mjs`, confirm actual font/hashed asset cache headers and telemetry delivery, validate Brotli/CDN/TTFB and repeat visit network activity, and test the physical iGPU-only/low-CPU browser matrix. No commit, push or deployment was made during the optimization.

## Subsequent intentional layout refinement — article reading measure

Individual articles now use the project case-study prose measure: available shell width below 1050px, 60vw on desktop, capped by the maximum project reader column (1496px on ultrawide screens). The article directory retains its original 46rem cap. Body typography, mobile gutters and performance runtime remain unchanged. This is an intentional visual change after the captured performance comparisons; their raw measurements and screenshots remain unmodified.

Verified build: 5,218,549 bytes total (+468 bytes from the audited build), 140,320 bytes external JavaScript (unchanged). The updated typography regression suite passed all 144 rendered checks, including the three article pages at 390, 768, 1280 and 1920px, in the configured light/dark combinations and spacing overrides. Production and hardware performance benchmarks were not re-run for this CSS-only change.

## Subsequent background animation correction

The original performance audit measured page callback pacing, not background redraw cadence. The capped build regressed actual motion smoothness; the correction, full measured redraw data, visual comparison and remaining limitations are documented in [CORRIDOR-CADENCE.md](CORRIDOR-CADENCE.md). Earlier measurements and intermediate captures are retained as historical evidence.
