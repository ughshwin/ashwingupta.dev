# Portfolio development guidelines

Apply this guide to fixes, features, and release changes on ashwingupta.dev. Keep the workflow proportionate to a static Astro portfolio. Prioritize credential hygiene, contact abuse prevention, mobile usability, accurate search and sharing metadata, and a fast initial render. The [Portfolio Design Reference](design-reference.md) governs enduring typography, design quality, accessibility, implementation references, and the 20 design exclusions; visual theme choices belong to the specific redesign brief.

## Fix the source of every issue

A fix is complete when the system that caused the issue has been corrected and the affected behavior has passed verification. A workaround is never a completed fix.

1. **Establish the failure.** Record what should happen, what happens, and where it happens. Capture the route or entry point, relevant input or state, and the environment that exposes it. Reproduce it on the appropriate build before editing. For intermittent issues, collect logs, traces, or equivalent evidence and identify the conditions that trigger it. Keep secrets and personal contact data out of reports.
2. **Complete root cause analysis before changing behavior.** Trace the failure through its actual path, such as authored content → shared data → layout → generated HTML → hosting configuration. Identify the earliest incorrect assumption, input, or contract and confirm it with evidence. Check why existing validation or tests missed it and which routes, components, or environments share the same cause. Document what remains unknown and continue investigating when the cause is unconfirmed.
3. **Correct the owner of the behavior.** Fix the canonical data, shared layout or component, application boundary, build generator, or hosting configuration that owns the failing rule. Update its affected consumers and handle existing data and supported states. Avoid page-specific overrides that hide a shared defect, duplicate sources of truth, arbitrary delays, swallowed exceptions, unchecked retries, and disabled tests. Preserve established behavior for unaffected callers. Handle retries, concurrency, and partial failures where applicable.
4. **Verify after development.** Run the original reproduction against the changed build and exercise adjacent behavior that could regress. Add or strengthen a focused regression test when the existing suite misses the failure. Prefer a test that fails before the fix and passes after it. Run the relevant existing checks plus `npm run build:verified` when shipped output changes. Use a browser for layout and interaction and a deployed preview for hosting behavior. A local pass does not establish a deployed result.
5. **Close with evidence.** Record the observed failure, confirmed cause, owning change, commands or environments checked, and their results. If verification is blocked, name the missing evidence and leave the affected outcome open. Keep the record in the implementation or PR notes. A small fix can use a few lines.

| Example | Source-level fix and proof |
| --- | --- |
| Several routes publish the wrong canonical URL | Correct the shared URL resolver or route data. Verify the generated `<link rel="canonical">`, sitemap entries, and deployed redirects agree. |
| The mobile drawer leaves the page unable to scroll | Fix how the drawer owns and releases scroll lock. Exercise close through the button, Escape, a navigation action, and a viewport change. |
| A contact key appears in sent-to-browser code | Revoke or rotate the exposed key promptly, assign its replacement to a server-only boundary, remove the client reference, and rebuild. Confirm the replacement is absent from public output and the server operation works. |

## Security and contact form hygiene

- **Client-side secret leaks.** Keep provider keys, CMS write tokens, and private API credentials in server-only configuration. Review Astro `PUBLIC_*`, Vite `VITE_*`, and client prefixes such as `NEXT_PUBLIC_*` in imported examples, plus any custom public prefix. Review generated JavaScript, inline data, and static output. Revoke and rotate exposed credentials, correct the source of exposure, and verify a fresh build. [Astro environment variables](https://docs.astro.build/en/guides/environment-variables/) and [Vite environment variables](https://vite.dev/guide/env-and-mode.html)
- **Contact spam and provider abuse.** If a contact form is added or changed, enforce rate limits at the server or hosting boundary and validate a bot-control token server-side if using Turnstile. A honeypot can support those controls. Verify accessible success and error states and ensure duplicates, rejected submissions, and temporary provider failures are handled with bounded retries and without repeat sends. Use a provider stub or test inbox for development. [Cloudflare Turnstile server-side validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)
- **Input validation and output handling.** Validate types, required fields, email format, and length or body limits on the server before sending mail or storing data. Render submitted text with context-appropriate escaping. Use a maintained HTML sanitizer when rendering intentional rich HTML. Keep application errors and logs free of credentials and unnecessary submission details. [OWASP input validation](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html)
- **Redirects and CORS.** Link the CV directly to its managed asset. Keep redirect destinations fixed or explicitly allowlisted. Keep custom endpoints same-origin by default and explicitly allow only required origins and methods when cross-origin access is needed. Verify canonical hosts and approved origins in the deployed environment.

## Performance and asset bloat

- **Media and fonts.** Review the largest build assets, including images in `public`, demo recordings, and font payloads. Size images for their rendered slots, use WebP or AVIF for appropriate raster imagery, compress videos, and reserve dimensions for images and embeds. Use a poster or click-to-load preview for heavy demos. Keep the original format when it is integral to the content or asset quality.
- **Motion and layout stability.** Follow the design guide. Keep essential content visible on first render. Check scrolling, layout shift, and interaction on a narrow mobile viewport with network and CPU throttling. Compare the affected routes against a baseline when changing scripts, fonts, media, or embeds. [Web.dev guide to layout shift](https://web.dev/articles/optimize-cls)
- **Dead dependencies and templates.** Reuse existing code and platform primitives. Verify packages and maintain the lockfile. Trace routes and imports before removing unused dependencies, template pages, sample posts, or placeholder components. Preserve canonical public routes and intentional redirects.

## SEO, metadata, and shareability

- **Social previews.** Verify route-specific titles, descriptions, canonical URLs, `og:title`, `og:description`, `og:image`, favicon, and applicable share metadata. Check that preview assets resolve from the deployed URL and inspect representative previews for LinkedIn, X, and WhatsApp where tooling permits. [Open Graph protocol](https://ogp.me/)
- **Indexability and headings.** Check production `robots.txt`, the sitemap and its canonical entries, and semantic `<h1>` and `<h2>` structure. Keep preview indexing policy scoped to previews. Verify generated discovery files through the existing SEO checks. [Google robots directives](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag)
- **Links and CV downloads.** Verify GitHub, live demos, social links, articles, and the actual CV asset. Check the deployed response, destination, file type, and filename. Replace localhost, empty `#` placeholders, dead staging URLs, and broken targets. Use real section anchors for same-page navigation.

## Production polish and observability

- **Mobile and cross-browser behavior.** Check at 390px and 1280px and at widths where the layout changes. Exercise narrow mobile layouts, sticky navigation, touch, and dialogs in representative mobile and desktop browsers. Use a device when platform-specific behavior matters.
- **Missing routes and failed integrations.** Keep the custom 404 useful and verify a missing route returns HTTP 404. Give widgets and embeds a stable fallback with a usable link or explanation for failed requests, blocked embeds, and unavailable JavaScript.
- **Analytics, uptime, and HTTPS.** Review the existing analytics before adding a provider. Keep analytics privacy-conscious and collect only what the portfolio needs. Verify the canonical domain, certificate, HTTPS redirect, and basic availability after hosting or domain changes. Reuse existing monitoring where it serves the task. [Vercel Web Analytics](https://vercel.com/docs/analytics) and [Vercel domain and DNS guidance](https://vercel.com/docs/domains/working-with-dns)

## 25 implementation traps to review

### Copy and credibility

1. **Leftover placeholders and fabricated metrics.** Search for filler, template names, sample people, fake testimonials, and invented performance claims. Trace published metrics to evidence and preserve its context.
2. **Generic AI-sounding copy.** Remove stock phrases such as “delve,” “tapestry,” “cutting-edge solutions,” and “passionate innovator.” Describe Ashwin's actual work and decisions in plain language.
3. **Unintended template attribution.** Remove placeholder branding, starter-kit favicons, and misleading author metadata. Preserve legitimate credits and license notices.
4. **Inconsistent dates, titles, or scope.** Reconcile the portfolio with the current résumé and LinkedIn whenever those facts change. Resolve discrepancies from the owner's records and update the canonical content data.
5. **Broken demos or misleading mock data.** Verify public demos and repository links. Provide a maintained case study or architecture write-up when a demo is unavailable. Clearly label examples or simulated data.

### Frontend, layout, and UX

6. **Theme flicker and poor contrast.** Resolve the supported initial appearance before first paint and keep state consistent across load, reload, system preference, and theme changes. Check contrast on every supported surface.
7. **Broken keyboard navigation and focus.** Use native controls, visible `:focus-visible` states, and a logical tab order. Verify Escape and focus restoration for dismissible dialogs and drawers.
8. **Unnamed icon-only controls.** Give social links, icon buttons, and theme toggles an accessible name via visible text or an appropriate accessible label.
9. **Custom cursors and scroll-jacking.** Preserve native pointer, trackpad, touch, text selection, and scrolling behavior.
10. **Conflicting overlays and scroll locks.** Use a coherent stacking order and tie scroll lock to the open overlay's lifecycle. Test sticky UI, menus, and modals at narrow widths and after dismissal.
11. **Unusable print output.** Check print and Save to PDF for the résumé and relevant pages. Keep content readable, remove transient controls from print, and verify that backgrounds or motion cannot hide text.

### Codebase, routing, and build

12. **Client-rendered static content.** Render copy, navigation, project work, and SEO content in Astro. Hydrate only interactive React islands that require client state. [Astro islands](https://docs.astro.build/en/concepts/islands/)
13. **Hydration mismatches.** Give the server and first client render the same data. Move browser-only reads, clock updates, and random values out of initial render when they would produce different HTML. Check for browser hydration warnings and layout jumps. [React hydration](https://react.dev/reference/react-dom/client/hydrateRoot)
14. **Case-sensitive imports and paths.** Match filename casing exactly and verify in the Linux CI build when changes affect imports, routes, or assets.
15. **Trailing slash and canonical redirect loops.** Follow the canonical host and trailing slash rules in the existing route configuration and data. Check redirects from apex, `www`, and legacy paths to ensure they reach the expected canonical document with no cycle.
16. **Public source maps.** Keep production JavaScript and CSS source maps out of served artifacts, including inline maps. Use private source-map uploads when diagnostics need them. Check generated output and hosting settings.

### Integrations, media, and external assets

17. **Fragile hotlinked media.** Serve permitted images locally or use an approved managed asset origin. Verify previews and alt text, and provide fallbacks where remote media is unavoidable.
18. **Unbounded external API calls.** Cache or fetch at build time when freshness allows. Apply explicit timeouts and bounded retries for runtime calls, keep credentials on the server, and handle quotas and outages gracefully.
19. **Heavy font loading.** Use the design guide's type system and keep only weights and subsets the site uses. Prefer self-hosted fonts where supported and verify initial text rendering and layout stability.
20. **Stale résumé assets.** Verify the canonical download path serves the current file. Use deliberate cache headers or versioned assets so replacing a file reaches visitors and CDNs as intended. Keep references in sync when the filename or format changes.

### Privacy and hosting hygiene

21. **Unexpected third-party tracking.** Prefer click-to-load facades or privacy-enhanced embeds. Review the network behavior before and after activation. Keep optional third-party requests and cookies out of the initial load where possible.
22. **Scrapable personal contact details.** Publish only the owner's intended public contact channels and details. Use a public alias or protected contact form when appropriate. Check accessibility and usability before any obfuscation.
23. **Missing security headers.** Review deployed `Content-Security-Policy`, `X-Frame-Options` or CSP `frame-ancestors`, `X-Content-Type-Options`, and `Referrer-Policy`. Define policy at the serving layer, introduce CSP deliberately, and verify that intended scripts, assets, and embeds still work under enforcement. [OWASP HTTP headers](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html) and [Vercel headers](https://vercel.com/docs/headers)
24. **Indexed or public previews.** Verify preview or branch responses carry `X-Robots-Tag: noindex` and confirm production remains indexable. Use deployment protection for previews that require access control. [Vercel environments](https://vercel.com/docs/deployments/environments)
25. **Dangling DNS records.** Inventory the canonical and legacy hostnames during hosting changes. Remove stale records at the authoritative DNS provider once their replacement is verified. Recheck ownership, routing, and HTTPS for the remaining hostnames. [Vercel domain and DNS guidance](https://vercel.com/docs/domains/working-with-dns)

## Existing verification and Vibe Check

| Change | Verification |
| --- | --- |
| Any shipped code or content | Run `npm run build:verified`. It builds the site and runs type, SEO, content, layout, and Vibe Check build checks. |
| Portfolio data, writing, or route generation | Use `npm run check:data`, `npm run check:seo:config`, and `npm run test:content:render` where relevant. After deployment, `npm run check:seo:live` verifies the canonical production site. |
| Browser UI, media, or motion | Verify changed routes at the affected sizes and states on the built site. Include keyboard, reduced motion, slow network, and integration failure where relevant. |
| Hosting or form changes | Verify the intended deployed environment's normal routes, headers, redirects, and error handling. Exercise form behavior with dummy submissions and a safe inbox or provider stub. |
| Vibe Check itself | Run `node --test tools/vibe-check/check-build.test.mjs` and `npm run check:vibe` against a fresh build. |

The repository's [Vibe Check integration](../tools/vibe-check/README.md) adapts Benav Labs' production-exposure guidance to inspect the generated `dist` directory locally. Run `npm run check:vibe` whenever you already have a fresh build. Its findings are filenames and rule names only. Use the checklist and deployed verification above for coverage outside the build directory. [Benav Labs Vibe Check security rules](https://github.com/benavlabs/vibe-check/blob/3afad9906096a4b236b0427ce407f599d93f690d/AGENTS.md)
