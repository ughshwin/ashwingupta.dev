# Production release hardening — 2026-12-28

## Verdict

Local candidate passes the verified build, negative regression fixtures and
desktop/mobile Chromium suites. The final deployment is **not yet certified
live**: the execution host cannot resolve the production domain or npm registry.
No push, commit, release, domain configuration changes or IndexNow submission
were performed. See SEO.md for the repeatable release process.

## Closure against the original audit

| Finding | Disposition and evidence |
| --- | --- |
| A01 — unbounded HSBC renderer initialization | Removed browser renderer and all retry/timer setup. Captured and retained all eight original SVGs, including viewBoxes and authored definitions; server renders both panels without JS. Shared reader alone owns tab selection. Added source-hash, SVG safety, label and ID/fragment assertions. The browser generator was exercised offline and the verified original geometry restored. |
| A02 — security header gap | Global explicit Vercel CSP, HSTS, frame protection, nosniff, referrer and permissions policies. CSP authorizes four exact executable inline-script SHA-256 hashes, forbids script event attributes and eval, and allows only known service origins. Inline styles remain necessary for chart CSS/runtime positioning. All rendered routes and persistent Astro navigation exercised under the actual configured CSP in a browser fixture; not a raw Vercel header observation. |
| A03 — inadequate release gates | Verified build adds discovery, local resource, semantic, diagram, CSP hash and asset budgets. CI adds locked npm install, high-severity advisory audit, negative fixtures, Chromium suite and content mutation integration. Production workflow verifies current deployment before IndexNow: 17 canonical pages, 8 aliases, 54 redirects, HTTP/apex permanence, security headers, 404, disclosure file, downloads, social/icon/font assets, Vercel telemetry endpoints and static diagrams; external links checked with provider-specific manual-review handling. Preview verification command added. Account-side required checks, CI execution and deployed endpoints remain unverified. |
| A04 — 3.34 MB unmanaged Mermaid runtime | Zero Mermaid browser script in dist. Historical renderer relocated to tools/diagram-renderer for offline trusted authored input only, with exact previous normalized hash, license and provenance recorded. Exact patch not established; upgrade to supported pinned version when registry access is restored. No runtime dependency on renderer. |
| A05 — Kaggle API | Deliberately parked at owner's direction. liveEnabled=false, no polling even when online/offline events fire, recorded counts labeled Recorded and tooltip states refresh is paused. Contact anchor still points directly to https://www.kaggle.com/ashwingupta3012; real click verified against intercepted external navigation. Provider's earlier crawler 404 is not proof of universal profile failure; actual provider response remains unverified. |
| A06 — incomplete discovery/link validation | Article links generated from canonical articles records; indexes, sitemap, llms.txt and RSS checked for exact coverage, malformed/empty links, duplicate destinations, foreign host and missing records. All 26 HTML documents audited, including aliases and 404: 2,492 reference occurrences, 1,302 local asset-reference occurrences, 12 unique outbound targets including email; no broken local target, empty exposed link, duplicate ID, unlabelled control, missing alt or ARIA target detected. Publication next/previous links now have actual SSR targets; intentionally hidden dynamic workbench link is the sole permitted missing href and stale targets are cleared. |
| A07 — unnecessary asset weight | Retained historic SIPP PNG URLs but compressed and resized to at most 768px, 2,184,121 to 45,161 bytes and 258,545 to 7,853 bytes. Current SIPP logo uses vector variants. Shipped output fell from 11,198,752 to 5,657,653 bytes (approximately 49.5%); 383,421 bytes of total shipped JS (not a per-page transfer estimate). Added total 6.5 MB, JavaScript 450 KB, and 60 KB gzipped HTML-per-document budgets. Real CDN transfer, Lighthouse and field CWV still need deployment measurement. |
| A08 — social/mobile metadata | Twitter image alt and existing Apple touch icon included on all canonical/alias pages (touch icon on 404 too). Long PINNs/Process Dashboard search descriptions shortened without removing case-study narrative. |
| A09 — documentation drift | Updated SEO.md for current 17 canonical URLs, source ownership, commands, redirects, preview policy, security and operational gates. Removed sitemap priority and changefreq; no invented lastmod. |
| A10 — owner-reviewed factual evidence | No changes to actual identity/email, job dates or employment claims beyond existing canonical factual records. security.txt checked for canonical contact and unexpired deadline; user must confirm inbox deliverability, public identity/contact, current CV and project metrics. Private ScholarOS link remains access-restricted intentionally. |

## Additional defects caught during verification

- An enlarged diagram deliberately hides the reading area. Scroll-index
  tracking previously had no visible section but still dereferenced an
  undefined item. Reproduced in Chromium during zoom/scroll and fixed at
  the study-index owner to preserve the last valid pinned section.
- The old navigation regression test read the mounted previous Astro reader
  while navigation was still swapping. It now waits for the requested URL
  and position, then verifies the new model and sequence.

## Local evidence

- npm run build:verified: PASS after final source restoration/rebuild.
- npm run check:seo:config: PASS; discovery generated from canonical data.
- npm run test:release: PASS; rejects empty/duplicate/malformed sitemap
  and reading-guide records, invalid RSS, wrong hosts, bad preview policy,
  empty HTML link, missing asset, unauthorized inline script, missing
  security header, wrong redirect status and soft 404. Fixture external
  status classification tested.
- SEO HTTP fixture, content verifier fixture, IndexNow fixture, Vibe Check
  four tests and content render mutation/restore: PASS.
- Release-browser: 52 canonical/alias/404 document checks at 1440px/light
  and 390px/dark; CSP under real Chromium, persistent HSBC and PINNs
  navigation, JavaScript-disabled SVGs and direct Kaggle link: PASS.
- Diagram viewer: 48 open/close checks over 3 widths x 2 themes x 8 charts,
  local markers, unchanged viewBoxes during zoom, transparent modal,
  palette, contrast, restored focus; zero page errors after fix: PASS.
- URL pinning: laptop and mobile including rewrites, project/article scroll: PASS.
- Study reader: 13 overview/index layouts and history at 2 widths x 2 themes: PASS.
- Home: 4 widths x 2 themes, recorded Kaggle status/no API requests, native
  layout/print/no-JS at 5 additional widths: PASS.
- Workbenches: all 13 homepage and reader workbenches at 1280/390: PASS.
- Consistency: all 12 readers, paper sequence, filters, writing and no-JS: PASS.
- Typography: 144 rendered spacing/font checks: PASS.
- Corridor: 26 rendered docs x 2 themes x 2 widths; geometry 180 frames: PASS.
- Instruments: sampled minimum contrast 6.66:1, keyboard/focus, filters,
  groups, diagrams, native navigation, no JS: PASS at 1440/390.
- npm audit: BLOCKED (registry.npmjs.org ENOTFOUND), not a clean advisory result.
  npm ls completed, with an existing extraneous local Geist package; no
  source imports depend on it (font is self-hosted), clean CI installs the lockfile.
- Live HTTP validation: BLOCKED (www.ashwingupta.dev ENOTFOUND). The earlier
  external scraper audit confirmed all canonical URLs but was not a raw
  response-header/deployment verification.

## Deployment acceptance (not checked off locally)

- [ ] Push intended changes, required GitHub checks enabled and green,
  clean locked install and advisory scan pass.
- [ ] Verify production deploy and preview protection on Vercel; confirm
  apex and HTTP redirects are permanent, and exact CSP/security header values.
- [ ] Run npm run check:seo:live, npm run check:release:live and npm run
  check:external:live; use check:preview:live for the actual preview URL.
  Resolve any public destination failures; confirm Kaggle/private links
  manually if provider crawler responses differ.
- [ ] Confirm telemetry scripts are served and site events/CWV populate
  in the Vercel dashboard; run Lighthouse mobile/desktop on the fresh deploy.
- [ ] Run axe and screen-reader/manual accessibility follow-up from a
  network-enabled environment; local semantic and Chromium checks are not
  a complete WCAG or accessibility certification.
- [ ] Confirm intended public email/security disclosures (renew before
  2027-11-30), ownership and CV facts; Search Console/Bing evidence of
  chosen canonicals, crawler access and real indexing.

Only notify IndexNow after live checks pass. Nothing in these local tests
asserts that the new build is already deployed or that Google/AI indexes
have updated.

## Deployment follow-up — 2027-01-01

Commit `0fc3b48` failed Vercel's final `check:release` (not Astro's
compilation or the Node version warning), with two inline CSP hashes
different from the locally approved hashes. The two affected inline modules
were `@vercel/analytics` 2.0.1 and `@vercel/speed-insights` 2.0.0. Their
Astro integrations read `PUBLIC_VERCEL_OBSERVABILITY_BASEPATH` and
`PUBLIC_VERCEL_OBSERVABILITY_CLIENT_CONFIG` at build time. Astro 7.4.5's
`core/build/plugins/plugin-scripts.js` inlines small compiled script chunks,
so deployment-specific configuration changes their inline bytes. The
development server never runs the production release audit. A synthetic
observability configuration reproduced the same two-hash mismatch on Windows.

The build now prevents JavaScript chunk inlining through Vite's
`assetsInlineLimit` callback, preserving default non-JavaScript asset
behavior. Both integrations use content-addressed same-origin modules, while
the CSP retains exact hashes for the two intentional, stable inline scripts.
Deployment policy generation and verification reject inline module scripts;
content verification still requires exactly one actual same-origin telemetry
module per canonical page. Regression fixtures reject an injected inline
module as well as missing or duplicated analytics modules. CI additionally
builds with synthetic deployment observability configuration before its
ordinary verified build; no real environment values or credentials are used.

Verification: the original synthetic-env reproduction failed before the fix;
`npm run build:verified` passes with and without the observability fixture,
as do `npm run test:release`, `node scripts/test-content-verifier.mjs`, and
`npm run test:release:browser` (56 document checks at 1440px and 390px,
including actual CSP enforcement in a local browser). The fixed build remains
within the existing asset and JavaScript budgets. A fresh Vercel deployment
and live telemetry confirmation are still required.

Separate blocker: the GitHub Actions run for `0fc3b48` failed its `npm audit`
gate before building (seven advisories: three moderate, three high, one
critical, including Vite and parse5). The package registry is unreachable in
this editing environment, so the advisory remediation and locked-install
verification remain open; the audit gate must not be bypassed.
