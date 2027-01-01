# Section URL pinning — 2026-12-27

## Failure and route contract

Reproduced against built output at 1280×820: scrolling into About changed the active menu link but left the address at "/". The pre-fix regression failed on the first About transition. The same was true during project reading: the study rail changed active section, but its hash was only written on explicit clicks. The previous direct-home navigation flow inferred an alias from server-rendered body data; Vercel's section rewrites serve "/" and therefore cannot supply the actual browser alias in that data.

Retrieved https://www.ashwingupta.dev/sitemap-0.xml live (HTTP 200, application/xml, fresh fetch on December 27, 2026). Its 17 authoritative document URLs match the generated sitemap: root, /articles, three article documents, and twelve standalone work/research documents. The existing aliases in vercel.json, section-titles.json and the previous navigation data are homepage entries, not separate canonical documents. No sitemap, canonical tag, redirect, or hosting rewrite is changed. The consolidated Projects section uses /projects; /featured remains a valid legacy entry. Writing remains /#writing because /articles is a distinct canonical document.

| Homepage position | Pinned URL |
| --- | --- |
| Hero | / |
| About | /about |
| Experience | /experience |
| Projects | /projects |
| Impact | /impact |
| Skills | /stack |
| Writing | /#writing |
| Recommendations | /recommendations |
| Contact | /contact |

## Owning correction

- home.ts adds the existing public paths to the single ordered home section map. section-pins.js uses those anchors and the active reading line for both menu highlighting and address pinning, observes layout changes and scroll/resize, and cleans up with the existing Astro foreground lifecycle.
- The direct entry resolver uses the real browser pathname, handles legacy aliases and anchor links, honors filter query strings, and avoids snapping a restored matching section to its beginning during history traversal.
- navigation.js writes only a changed URL via replaceState, retains the query and Astro history state, and does not fetch a page or add entries on passive scrolling. Specific project/award anchors remain intact while in their owning section. The NCISCT modal retains its existing publication hash; on dismissal it returns to the catalogue project anchor.
- study-index.js updates the canonical project document's existing heading hash from the same active item as the index, including reverse and bottom-boundary scroll. Hidden tab headings remain excluded and the existing explicit tab activation and layout-settling behavior is retained. Articles use their existing generated H2 IDs; article index and external PDF remain separate.
- No UI layout, copy, type, theme, or motion pattern added. Existing native anchors, focus behavior, project filter context, and persistent corridor are retained.

## Verification

The dedicated test:url-pinning:browser regression runs on 1280×820 and 390×844 Chromium with mobile touch emulation. It checks every home section in both directions, no history growth or document navigations on passive scroll, matching active menu state, query preservation, physical wheel/touch-event scrolling, hero links/Back/Forward, direct entries under simulated live rewrites and local static routes, filtered project reading position, explicit project and publication links, all three article documents and reloadable heading hashes. The expanded test:study:browser checks URL/index synchronization and ordinary scroll on all 12 standalone studies, publication state and persistent navigation across all 13, at laptop/mobile widths and in both themes. The existing homepage, workbench, and consistency suites cover adjacent behaviors. This is local built-site verification with mobile emulation, not a deployment or physical-device test.
