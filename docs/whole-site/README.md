# Whole-site portfolio studies

Open [Portfolio.html](Portfolio.html) in a browser. Pick a project or section from Preview, then change designs. The comparison keeps the selected destination. Search text, list filters and positions within a long case study reset when the design changes. On a phone the design names move into a menu.

[Portfolio.png](Portfolio.png) compares an introduction, project collection, case study and additional section in each design. [Walkthrough.mp4](Walkthrough.mp4) shows ten seconds per design in the same order. [Overview.png](Overview.png) and [Mobile.png](Mobile.png) show the six homepages at desktop and phone sizes.

## Choosing a direction

My pick is Gallery for the opening and Index for browsing. Limit the illustrated fan to a rotating selection. Keep one stable name and illustration for each project across the cover, index and reader. As the catalogue grows, an alphabetical list with outcomes costs much less scrolling than a wall of large covers. Let a reader switch to the visual collection when they want to browse. Keep Timeline in Experience so the career story stays available.

| Standalone study | Try this | What happens as the portfolio grows |
| --- | --- | --- |
| [Gallery.html](Gallery.html) | Cycle the fan, focus a cover and open the banking voice study. | The cover positions stay fixed. The illustrated collection becomes long, so a list view is worth adding. |
| [Index.html](Index.html) | Hover or focus project rows. Search for controla and assemble its routing model. | A persistent desktop profile leaves room for many rows. It is the quickest layout to scan. |
| [Orbit.html](Orbit.html) | Choose Research on the map, then open PINNs and adjust diffusion time. | Reserve the map for six selections. The filtered list holds the rest without crowding the labels. |
| [Journal.html](Journal.html) | Move from the lead feature to ScholarOS and the essays below the archive. | Four positions give the latest work editorial emphasis. Someone needs to choose the lead when it changes. |
| [Timeline.html](Timeline.html) | Choose 2024, return to 2026 and open the process dashboard. | The curve illustrates the career sequence. Its height has no quantitative meaning. Add year ranges if labels become crowded. |
| [Folders.html](Folders.html) | Choose Tools or Research, then change the filter and open PHYSCLIP. | Three broad folders stay small while their collections grow. Projects straddling several areas would benefit from additional tags. |

## Content and controls

The [main catalogue](../../src/content/portfolio/) at `a3b0686c4dd2c7f7c50d5eba8bbac6914fe7b6b2` and its [data module](../../scripts/portfolio-data.mjs) supply the work, results and profile. The [earlier studies](../motion-studies/README.md) provide the same case narratives, references and illustrations. The older [dev entrance](https://github.com/ughshwin/ashwingupta.dev/blob/aabf407d851df20d1d3ff0e60f67d4022c20d593/src/components/Entrance.astro) informed the optional map. A visitor can scroll to the entire catalogue without choosing anything on the map.

Every study carries the same 13 project and research entries, 47 results, eight experience and education entries, about text, awards, five recommendations, seven skills groups, three article links and contact details. Titles, lead copy, ordering and the grouping into five production projects, five tools and three research entries are editorial choices. Full articles, detailed project pages, downloads and third-party destinations still use the existing links. These are self-contained design snapshots. They do not change the Astro site or update automatically with the catalogue.

The three original illustrations sit inside their respective readers. The voice graphic shows three call stages, the assembly depicts a software routing decision, and the landscape illustrates heat diffusion. The catalogue covers are abstract, and the timeline dates are the data behind its control. The accompanying case text and measurements remain legible independently of the graphics. Playback starts on request. Escape closes the reader. Left and right arrow keys step through matching projects outside the sliders. On reduced motion, transitions resolve immediately. The standalone pages keep their basic project links and reading views without JavaScript. Interactive graphics and the comparison tool require JavaScript.

## Implementation references

Reviewed on 23 December 2026. The visual assets use original Canvas and SVG work with browser-native controls and animation. The embedded Geist font includes its license. No external runtime or gated source is bundled.

| Reference | Use in these studies |
| --- | --- |
| [React Bits, Source Stack](https://reactbits.dev/micro/source-stack) and [Tilted Card](https://reactbits.dev/components/tilted-card) | Separate the visible covers on focus. Keep the open text stable and provide focus and touch alternatives. |
| [Watermelon UI, Blog Section Blocks](https://ui.watermelon.sh/blocks/blog) | Combine the Journal lead, related stories and article list. Collapse the composition on phones. |
| [Kokonut UI, Table Of Contents / Scroll Index](https://kokonutui.com/docs/navigation/scroll-index) | Identify the current section in the navigation while retaining ordinary document scrolling. |
| [Apache ECharts, Aria best practices](https://echarts.apache.org/handbook/en/best-practices/aria/) | Keep values, units and outcomes in text alongside the evidence controls. |
| [Anime.js, Timeline](https://animejs.com/documentation/timeline/) | Coordinate each short interaction with one time value and cancel an interrupted transition before resuming. |
| [GetLayers, Headline Gallery](https://www.getlayers.ai/layer/headline-gallery) and [Blueprint Tabs](https://www.getlayers.ai/layer/blueprint-tabs) | Separate the main title from the illustrated fan and keep each chosen project tied to the matching reader and controls. |
| [NullMotion, public/sections.mjs at eca79b14ce8ac39343d0a1e1064145da229d7fe7](https://github.com/blixvip/NullMotion/blob/eca79b14ce8ac39343d0a1e1064145da229d7fe7/public/sections.mjs) | The planSections and beatStarts functions informed the walkthrough. Each ten-second segment has four beats covering the introduction, project collection, reader and another section. |

## Verification before export

A dark background on the body reproduced unreadable text in the original light studies. Those pages set the background on the root and left the reading layer transparent. This establishes a failure mode. The actual viewer that produced the report was unavailable. [Exploded.html](../motion-studies/Exploded.html) and [Heatfield.html](../motion-studies/Heatfield.html) now pair ink and surface colors on the root, body and main layer and declare the light scheme. The six new pages pair colors on the main layers and overlay too. The first gallery and folder iterations also obscured some labels. The revised fan aligns the outside titles away from overlaps, and the folders put each name on the exposed tab.

Playwright exercised the local HTML in Brave Chromium on Windows. Screenshot ratios use the lightest and darkest rendered pixels in representative text areas under a simulated dark body override and Chromium forced dark mode. A separate check inspected rendered HTML text colors against opaque solid ancestors, including expanded sections and readers. Neither check certifies every pixel, state, browser extension or device.

| Design | Lowest sampled screenshot ratio | Lowest checked solid surface ratio |
| --- | --- | --- |
| Gallery | 8.97 to 1 | 8.97 to 1 |
| Index | 6.41 to 1 | 5.67 to 1 |
| Orbit | 10.88 to 1 | 9.73 to 1 |
| Journal | 6.57 to 1 | 6.03 to 1 |
| Timeline | 10.95 to 1 | 9.11 to 1 |
| Folders | 6.77 to 1 | 6.09 to 1 |

- Verified widths from 320 through 1920 CSS pixels, including 390, 820, 821, 1280 and 1440. No horizontal page overflow appeared in the checks. Reviewed desktop and phone renders of the opening, collections and readers.
- Checked all 78 design and project combinations at 320, 390, 821 and 1440. Checked filters, no matches, reset, keyboard navigation, focus return, the mobile menu, case controls, no-script reading, two preview widths and switching designs while retaining the selected destination.
- Reviewed the typography and 20 exclusions in the [design reference](../design-reference.md). Text is present on arrival, scroll position is native, and illustrations respond to direct interaction.
- `npm run check:data` passed. Local portfolio destinations were checked against the existing build. Live external availability, physical devices, Safari and assistive technology remain unverified. The silent walkthrough decoded through all 1,440 frames at 1344 by 976 and 24 fps. No production source or deployment changed.

