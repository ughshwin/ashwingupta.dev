# Searchability and release operations

## Canonical content and generated discovery

The homepage is the canonical profile. Eight section entry points keep their
URLs and resolve to the same profile; their canonical is /. Twelve project
studies (eight /work, four /research), three essays and the /articles collection
are canonical alongside the homepage: 17 URLs at this release. The NCISCT
publication is a homepage/dialog entry and a publisher PDF, not another
canonical website document. All 54 historical redirects are generated from
the source route map and use permanent 301 responses on Vercel.

The source of truth is src/content/portfolio: profile.json, projects.json,
articles.json, publications.json, experience.json and reference-backed
documents. scripts/portfolio-data.mjs derives route and content facts; Astro
renders them, scripts/sync-seo.mjs synchronizes managed redirects,
scripts/sync-discovery.mjs generates the reading guide (including articles
automatically), and scripts/build-discovery.mjs creates RSS from rendered
Article schema. There is no checked-in manual sitemap. The sitemap index and
URL list are produced by Astro. No invented lastmod, changefreq or priority.

src/lib/structured-data.ts owns Person, WebSite and content entity references.
Employment titles and dates come from the canonical experience records.
Article dates carry their provenance in articles.json; do not replace them with
build/deployment dates. ScholarOS stays indexed as a case study, but its
private repository is not presented as public codeRepository evidence.

## Automated release gates

- npm run build:verified is the Vercel build command. It validates content
  data, generated diagrams, SEO, typed code, substantive rendered HTML,
  canonical discovery, link/asset/fragment references, ARIA target IDs,
  metadata, security.txt expiry, hosting policy, exposure and asset budgets.
- npm run test:release actively injects invalid sitemap, reading guide, RSS,
  redirect, security header and soft-404 cases to test the verifiers.
- npm run test:browser runs the Chromium suites. It requires Playwright
  Chromium, or CHROMIUM_PATH pointing to an installed supported Chromium.
  The release smoke test enforces the configured CSP on the built pages;
  platform-owned Vercel script endpoints are stubbed locally and checked via
  production hosting validation. It is not a live Vercel response test.
- npm run test:content:render exercises content mutations and restores the
  original source/build. Never run it concurrently with another build/test.
- GitHub verification installs from the lockfile, audits npm advisories,
  runs the verified build and regression fixtures, installs Playwright
  Chromium and runs the browser gates. Required branch checks need account
  configuration; a YAML file alone does not enforce branch protection.

The HSBC diagrams are server-rendered SVG artifacts from the original
authored Mermaid definitions. npm run generate:diagrams regenerates them
in an isolated offline browser. The source hash and diagram label must match
the canonical record, with unique SVG IDs and local references. The historical
renderer is a tooling-only bundle, never deployed; its precise patch version
is not established, and should be replaced with a pinned supported version
when registry access permits.

The Kaggle stats integration is explicitly parked (kaggle.json liveEnabled:
false). Recorded counts are retained, and the profile link is independent.
Re-enable only after verifying the exact endpoint, response schema, CORS
and freshness; add the Kaggle origin to CSP connect-src and rerun the home
browser tests. No API credentials are embedded.

## Hosting and post-deploy acceptance

The global Vercel security header rule enforces CSP, HSTS, frame protection,
nosniff, referrer and permissions policies. Executable inline scripts are permitted only by their exact SHA-256 hashes;
inline event attributes and unsafe-eval are forbidden. Inline styles are still
allowed for authored SVGs and runtime positioning. When intentional inline
script changes occur, run npm run build, npm run sync:csp, then npm run
build:verified; CI rejects stale or overbroad hash lists. The production checker
validates actual headers rather than assuming config equals behavior.

After a verified deployment, run:
1. npm run check:seo:live — canonical documents/aliases, slash redirects,
   crawler access and discovery.
2. npm run check:release:live — all configured redirects, apex and HTTP
   permanence, real 404/noindex, security headers, public CV and PDF,
   social images, font resources, static diagrams, contact URL.
3. npm run check:preview:live -- https://YOUR-PREVIEW.vercel.app verifies explicit
   preview noindex or protection if a deployment preview URL is available.
4. npm run check:external:live — public outbound HTTP health. Confirm
   provider challenges and intentional access-restricted links manually.
   Kaggle/ScholarOS crawler 404s do not establish that a public browser link
   is broken; known dead public URLs do fail the gate.

The GitHub production workflow runs these checks only after successful
production deployment events (or manually). IndexNow notification is last.
The live scripts do not deploy or modify accounts. Raw headers, HTTP/TLS
redirects, preview access protection and X-Robots-Tag, account-side domain
configuration, branch protection, Search Console/Bing ingestion and field
Core Web Vitals must be verified on the actual deployment. If the apex host
still returns 307, switch its Vercel domain redirect to permanent 308; the
new gate explicitly detects this. Do not average preview or staging
indexing into production reports.

## Evidence and privacy

The public contact email and existing location/identity are owner-supplied.
Consider a dedicated public disclosure alias if spam becomes an issue.
Keep security.txt contact operational and renew it before 2027-11-30.
Update the current CV and experience only from owner-approved facts.
Never invent publication dates, proof of cost/reliability figures or
independent endorsements. The previous Search Console exports (2026-09-10,
data through 2026-09-04) are historical; URL-level examples for the reported
404s were not supplied, so no speculative redirects were added.

The reading guide and robots policy aid discovery, not guaranteed indexing
or AI citations. Use the owner's Search Console/Bing properties to verify
chosen canonicals, submitted sitemaps and observed crawl/index coverage.
