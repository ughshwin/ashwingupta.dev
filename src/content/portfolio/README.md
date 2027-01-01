# Portfolio content

This folder is the source for the static Technical Review at `/`, its case studies and articles, structured data, redirects, RSS, and the crawler reading guide. Edit content here, then run `npm run build:verified`. The animated design and chooser are retired; their old URLs redirect to the static site.

## Where to edit

| Content | Source |
| --- | --- |
| Name, contact details, social profiles, location, default SEO | `profile.json` |
| Employment and education, dates, titles, contributions | `experience.json` |
| Project identities, visible names, destinations, repository URLs | `projects.json` |
| Project cards, tags, summaries, detailed bullet points | `project-details.json` |
| Featured and research narratives | `featured.json`, `research.json` |
| Impact values and categories | `impact.json` |
| Awards and achievements | `achievements.json` |
| Recommendations and attribution | `recommendations.json` |
| Skill categories and technologies | `skills.json` |
| Active work | `currently.json` |
| About pillars and principles | `about.json` |
| Article titles, summaries, tags, dates and date provenance | `articles.json` |
| Academic publication details | `publications.json` |
| Kaggle dataset identity and recorded fallback counts | `kaggle.json` |
| Full case studies, essays, page metadata and diagram definitions | `documents/*.json` |
| Section introductions, biography and interface wording | `copy/*.json` |
| Closing message | `closing.ts` |
| Layout-study summaries | `editorial.json` |
| Navigation and section titles | `navigation-*.json`, `section-titles.json` |
| Shared routes, resources, accessibility labels and runtime wording | `chrome.json` |
| Awwwards ribbon destination and accessible label | `recognition.json` |
| Home clock location and time zone | `profile.json` |
| Visitor airport codes and coordinates | `airports.json` |
| Crawler reading guide | `discovery/llms.template.md` |

The visitor clock uses the browser's time zone. With location permission, it loads the airport catalogue and finds the closest airport by great-circle distance in the browser. The catalogue is a 28 November 2026 snapshot of [OurAirports open data](https://github.com/davidmegginson/ourairports-data). It includes open airfields and seaplane bases with three-letter IATA codes and valid coordinates.

The `.ts` and `.mjs` files derive views and resolve references. They contain no separate career/project catalogue. Components retain markup, CSS, icons, layout choices, animation, event handlers and runtime fetch logic. Binary assets remain in `src/assets` and `public`; `src/lib/portfolio/assets.ts` maps stable content keys to bundled asset URLs.

## Shared facts and references

Featured, research, and published impact entries use `projectId`, matching a key in `projects.json`. The complete Projects catalogue and Impact ledger share `projectLabel`: the canonical `shortName` if supplied, otherwise `displayName`. The instruments catalogue owns evidence and visuals, not names. `title` is the fuller card title. Separate descriptive headlines in case studies retain the project identity.

Document and interface text can reference shared facts:

```json
{
  "canonical": "{{origin}}{{projects.hsbc-voice.href}}",
  "byline": "By {{profile.name}}"
}
```

Available reference roots are `profile`, `projects`, `articles`, `experience`, `currentEmployment`, `previousEmployment`, `kaggle`, `publications`, `chrome`, `editorial`, and `origin`. Unknown or circular references fail validation. Nested references resolve consistently in renderers and Node build tools.

`experience` is keyed by record ID. For historical copy, prefer `{{experience.skan.role}}` to `{{currentEmployment.role}}`; changing employer must not rewrite an earlier role. Each experience reference also exposes derived `period`, `startYear` and `endYear`. Profile name parts and initials derive from `profile.name`.

The current role is derived from the one professional experience record with `end: null`. The hero, timeline, profile metadata, layout studies and reading guide share it. The site publishes employment periods in the Experience timeline. Dates retain their authored precision, with `2024-06` giving a month and `2026-06-15` giving an exact day. Education also records `status`. An ongoing course can have an expected end date and must be excluded from `alumniIds`.

`schemaEmploymentIds`, `previousEmploymentId` and `alumniIds` in the profile explicitly select which experience records appear in those metadata contexts. If the current employer changes, update those references along with the employment records.

Project `metrics` contain canonical values shared by compatible Impact entries and case-study summaries. Distinct precision or formatting in an editorial sentence stays explicit: `~97%` and `97%` have different meanings. Project status wording lives in `copy/Projects.json.statusLabels`; `statusTone` selects rendering treatment independently of the wording. `secondaryCardOrder` controls secondary-card placement. A new project uses a catalogue identity plus its detail record; Featured and Research join through `projectId`.

Skills use readable records: a category has `id`, `label`, and `technologies`; a technology has `name`, an `icons` filename array under `public/logos`, and optional `detail`. New categories receive a default renderer color. Recommendations have stable `id` keys, so editing a person's name does not change their component identity.

Article `datePublished` is the publication fact. Display month/year, URL and page title derive from it, the slug/title, and the profile. `descriptionTemplate` is deliberately separate SEO wording from the index `excerpt`. Editing a title/date updates the index, document metadata and RSS; publication-date provenance stays in `source`. A case-study heading may be a longer editorial title than a project's shared label.

## Long-form content

Each `documents` file corresponds to a page or shared layout. `metadata` holds SEO fields and resource URLs; `blocks` holds visible text; `data` holds structured page metrics; `diagrams` holds Mermaid definitions. Filenames use `--` for route separators: `work--hsbc.json` supplies `/work/hsbc`.

Text around inline emphasis or code is split into fragments so that existing semantic markup and scoped styles remain intact. Change the fragment value to edit wording; preserve meaningful spaces between fragments. Adding a new paragraph, link, section or document still requires its rendering markup. The migration separates content from design; it does not introduce a visual page builder or CMS.

The Kaggle runtime only fetches live values when `kaggle.json` explicitly enables `liveEnabled`. It is parked for this release; recorded counts remain visible and accurately labeled. To re-enable it, verify the upstream API and update the hosting CSP allowlist, then run the home browser regression. The profile link is independent.

## Validation and generated files

- `npm run check:data` validates identities, dates, references, narrative stages, publication provenance and malformed-record rejection.
- `npm run build:verified` validates content, generates redirect/reading-guide outputs, builds the static site, and checks TypeScript, SEO, links, semantics, retired routes, the ribbon and protected diagrams.
- `npm run check:migration` compares the current build against the pre-migration snapshot. This is a historical audit: intentional future content edits will change that snapshot comparison. Normal builds do not freeze all prose.
- `npm run test:content:render` temporarily edits every rendered homepage section, shared metrics/identity and article title/date records, verifies the static pages and metadata/RSS, then restores the exact source bytes and rebuilds. Run it with no concurrent editing/build process.
- `npm run check:types` checks TypeScript.

`public/llms.txt`, managed redirects in `vercel.json`, and `dist/rss.xml` are generated outputs. Update their source here rather than editing those outputs. Redirect destinations must have real page templates. `npm run sync:seo` updates the checked-in discovery/redirect outputs without a full build.

`src/components/static/PortfolioHome.astro` renders the shared homepage directly without hydration. Longform page script/style blocks and Mermaid definitions remain protected. Rendered HSBC geometry is separately recorded at desktop and phone widths. Historical copy for retired layout studies remains in this folder for reference and is not served.
