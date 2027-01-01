# Layer selection handoff — 2026-12-29

## Failure and owning fix

Reproduced on the built homepage by opening the first Experience role (SkanAI), then the second (IIIT Bangalore). The old layer had no intermediate return frames. The frame-position regression failed before the fix in `scripts/test-layer-handoff.mjs`. Skills uses the same native-disclosure bridge, and Writing uses the same selection renderer through its article-preview hover/focus bridge.

The shared `src/lib/instruments/viewer.js` selection routine immediately changed `selected` and restarted displacement `k` from zero whenever the target changed. That dropped the outgoing pose, even though the new selection itself was eased. The controller now distinguishes the requested selection (`aim`) from the rendered selection (`selected`). It returns the visible layer from its current displacement, renders the neutral pose, and only then extends the requested layer. It reuses the existing smoothstep easing and return/extension timings (260ms and 390ms at full distance); partial reversals are proportional to the remaining distance. A new selection cancels the current selection animation and starts from the visible pose; no timer, independent animation loop, dependency, geometry or styling change is needed. Reduced motion still resolves directly. Existing disclosure, preview, slider, rotation and article navigation semantics are unchanged.

## Verification

`npm run test:layers:browser` captures the horizontal displacement passed to the actual WebGL renderer or CPU canvas fallback, rather than inferring motion from selected state. It runs in the aggregate browser suite, with 1280px default rendering, 390px forced CPU fallback and 4× CPU throttling, and 1280px reduced-motion fallback. It requires intermediate monotonic return/extension frames, a rendered neutral boundary and at most one extended layer, and checks supersession, reversal, interruption of extension and closing mid-handoff for each group. The full-distance transition took 650–654ms desktop and 670–733ms in the throttled mobile run, including scheduling/frame wait. These are local browser observations, not measurements on a particular low-end physical laptop.

`npm run test:home:browser` passed both themes at 2048, 1280, 1100 and 390px, plus no-JavaScript and print checks. `npm run build:verified` passed all release, geometry, SEO, content and type checks.

| Release footprint | Before | After | Delta |
| --- | ---: | ---: | ---: |
| Total static output (bytes) | 5,280,325 | 5,280,445 | +120 |
| JavaScript (bytes) | 144,967 | 145,087 | +120 |
| Physical assets | 1,270 | 1,270 | 0 |
| Canonical/discovery documents | 27 | 27 | 0 |

No new styling, layout, design reference pattern, content, external request, idle work or runtime dependency. The existing motion design and all 20 design exclusions remain unchanged. The only intended visual delta is a continuous sequential handoff in place of the previous jump. Verification is local, not a deployed preview.
