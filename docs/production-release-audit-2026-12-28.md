# Production release audit — 2026-12-28

**Target:** https://www.ashwingupta.dev/  
**Candidate:** local working tree on `main` at base commit `a3b0686` (already dirty before audit).  
**Verdict:** discovery and static build pass; **full release sign-off is withheld** until the outstanding reliability, security, dependency and browser checks are closed.

This audit covers nonvisual product quality. It is not a redesign, penetration test, WCAG certification, search-indexing report or proof of field performance. The deployed website is not the same revision as the local candidate: the live homepage still reports the Technical Review edition, while the local candidate emits the Instruments/corridor layout; the live HSBC description and the llms.txt section labels also differ. Do not use the live site pass as evidence that the local redesign has been deployed. No deployment, external account change, IndexNow submission or shipped-source fix is part of this audit.

## 1. Evidence summary

| Area | Local release candidate | Current public origin |
| --- | --- | --- |
| Verified build | PASS: build, data, types, exposure, SEO, content, static layout, corridor geometry | Deployed revision differs |
| Sitemap index and child sitemap | PASS: XML parsed; 17 unique nonempty canonical URLs, matching generated documents | PASS: both endpoints HTTP 200/application/xml; 17 unique canonical URLs |
| llms.txt | PASS: generated from canonical facts/template; all 17 canonical documents; 4 external references | PASS: HTTP 200/text/plain; exactly the same 17 internal destinations as sitemap |
| robots.txt | PASS: absolute sitemap index URL, crawl allowed, seven crawler policy checks | PASS: HTTP 200/text/plain, Allow: / and correct sitemap declaration |
| Canonical URLs | PASS: one self-canonical per 17 documents; eight home aliases canonicalize to / | PASS: 17/17 destinations HTTP 200, exact declared canonical, one H1 and index/follow meta |
| RSS | PASS: parsed XML, three articles, publication-derived timestamps, GUIDs and autodiscovery | PASS: HTTP 200/application/xml; three expected GUIDs |
| security.txt | PASS: contact, canonical entries and expiration 2027-11-30 | PASS: HTTP 200/text/plain; same expiration |
| IndexNow | PASS: ownership file emitted; dry-run and fixture tests | HTTP 200/text/plain; live key equality and submission not verified |
| Redirects | PASS: 54 unique configured sources, eight rewrites; no overlapping sources, missing targets, redirect chains or cycles in local redirect graph | Sampled apex, slash-variant and legacy project URLs eventually reached canonical destination; initial status/permanence and full redirect inventory not verified |
| 404 | PASS: custom document, noindex; known absent paths excluded from sitemap | PASS: synthetic missing path returned HTTP 404 and noindex with custom H1 |
| Internal links/assets | PASS: 26 canonical/alias/404 documents, 1,200 anchor elements, 757 image elements, 87 unique referenced local assets; no missing concrete href/src/poster/component/renderer URL or checked fragment | All sitemap destinations resolve; full deployed resource crawl not completed |
| Metadata | PASS: unique titles/descriptions, shared identity JSON-LD, article dates, page/author images, OG and canonical fields agree | PASS: every canonical page exposes title, description, H1, canonical and appropriate schema types |
| Public downloads | PASS: CV DOCX is 27,590 bytes, proper generated path and filename, current employer and project data present; PINNs PDF and OG JPEG exist | PASS: CV HTTP 200 DOCX MIME; PINNs whitepaper HTTP 200 PDF; social image HTTP 200 JPEG |
| Static accessibility checks | PASS: 0 duplicate IDs, missing ARIA reference IDs, unlabelled inputs, missing img alt attributes or obviously unnamed buttons/links; 45 inputs and 535 buttons across 26 documents | Keyboard, focus, assistive technology and contrast not certified |
| Security exposure | PASS: Vibe Check and its four fixture tests; no flagged exposed keys, env/git files or source maps in fresh build | Raw response security headers, TLS policy and preview access are not independently verified |
| Dependency vulnerabilities | Manifest and root lockfile dependencies/engines agree; npm ls succeeds | npm audit blocked by registry DNS; vendored Mermaid is outside npm advisories |
| Browser / runtime | Source reviewed; existing browser test attempts blocked by browser launch | Browser/mobile/keyboard/failure scenarios and Core Web Vitals not certified |
| External links | 11 unique outbound HTTP(S) destinations in parsed HTML; one private repo intentionally linked | 9 returned 200; Kaggle profile and private ScholarOS returned 404 to crawler; Kaggle dataset returned 200 on separate check |
| Contact / privacy | Public email alias, no application contact-submission endpoint; Vercel analytics and speed insights islands; Kaggle fetch omits credentials | Runtime cookie/network and analytics dashboard review outstanding |

The local crawl scanned HTML with parse5, checked URLs against the generated filesystem, and followed same-site fragment IDs when the target document was in the inspected set. It included all eight alias pages plus the 404. It was not a browser network waterfall, CSS URL/srcset parser or exhaustive dynamic DOM crawl. The three href-less elements on each homepage/alias are two closed publication-dialog navigation anchors initialized by `sequence()` and one explicitly hidden workbench supporting-section anchor. They are not empty sitemap entries or discovered broken concrete links; their interactive behavior remains to be verified.

### Canonical inventory (17 / 17 verified remotely)

- `/`
- `/articles`
- `/articles/the-layer-nobody-talks-about`
- `/articles/the-space-between-stars`
- `/articles/what-it-takes-to-leave-a-system-alone`
- `/research/controla`
- `/research/physclip`
- `/research/pinns`
- `/research/scholaros`
- `/work/agent-control`
- `/work/ashwingupta-dev`
- `/work/azure-infra-docs`
- `/work/here-app`
- `/work/hsbc`
- `/work/pageindexollama`
- `/work/process-dashboard`
- `/work/skill-recommendation-engine`

The NCISCT publication is an inline catalogue item and external paper, not a separate local canonical document. The eight homepage section aliases are intentionally excluded from the sitemap; adding duplicate URLs, hash entries or redirects to the sitemap would be a regression. There are no empty, blank, duplicate, fragment or query-string sitemap entries observed.

## 2. Prioritized findings and owners

### P1 — Release blockers

**A01 — Unbounded HSBC diagram initialization retries (confirmed candidate defect).**

- Evidence: `src/pages/work/hsbc.astro`, `tryInit()` (inline script in generated HSBC page) schedules another timer every 30 ms whenever `mermaid` is undefined. It has no deadline, bounded retry count, error state or single-in-flight guard. A lost/blocked script leaves the page polling indefinitely. An Astro page-load event can start a second chain.
- Reproduction: executed the actual emitted inline owner script in a Node VM with a stub document on `/work/hsbc`, no Mermaid global, and an instrumented timer queue. After 100 callbacks (3,000 ms simulated), 101 timers had been scheduled and one remained pending at a 30 ms cadence. Dispatching astro:page-load while pending produced two pending timers. Moving the stub route to /articles stopped subsequent callbacks. This is a deterministic control-flow reproduction, not a timed browser measurement.
- Root cause: library readiness is represented by global polling instead of a route-owned, single-flight loading lifecycle with a terminal error state.
- Why existing checks missed it: the build/static diagram contract verifies presence and source preservation, not script failure; browser execution was unavailable during this audit.
- Owner/fix: replace the polling with a single load promise, explicit error/timeout handling and teardown on route removal. Preserve both diagrams/tab sources and give a textual fallback on failure. Avoid retries on a permanently failed fetch.
- Acceptance: block the vendor request in browser; verify that all text and tab content remain readable, an accessible diagram-unavailable state appears, no repeat timer/request continues, and navigation/re-entry works. Run diagram, study and verified build checks.

**A02 — Security header policy is not explicitly defined (confirmed configuration gap; actual deployed headers unknown).**

- Evidence: `vercel.json` sets only Content-Type on security.txt and immutable Cache-Control on /_astro/*. No explicit CSP, frame-ancestors / X-Frame-Options, nosniff, Referrer-Policy or Permissions-Policy is configured.
- Root cause: serving policy is not codified/tested at the hosting boundary. Vercel/browser defaults may cover some headers; absence from the file does NOT establish absence on production.
- Owner/fix: inventory actual preview/production headers; explicitly configure relevant defense-in-depth controls. Start CSP in report-only and validate legitimate inline Astro/theme scripts, Mermaid, first-party fonts, analytics, Kaggle metadata, and permitted PDF embeds; use hashes or an appropriately reviewed policy. Set frame embedding, MIME-sniffing, referrer and permission policy deliberately. Verify HSTS/HTTPS at Vercel; do not blindly duplicate host-managed headers or break chart/PDF functionality.
- Acceptance: normal HTML, docs, error pages and asset responses have intended headers; no CSP violations on supported workflows; deployment preview and production verified independently. OWASP reference below.

**A03 — Browser, advisory and hosting release gates are incomplete (confirmed verification gap).**

- Evidence: `npm run build:verified` and the local GitHub verification workflow do not invoke the existing browser suites, npm advisory audit, full external link check or deployed security-header probe. A successful local build can therefore miss accessibility, runtime, dependency or hosting regressions.
- Reproduction: direct Playwright default failed for missing bundled browser; explicit installed Edge launch exited before a page opened (crashpad pipe error). URL pinning, home and study suites did not execute assertions. Direct live verifier reported 0/82 passed due to DNS ENOTFOUND, not failed HTTP responses. npm audit also failed due to registry DNS ENOTFOUND. Independent Firecrawl recovered public page/discovery evidence but no raw response headers or redirect codes.
- Root cause: build validation is primarily static and the audit execution environment lacks network/browser support; CI does not make the runtime/security tests mandatory.
- Owner/fix: run a clean locked install and verified build in Linux CI, install Playwright Chromium with dependencies, execute new/old browser suites, automated axe checks and offline/script-blocking scenarios. Run dependency audit and all live checks from a network-enabled environment. Add release checks for actual headers and redirects. Keep real IndexNow submission restricted to successful verified deploys.
- Acceptance: clean commit passes CI and 82 direct HTTP checks; tested browser desktop/mobile navigation, reduced motion, keyboard flows and failure handling; review advisories and documented exceptions; exact built revision verified on deployment. Do not mark blocked tests as passing.

### P2 — Production improvements

**A04 — HSBC route eagerly loads a large unmanaged vendor bundle (confirmed).**

- `public/vendor/mermaid.min.js`: 3,339,532 bytes raw, 1,002,040 bytes when locally gzipped. The generated `/work/hsbc` HTML has an ordinary external script src with no async/defer; this is a route-specific payload, not a homepage payload. It is outside package.json/package-lock.json, so npm audit cannot assess it. The repository records a file hash in design baselines but the inspected vendor directory has no separate version/license manifest; the file entered history in `fc620be`.
- Root cause: legacy diagram rendering ships a pre-bundled script directly from public/. Preserve diagram fidelity while moving the vendor to a pinned, licensed, tracked dependency and deferring loading to the owning diagram interaction/visibility; use a static render where suitable. Keep a documented version/hash and include it in supply-chain checks.
- Verification: compare cold route JS bytes and execution cost, verify both tabs and every diagram at supported widths, and simulate load failure. Local gzip is not actual deployed transfer size.

**A05 — Kaggle integration cannot presently substantiate live freshness (observed crawler failure, not a confirmed universal outage).**

- Repeated remote requests to the Kaggle profile and the exact /api/v1/datasets/view endpoint returned 404, but the Human Faces dataset page returned 200 and itself links to that profile. This may be crawler/API access behavior; do not assume the profile is deleted or rename without owner evidence.
- `src/lib/kaggle-stats.ts` has a 10-second timeout, one in-flight request, visible/online gating, cleanup, response validation and recorded/stale fallback. The recorded counts in `kaggle.json` lack a source date; live state depends on an external anonymous browser CORS response. Current values cannot be certified as live from this audit.
- Owner/fix: inspect the real browser request and response with current production origin. If unavailable, use an explicitly dated recorded value or an authorized cached metadata pipeline; do not mislabel it live. Add a stable directly verified dataset source link (dataset URL worked) and test success, API failure, offline and re-entry.
- ScholarOS's private repository returned 404 unauthenticated. That is expected given its documented private status; schema omits public codeRepository and link has nofollow/access-required aria label. For public users, prefer a visible access-required label or case-study evidence rather than presenting it as open source.

**A06 — Discovery/link validation is susceptible to future omissions (confirmed verification gap, not today's broken sitemap).**

- `scripts/verify-content.mjs` skips falsy hrefs. `scripts/verify-seo.mjs` checks expected canonical URLs and recognizable www Markdown links, not all empty/malformed links, duplicate reading-guide destinations, or external links. `llms.template.md` manually enumerates article links and descriptions even though the catalog owns those records.
- Root cause: the verifier tests presence of known items rather than a complete parsed link contract. Integrate strict Markdown link validation; assert exact sitemap/guide URL parity including duplicates and nonempty link labels; explicitly whitelist intentionally disabled controls and test that every exposed navigation anchor has a valid destination. Generate the article list from canonical article data. Check resource URLs/ARIA references in aliases and 404, and external destinations with reasonable retry/timeouts and explicit private/blocked exceptions.
- Acceptance: mutation tests with empty href, empty Markdown destination, duplicate guide entry, broken asset and malformed/unknown canonical URL fail; valid intentionally hidden placeholders continue to work.

**A07 — Lightweight asset inventory has obvious cleanup candidates (confirmed size / suspected dead assets).**

- Entire dist contains 267 files and 11,198,752 bytes (~10.68 MiB). Homepage raw HTML 168,141 bytes; locally gzipped 35,541 bytes. Canonical documents range 30,370–168,141 raw bytes. React client chunk is 212,836 raw / 65,804 gzipped bytes. The public tree includes a 2,184,121-byte SIPP PNG and a second ~256 KiB SIPP variant not directly referenced in generated HTML; the old assets are shipped merely because public/ is copied.
- Root cause: static public assets are not tree-shaken; historical and current references coexist. Trace all CSS/JS/dynamic references before removing or compressing any file (the HTML scan alone is not proof of dead asset).
- Owner/fix: establish per-route performance budgets, inventory/trace asset reachability, compress retained source images, and investigate analytics-only React hydration and unused font outputs. Preserve the approved experience; do not infer CWV from local gzip. Verify Lighthouse on mobile throttling/desktop and field data from Speed Insights/CrUX where available. Require no regressions to route behavior.

### P3 — Lower-risk polish / hygiene

**A08 — Social-sharing and mobile metadata completeness.**

- All 17 generated pages use the same existing JPEG, whose actual 1728 x 910 dimensions match OG metadata. Route-specific title/description and OG URL agree. All pages omit `twitter:image:alt`; the existing apple-touch-icon.png is shipped but not explicitly linked in HTML. Some meta descriptions are long (PINNs 228 characters; Process Dashboard 192); search engines may rewrite/truncate them, not a broken indexability rule.
- Owner: `src/layouts/InstrumentsLayout.astro` and canonical page content. Add X image alternative text from the existing OG alt source; link the existing Apple touch icon if intentional; consider shorter route descriptions and validate representative share previews. Change images only if requested.

**A09 — Operational documentation drift and explicit sitemap freshness.**

- `SEO.md` still reports 15 canonical URLs and a legacy route map even though the current inventory is 17 and `src/content/portfolio` owns canonical data. Astro sitemap declares weekly changefreq for all documents and 0.7/1.0 priorities. These are not defects in sitemap validity; Google does not use these two elements. Omitting fabricated lastmod is correct.
- Owner: canonical discovery generator and operational docs. Update the stale count/source path, avoid speculative change-frequency metadata (or omit optional tags), and add lastmod only from trustworthy content-change provenance, not build time.

**A10 — Public identity, contact and publication facts need an owner review cadence.**

- CV and rendered profile reflect current employer/project. Public email is intentionally used for contact and security disclosure, but also appears in every Person JSON-LD and is scrapable. No contact form/provider secret is present in the inspected static candidate. Public profiles and performance claims are not independent proof of all career metrics.
- Owner: profile content record, current CV source, security-contact policy. Confirm intended public email alias and location, verify dates and metrics against owner-approved records, and periodically refresh CV and security.txt (expires 2027-11-30). Consider a dedicated public alias if abuse becomes an issue. Actual security inbox delivery/analytics retention settings are not checked. Do not invent or exaggerate results.

## 3. External destination evidence

| Destination | Observed status | Interpretation |
| --- | --- | --- |
| Awwwards portfolio | 200 | Nominee page resolves |
| IJISET published paper | 200 | Returned PDF; publisher title corroborated |
| GitHub profile | 200 | Ashwin Gupta profile |
| LinkedIn profile | 200 | Profile returned; provider response format markdown |
| Kaggle profile | 404 twice | Audit request unsuccessful; corroboration needed |
| Kaggle Human Faces dataset (separate check) | 200 | Public dataset page and author/profile link |
| Kaggle dataset stats endpoint (separate check) | 404 | Live API reachability not established |
| Google Maps city link | 200 | Final Google Maps Bengaluru URL |
| PHYSCLIP repository | 200 | Public repository |
| CellStrat article | 200 | Newsletter article resolves |
| ScholarOS repository | 404 | Expected private/access-restricted endpoint |
| Portfolio source repository | 200 | Public repository |
| PageIndexOllama repository | 200 | Public repository |

External HTTP outcomes are from remote scraper observations, not authenticated access or a guarantee of every browser/provider's response. No account access or change was performed.

## 4. Commands and results

| Command / check | Outcome |
| --- | --- |
| `npm run build:verified` | Exit 0; 17 canonical documents, 8 home aliases, 54 redirects, 13 project catalogue records, 3 articles, 39 content documents |
| `npm run check:seo:config` | PASS, generated SEO and reading guide match canonical inputs |
| `npm run test:content:render` | PASS, temporary source mutations propagated and original source/build restored |
| `node scripts/test-seo-verifier.mjs` | PASS, positive/negative fixture assertions |
| `node scripts/test-content-verifier.mjs` | PASS, positive/negative fixture assertions |
| `node scripts/test-indexnow.mjs` | PASS; real submission deliberately not performed |
| `npm run notify:indexnow:preview` | PASS; submitted=false |
| `node --test tools/vibe-check/check-build.test.mjs` | 4/4 pass |
| `npm ls --depth=0` | Exit 0; local extraneous @fontsource-variable/geist (self-hosted output font exists); clean install still needed |
| `npm audit --omit=dev --json --fetch-retries=0 --fetch-timeout=10000` | BLOCKED, registry DNS ENOTFOUND |
| `npm run check:seo:live` | BLOCKED, 82 fetch failures due to DNS ENOTFOUND before HTTP; independent remote checks above |
| `npm run test:url-pinning:browser` | BLOCKED, missing Playwright Chromium; installed Edge launch also exited |
| `npm run test:home:browser`, `npm run test:study:browser` | BLOCKED, installed Edge launch exited before assertions |
| Independent parse5/URL/asset/ARIA pass | PASS for concrete local URL targets and checked semantics; href-less dialog controls noted |
| Independent XML parse | PASS sitemap 17, RSS 3 |
| Independent remote crawl (Firecrawl, maxAge=0) | PASS 17 canonical HTML pages, sitemap/guide parity, discovery/document endpoints, genuine 404; sampled redirects reached expected final destinations, initial statuses not exposed |
| Node VM failure-path test for actual generated Mermaid script | FAIL under missing dependency, deterministic unbounded timer reproduction A01 |

## 5. Release closure checklist

- [ ] Fix A01 and reproduce failure-path test before/after; verify preserved diagrams and normal interactions.
- [ ] Establish actual hosting header policy and close A02. Test production and preview indexing, apex and HTTP-to-HTTPS redirect permanence, cache policy and TLS certificate from a network-enabled host.
- [ ] Make runtime/security gates mandatory and run clean CI on the intended commit, including dependency scan, vendored code provenance, URL pinning and mobile/desktop keyboard/reduced-motion checks. Add axe and offline/failure checks; manual screen-reader and print spot checks still needed.
- [ ] Confirm Kaggle profile/API in a real browser. Ensure fallback counts have dated provenance and can never be mislabeled live.
- [ ] Reduce or defer heavy HSBC vendor payload without changing authored diagram content; verify performance budgets with mobile/desktop lab measurements and available field data.
- [ ] Strengthen link/discovery checks, including actual link targets and asset availability, and update stale operational docs.
- [ ] Deploy only after clean verification. Run direct live checker from a network-enabled environment; confirm exact version, true missing-route HTTP 404, all redirects and headers; verify actual production CV/share asset response.
- [ ] Inspect current Google Search Console/Bing chosen canonicals, sitemap ingestion and actual crawl/index coverage; review Vercel Speed Insights and analytics/uptime. These account-side results were not available in this audit. Run IndexNow only after release verification.

The local audit did not discover an empty sitemap entry or broken canonical document. Current discovery assets are healthy; additional discovery files such as llms-full.txt are optional and should not be added just for perceived SEO. Neither crawler-access checks nor any sitemap guarantee indexing, ranking, rich results, or AI citations.

## References

- Repository: docs/development-guidelines.md; astro.config.mjs; vercel.json; scripts/verify-seo.mjs; scripts/verify-content.mjs; scripts/verify-seo-live.mjs; scripts/build-discovery.mjs; scripts/sync-discovery.mjs; src/layouts/InstrumentsLayout.astro; src/pages/work/hsbc.astro; src/lib/kaggle-stats.ts; .github/workflows/searchability*.yml.
- Public evidence: https://www.ashwingupta.dev/sitemap-index.xml ; https://www.ashwingupta.dev/sitemap-0.xml ; https://www.ashwingupta.dev/llms.txt ; https://www.ashwingupta.dev/robots.txt ; https://www.ashwingupta.dev/rss.xml ; https://www.ashwingupta.dev/.well-known/security.txt .
- [OWASP HTTP security headers](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html) and [CSP guidance](https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html).
- [Vercel response headers](https://vercel.com/docs/headers/response-headers): generated preview deployment URLs receive noindex by default; custom branch domains may not. Verify actual response rather than assuming either outcome.
- [Google sitemap guidance](https://developers.google.com/search/blog/2023/06/sitemaps-lastmod-ping): Google does not use priority/changefreq; reliable lastmod values matter.
