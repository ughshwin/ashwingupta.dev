# Corridor animation cadence regression and correction

The previous performance gate tracked page rAF callbacks but not actual canvas draws. It allowed an idle redraw ceiling of 30 Hz, active ceiling around 60 Hz, and adaptive sleeps of 70/140/280 ms. These were a material regression to the intended smooth background experience. Do not interpret the original performance report's page rAF numbers as background animation FPS.

## Architecture

- Remove all fixed active-motion and idle redraw intervals; animate on each available display callback. Dirty-key caching of the stationary grid remains.
- Keep two outstanding native grid/dust jobs at most (one rendering and one queued) to avoid round-trip starvation on high-refresh displays. No unbounded queue.
- Paint the sharp full-resolution grid directly to its display canvas. No intermediate full-screen canvas copy, no change to world geometry, particle density, size, color, camera, artwork or DPR caps.
- Native feathered CSS blur is unchanged. Ignore startup and isolated timing hiccups; only sustained measured page contention can activate the software compositor.
- Software fallback uses a separate on-demand blur worker, an independent half-CSS-resolution defocused overlay with cached radius variants, and one in-flight blur job. It consumes the latest camera when available, without holding the sharp grid/dust renderer hostage. The independent blur can lag the sharp planes under extreme software load, and the sampled mask/antialiasing is approximate. Do not claim exact raster-mode pixel parity or 60 FPS software scrolling.
- Idle pause, reduced-motion, route persistence and visibility handling stay in place. A failed blur worker restores native blur.

## Matched home-route redraw samples

Counts are **canvas draw acknowledgements**, not physical monitor scanout. Original (pre-optimization) main-thread draws are counted via particle canvas clear operations; worker builds count draw completion acknowledgements. Page rAF callbacks are recorded separately. Headless local display scheduling and raster workloads vary between samples. The normal accelerated final run had 42–49 rAF/s available, compared with 60 during the earlier baseline; compare cadence relative to available callbacks. Software CPU throttling affects the page/main thread, not necessarily all worker CPU execution. Zero grid count at idle is intentional: stationary geometry is cached.

| Profile | Activity | Original dust draws/s | Choppy dust draws/s | Corrected dust draws/s | Corrected page rAF/s | Corrected grid draws/s | Corrected blur draws/s |
|---|---|---:|---:|---:|---:|---:|---:|
| accelerated | idle | 59.99 | 30.00 | 42.57 | 42.65 | 0.00 | 0.00 |
| accelerated | scroll | 59.42 | 60.22 | 46.19 | 46.21 | 46.52 | 0.00 |
| accelerated | pointer | 59.99 | 60.01 | 48.65 | 48.55 | 48.65 | 0.00 |
| software-1x | idle | 11.02 | 21.44 | 59.92 | 60.01 | 0.00 | 0.00 |
| software-1x | scroll | 7.83 | 3.27 | 11.48 | 59.44 | 11.09 | 6.74 |
| software-1x | pointer | 9.84 | 4.74 | 11.90 | 60.00 | 11.90 | 10.77 |
| software-4x | idle | 3.41 | 30.07 | 59.93 | 60.00 | 0.00 | 0.00 |
| software-4x | scroll | 3.18 | 6.36 | 12.54 | 55.00 | 12.11 | 7.22 |
| software-4x | pointer | 3.24 | 11.85 | 13.02 | 59.44 | 13.02 | 12.41 |

## Uncapped synthetic refresh stress

Browser frame-rate and GPU-vsync limits disabled in this diagnostic only; not a physical refresh-rate or field-performance claim.

| Build | Page rAF/s | Dust draws/s | Dust/display callback ratio |
|---|---:|---:|---:|
| original | 139.50 | 139.15 | 99.75% |
| choppy | 283.63 | 47.43 | 16.72% |
| candidate | 194.12 | 191.63 | 98.72% |

## Sampled visual comparison (reduced motion, 1280px)

| Rendering | Theme/section | Exact pixels (%) | Mean absolute channel difference (0–255) | Pixels with channel delta >12 (%) |
|---|---|---:|---:|---:|
| native | light #hero | 100 | 0 | 0 |
| native | light #work | 100 | 0 | 0 |
| native | dark #hero | 100 | 0 | 0 |
| native | dark #work | 100 | 0 | 0 |
| raster | light #hero | 28.01 | 2.27 | 1.34 |
| raster | light #work | 28.57 | 2.83 | 2.6 |
| raster | dark #hero | 28.18 | 1.76 | 1.3 |
| raster | dark #work | 26.67 | 2.22 | 2.56 |

The native path matches the original in all four samples. Software fallback deviates slightly in the already-defocused layer. The sharp grid, dust and layout coordinates are retained.

## Build and guardrails

Verified build contains 5,223,310 total bytes and 144,931 external JavaScript bytes (+4,611 JS bytes from the earlier audited build, still 62.20% below the original 383,421 bytes). The software blur worker is requested only after sustained native contention. Added independent cadence gate in CI: relative idle and native motion redraw rate, software foreground and minimum motion redraw thresholds, and runtime errors. No deployment or physical low-end/240 Hz hardware verification.

## Evidence

- `corridor-cadence-before.json`: original and choppy build captures.
- `corridor-cadence-isolated-workers.json`: corrected home captures.
- `corridor-cadence-high-refresh.json`: uncapped synthetic stress comparisons.
- `corridor-native-visual-final.json`, `corridor-software-visual-final.json`: visual evidence.
- `corridor-cadence-reader-regression.json`, `performance-gate-cadence-final.json`: reader/foreground regression runs.
- Other `corridor-cadence-*.json` captures are intermediate experiments; retained for audit transparency.

Reproduce on the current build with `node scripts/test-corridor-cadence.mjs --gate`. Environment options: `CORRIDOR_PROFILES`, `CORRIDOR_ROUTES`, `CORRIDOR_WIDTH`, `CORRIDOR_HEIGHT`, `CORRIDOR_DPR`, `CORRIDOR_LABELS`, `CORRIDOR_CADENCE_OUTPUT` and `CORRIDOR_UNLIMITED_REFRESH`.

### Final reader and foreground gates

The corrected reader cadence test passed on HSBC and the widened article. On software-4x, HSBC rendered 59.98 / 28.76 / 32.69 dust draws/s for idle / scroll / pointer; the article 60.06 / 24.23 / 31.59. The accelerated readers matched their available display callbacks (about 42–46 draws/s in these particular headless samples). The original production regression gate also passed all five route/profile checks: 52.30–59.45 idle page rAF/s and 48.34–60.00 scrolling page rAF/s, no browser/CSP errors, interaction checks passed, maximum tested homepage compressed JS transfer 59,986 bytes. The full `npm run build:verified` passed with the verified 26 documents, 2,442 refs and 1,252 asset refs. The peak above-60 redraw diagnostic is a synthetic unlimited-refresh browser run, not independently verified 240 Hz monitor output.
