# Assembly

Open [Assembly.html](Assembly.html) in a browser. The local file includes all the models, styles, font and scripts. The [47-second film](Assembly.mp4) follows a visitor from the [homepage](Assembly.png) through project selection and back. [Overview.png](Overview.png) shows the catalogue, three case studies, experience and writing. [Mobile.png](Mobile.png) shows the phone layout. [Models.png](Models.png) compares every project alongside the three additional section models.

## How to try it

- Drag the home model to turn it. Drag the scale underneath to seat the four parts. Reverse direction at any point or use the Assemble and Disassemble buttons.
- Select Research on the orange board to filter the work list. Work restores all 13 entries. Ordinary scrolling, the header and View work also reach the content.
- Move over a desktop project row to close the previous object and open the next one. Focus a row to preview it with the keyboard. On a phone, tap the row to go straight to the study.
- In the reader, select a part to see what that step does. Try Score in controla, compare Threaded and Async workers in HSBC voice AI and adjust the load in PINNs. Left and right arrows follow the filtered list. Escape returns to the caller. Slider keys still adjust the focused input.
- Select a drive in Experience or a ring under Tools and languages to open the matching entry. Select one of the three books to highlight its essay. Use Reassemble in the footer to return to the closed homepage model.

## Design and scope

The home object is a section index. The number of plates stays fixed as the catalogue grows. The project models share mechanical parts and have different covers, internal layouts and labels. Their shapes illustrate software responsibilities. They are conceptual models. For instance, the speaker illustrates the path from audio to a transcript to inference. Actual results sit beside the illustration and retain their units. Keeping the results, recommendations, about text and contact information in ordinary HTML lets visitors get the facts directly.

This is a standalone design study based on [Exploded](../motion-studies/Exploded.html). The [Index snapshot](../whole-site/Index.html) supplied the catalogue, case text and sections. [Voiceprint](../motion-studies/Voiceprint.html) supplied the existing project controls and licensed Geist font. The portfolio content comes from [the catalogue](../../src/content/portfolio/) and [its data module](../../scripts/portfolio-data.mjs) at `a3b0686c4dd2c7f7c50d5eba8bbac6914fe7b6b2`. The snapshot keeps all 13 studies, 47 result entries, eight work and education entries, three essay links, seven skills groups, five recommendations, about text, awards and contact links. Full project pages, complete essays, the CV and external destinations use the existing URLs. The new three-part summaries, order, grouping and physical illustrations are editorial choices.

The page runs independently of Astro. It does not update automatically or change the deployed site. If adopted, move the section and project keys into the portfolio data, generate the text in Astro and keep the viewer as a client-side enhancement. An additional project can reuse an existing housing and use three new labels and explanations. Keep an ordinary list as the primary route for longer collections.

## Implementation notes

A shared WebGL 2 renderer draws original geometry with depth testing, material shading and picking by part ID. It retains at most six models in GPU buffers. Each viewer has its own separation, orientation and selection. Motion runs on direct interaction and stops at rest. The same separation value sets the positions of the screws, plates, shadows, guides and leader lines. The text stays visible throughout. Reduced motion applies the final state immediately. Without WebGL the page uses a simplified Canvas drawing with labels and the separation control. Without JavaScript the section links, expandable text and case studies still work.

| Reference | Application |
| --- | --- |
| [React Bits, Source Stack](https://reactbits.dev/micro/source-stack) | Pull one item out of a group on selection while leaving the other items in context. |
| [Watermelon UI, Blog Section Blocks](https://ui.watermelon.sh/blocks/blog) | Pair a list of articles with a single illustration, then stack both on phones. This follows the [earlier review](../whole-site/README.md). The live page was unavailable on recheck. |
| [Kokonut UI, Scroll Index](https://kokonutui.com/docs/navigation/scroll-index) | Mark the current section in the main navigation as the reader scrolls. |
| [Apache ECharts, Accessible Rich Internet Applications](https://echarts.apache.org/handbook/en/best-practices/aria/) | Keep quantities and labels available in text and put explanations next to the interactive evidence. |
| [Anime.js, Timeline](https://animejs.com/documentation/timeline/) | Use one progress value per assembly, cancel interrupted movement and resume from the current position. |
| [GetLayers, Process Layers](https://www.getlayers.ai/layer/process-layers) and [Blueprint Tabs](https://www.getlayers.ai/layer/blueprint-tabs) | Synchronize part selection with the active explanation. Keep leaders outside the model so visitors can also click text. |
| [NullMotion, public/sections.mjs at eca79b14ce8ac39343d0a1e1064145da229d7fe7](https://github.com/blixvip/NullMotion/blob/eca79b14ce8ac39343d0a1e1064145da229d7fe7/public/sections.mjs) | The separation of `planSections` and `beatStarts` informed the recording. A timed cursor and a frame clock drive the same controls as the page. |

## Verification before export

In the earlier light designs, a dark body override showed through transparent content. This prototype assigns the surface and ink together on the document, main reading areas, reader overlay and dark sections. Brave Chromium on Windows rendered the standalone file with both a simulated dark body override and Chromium forced dark mode. The lowest sampled screenshot ratio was 5.95 to 1 in each run. A separate check of 888 rendered text instances against their nearest opaque background, including expanded details and all readers, also found a minimum of 5.95 to 1. These are spot checks in one browser engine.

An initial resize from a wide viewport to a narrow one left offscreen shadows sized to the previous model. This added four pixels to the page at 320 pixels and nine at 681. Constraining the shadow to its own viewport fixed the overflow. The phone illustration also has its own gutters. An earlier pointer entry handler changed the selected project when scrolling moved a row under a stationary cursor. Preview now follows deliberate pointer movement or keyboard focus.

- Tested 17 widths from 320 through 1920 pixels. Opened every case and selected each of its three stages at 320, 390, 681, 821, 1280 and 1440 pixels. Checked the full sections and the ends of the page on phone and desktop layouts.
- Verified the four home destinations, model picking, rotation, drag, intermediate motion and reversal, the mobile menu, search, category counts, no results, reset, keyboard focus return, reader navigation, expand and collapse, and the three evidence controls.
- Confirmed the separate no-WebGL fallback and opened and closed every case without JavaScript. Checked internal fragments and portfolio destinations against the local build. Reviewed the visible interface against the [design reference](../design-reference.md), including typography and all 20 exclusions.
- `npm run check:data` passed. The silent H.264 walkthrough decoded through all 1,128 frames at 1504 by 828 and 24 frames per second. Live external availability, physical phones, Safari and assistive technology remain unverified. No shipped source changed.

