# Open corridor — isometric graph-paper revision

The owner liked the original Isometric space at 60% intensity, but found the Open corridor's large, opaque diamonds basic by comparison. Both were reproduced at exactly 60% on the built portfolio before editing: [original dark](corridor-renders/isometric-dark.png), [previous corridor dark](corridor-renders/before-dark.png), [original light](corridor-renders/isometric-light.png), and [previous corridor light](corridor-renders/before-light.png). The coarse corridor used a roughly 0.91-world-unit pitch, every third line emphasized, major opacity 0.60 on dark and 0.40 on light, width 1.55, extra transverse rules and a dark halo. The issue was the renderer's topology and visual hierarchy, not the user's intensity setting.

This historical 60% iteration has since been superseded by the [locked 70% corridor with localized background blur](CORRIDOR-70.md). The same portable file and mode now open the locked version.

## Preview

- [Open-Corridor.html](Open-Corridor.html), with a fresh-session 60% default, or http://127.0.0.1:4350/?background=dual-space&intensity=60&controls=0 to explicitly select 60% regardless of any saved studio preference.
- [Dark comparison](Corridor-dark.png) and [light comparison](Corridor-light.png) show the original, old corridor, and revised corridor at the same intensity. The previous [three-variant comparison](Space-dark.png) remains historical evidence.

## Owning changes

The floor and ceiling are the existing `dual-space` surfaces; the camera, travel speed, dust behavior, cursor parallax, and content remain unchanged. `space.js` now projects a 0.26-world-unit diamond mesh with the existing isometric `draftingGridStyle` exported from `perspective.js`. Major rules occur every fourth line; its near-plane weights (0.225/0.135 opacity, 1.26/1.05px width) are shared directly with the original isometric renderer. Neither bright outlines, transverse registration rings nor grid halos are applied to the new corridor. Finer rules fade out earlier as perspective compression reduces their separation, keeping the centre open and preventing an opaque distant band. Both major and minor line IDs stay fixed in world space with camera travel. Small registration stems and occasional pointer-lifted diamonds are anchored to actual major intersections, adapted from the original isometric nodes. The original parallel and perspective variants retain their existing rendering; the other two spatial modes are unchanged.

The studio now accepts an explicit intensity URL parameter, rounded to the existing five-percent slider steps. It only takes precedence when provided; existing session preferences otherwise continue to work. The new portable corridor defaults to 60% without a stored preference.

## Reference and review

Direct source references: the repo's `isometric.js` and `perspective.js` (original isometric lineweight cadence and registration nodes), and `space.js` (accepted corridor projection). The reviewed [Horizon reference ledger](HORIZON.md#references-and-review) and [spatial review](SPACE.md) remain applicable: React Bits Grid Distortion, GetLayers Backgrounds and 3D scenes, Kokonut UI Topo Background, Watermelon UI Hero 25, ECharts ARIA, Anime.js Timeline, and NullMotion `public/sections.mjs` revision `eca79b14ce8ac39343d0a1e1064145da229d7fe7`. No external runtime or asset was added. The 20 design exclusions were checked for the changed layer, with no new portfolio copy, color accents, content fades, opaque cards, distracting glows or changes to typography. The original content and controls remain primary, with reduced-motion and pause unchanged.

## Verification

`node docs/background-studies/test-perspective.mjs` passed the prior 2,160 perspective frustum cases. `node docs/background-studies/test-space.mjs` passed 180 spatial frusta and 240 drafting-grid cases, including indexed world rules across scroll, finite projected segments, cadence, both planes and bounded particles. `node docs/background-studies/verify-corridor.mjs` passed both themes at 60%, desktop and mobile, 2560×1600, a case page, native forward/reverse scroll, pause, reduced motion, exact baseline content and hero bounds, and standalone HTML search. Sampled desktop hero contrast at rest remained at least 6.43:1; [report](corridor-renders/verification.json). The browser-rendered before/after images were inspected in both themes. Physical high-refresh devices, Safari, exhaustive contrast and end-to-end GPU timings remain unverified. No production source or deployed site was changed.
