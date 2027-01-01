# Particle density and recognition sizing

## Reproduction and ownership

The existing built homepage at 1280×820 rendered the recognition heading at 27.264px and 423.33px left of the strip center; at 390×844 the heading was 22px and 67.77px left of center. The award logos were 48×32px, titles 17px and descriptions 16px, with items 256px and 245px wide respectively. `.recognition-head` in `src/styles/instruments.css` used a space-between flex row and inherited the global `h3` scale; it could not center the heading independently of the motion control. `PortfolioHome.astro` owned the logo dimensions. The desktop particle density was an area-scaled 11 per depth slice, bounded by 9–17; mobile was 6 per slice, in `src/lib/instruments/corridor/geometry.js`.

- Reference: `origin/dev` at `aabf407d851df20d1d3ff0e60f67d4022c20d593`, `src/app/components/About.tsx`, the Gold and the Glory marquee (28×28px logos, 1rem titles, centered heading; 0.58rem dates and 0.7rem descriptions). Restored the logo/title sizing at 28×28 and 16px, reduced item widths to 220–290px, and kept dates/descriptions at readable 14px instead of the historical tiny metadata. The 18–22px heading is centered in a symmetric three-column grid independent of Pause/Play visibility. Existing 45-second marquee, native horizontal scroll, nine authored records and reduced-motion behavior remain intact.
- Particle reference: the original approved `docs/background-studies/space.js` (`spaceParticles`, `renderSpace`) and the production corridor migration reference ledger. Increase density at the renderer's source to 7 per mobile slice and area-scaled 12.5 (bounded 10–19) on desktop. At the initial neutral camera, visible particle count increases 50→58 at 390×844, 99→118 at 1280×820 and 152→172 at 2048×1246. Existing particle identities, movement, depth, size, opacity, color and grid paint remain unchanged. The archived reference is deliberately untouched.

This is a sizing/density refinement to existing patterns, not a new third-party design. All 20 exclusions reviewed: no new copy, decorative indicators, cards, arrows, dots, eyebrows, colors, typefaces, italics, glows, numbered sections, borders, pills, claims, fragments, scroll-linked fading or dithering. The active palette, Geist and semantic heading remain. No third-party source, assets, or runtime additions.

## Verification

- Geometry regression: 180 canvas frames, explicitly comparing the approved grid commands and retained particle identities/paint, with a bounded 8–23% count increase across mobile, desktop and ultrawide camera states. Refresh independence and camera travel preserved.
- Homepage browser regression: four viewport widths (390, 1100, 1280, 2048) in both themes; heading centered to within 0.01px with the motion control hidden, and verified centered with it displayed at desktop and mobile. Scroll, marquee wrap, Pause/Play, reduced motion, awards visibility and adjacent sections pass; desktop/mobile screenshots inspected. The homepage test has been included in the repository's script allowlist so the new assertions are not ignored by Git.
- Diagram browser regression: 48 openings across both themes and three widths passed, preserving each inline SVG's current viewBox, labels, paint, and restoration. Refreshed the two affected verified-source hashes only after the browser and geometry regression checks. The historical protected snapshot itself remains unchanged.
- Corridor browser regression: 104 initial views and 136 scrolled views, zero sampled foreground contrast failures or page errors, minimum sampled contrast 4.67:1. Live scrolling, pause persistence, reduced motion, print, context failure and no-JavaScript fallbacks passed.
- Final `npm run build:verified`: passed (data, static generation, Vibe Check, TypeScript, SEO, content, protected review and corridor geometry checks).

Tests use Chromium/Brave emulated sizes; no deployment or physical-device testing.
