# Open corridor — locked 70% and transparent reading blur

The owner approved the graph-paper corridor's geometry but found 60% too faint and disliked the colored reading masks visible behind text and instruments. The prior [60% dark](corridor-renders/after-dark.png) and [60% light](corridor-renders/after-light.png) frames show the issue. The source was `studio.js`'s `softenReadingZone`, which applied up to 91% paper-colored fill across entire content zones, suppressing the grid. Separate foreground label backgrounds and a tinted model-floor halo also created conspicuous flat patches. Merely lowering the fill opacity would still use a color mask.

## Preview

- [Open-Corridor.html](Open-Corridor.html), or http://127.0.0.1:4350/?background=dual-space&intensity=70&controls=0 .
- [Dark comparison](Corridor-70-dark.png) and [light comparison](Corridor-70-light.png) compare the prior 60% paper masks and the locked 70% blur treatment.

## Owning changes

- `space.js` and `studio.js` define and apply the corridor's locked 70% intensity, independently of the user's previous session or URL intensity setting. The preview slider is disabled only for this mode; all other variants retain their independent adjustable intensity. Camera travel, geometry, particles, and depth response are unchanged.
- The light-theme graph rules use neutral graphite `#292c29` and approximately 17% stronger rule opacity relative to the dark/light shared base to make the projected fine lines slightly more discernible. This is a treatment-specific token, not a site-wide palette change.
- `reading-blur.js` and `studio.css` place feathered, transparent backdrop filters above the rendered grid and below the foreground. Desktop blur is 1.55px, mobile 2.25px; blend is 53% behind the model, 91% behind desktop reading zones and 96% behind mobile text. The mask has no painted surface or color. Its element pool is reused, with style updates only when region bounds move. A per-frame canvas-copy filter caused slow software-rendered frames, and a lower-resolution duplicate scene introduced visible raster texture. The final compositor filter preserves the grid while softening its edges and leaves the content itself untouched.
- `studio.css` removes the model's tinted floor halo and the main-view pin label backing only in the corridor preview. Actual model shading, data controls, interactive buttons and other foreground styles remain unchanged.

The [original corridor reference ledger](CORRIDOR.md#reference-and-review), [Horizon references](HORIZON.md#references-and-review), and [dev particle source](SPACE.md) continue to apply; no third-party runtime or asset was added. This is an actual blur of background pixels, not a glass panel, a foreground filter, or an obscuring glow. Recheck the 20 design exclusions, Geist typography, reduced motion, native scrolling and foreground readability. No production source or deployment is changed.

## Verify

`node docs/background-studies/test-space.mjs` checks the existing camera/frustum and indexed drafting geometry, and `node docs/background-studies/verify-corridor-70.mjs` captures the current 70% reference in both themes. The latter also checks locked intensity even when loading an old 60% URL, background pixel energy and softened edges within reading/model zones, section layout, native scroll, pause, reduced motion, mobile contrast, portable navigation, and 2560×1600. The previous 60% screenshots and report are retained as historical evidence; `verify-corridor.mjs` was authored for that earlier revision. Physical devices, Safari, and exhaustive interaction/contrast testing remain distinct production checks.


Final verification (Brave/Chromium, default rendering): desktop and mobile hero contrast passed in both themes; reading-region edge contrast reduced by 69% dark / 73% light while preserving 97% / 101% of background deviation from paper. The model zone retained about 100% / 99% of the background deviation. Native wheel travel, pause, reduced motion, 2560x1600 case study, and offline search passed; zero page errors or external portable requests. An isolated 1.6s requestAnimationFrame benchmark at 1280x820 recorded a 4.2ms median both with and without the final compositor blur. Forced SwiftShader software rendering was substantially slower even without blur; this benchmark does not guarantee performance on other devices. See corridor-70-renders/verification.json for sampled evidence.

This 70% revision was refined by the [light/dark contrast parity pass](CORRIDOR-PARITY.md). The original images and report here remain historical.
