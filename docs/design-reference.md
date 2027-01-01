# Portfolio design reference

Use this guide for every redesign change on ashwingupta.dev, including the homepage, case studies, shared navigation, copy, and interaction states. It defines lasting typography, content, accessibility, interaction, and implementation requirements, not a visual theme. Apply the requirements when adapting a library example or an older portfolio layout.

## Visual direction and accessibility

- Choose the visual direction for the specific design brief. No palette, color values, surface treatment, color-coverage ratio, or light/dark appearance is mandated by this guide. Existing implementations and historical references illustrate past decisions; they do not establish future requirements.
- Centralize visual values in the shared theme or component that owns them. Map components to semantic roles for canvas, secondary surface, foreground, action, link, boundary, and focus. In the existing [portfolio stylesheet](../src/styles/portfolio-theme.css), review callers when changing any shared role.
- Check WCAG AA contrast in the rendered state, including hover, focus, overlays, and chart labels. Require at least 4.5:1 on regular text, 3:1 on large text, and 3:1 on required control boundaries and meaningful graphics. Keep focus indicators visible on every supported surface, and do not use color alone to convey information. [W3C text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [W3C non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)

## Layout, type, content, and motion

| Area | Design rule |
| --- | --- |
| Hero | Lead with Ashwin's name, role, and the work he wants visitors to see. Use one upright headline and one primary action, with a specific label such as **View work**. Use a project visual when it helps explain the work. |
| Work and case studies | Choose layouts that suit the content and keep reading order, alignment, spacing, and hierarchy consistent. Show the project, Ashwin's role, the engineering decision, and the outcome when documented. Use existing project imagery, diagrams, and evidence where they clarify the story. |
| Type | Use **Geist** as the working typeface. Use regular body text (400), medium labels (500), and semibold headings (600). Start with 36/40px for the mobile page title and 60/60px on wide screens, 24/32px or 36/40px for section headings, 16/24px for body, and 14/20px for metadata. Use sentence case and wrap headlines at meaningful points. |
| Spacing and shape | Use consistent gutters and a shared spacing scale. Choose component geometry and separation to support reading, grouping, and interaction; keep these decisions consistent within the active design. |
| Copy and evidence | Write specific, plain sentences. Use performance figures, outcomes, dates, client names, and testimonials only when supported by supplied or published evidence. Omit an unverified number and describe the documented work in words. |
| Interaction | Style default, hover, focus, pressed, and selected states where applicable. Add clear loading, empty, and error states for controls that need them. Use text, underline, shape, or position to reinforce a state indicated by color. |
| Motion | Keep page content visible from the first render. Limit motion to useful feedback such as opening a media viewer, moving a selection indicator, or responding to an explicit control. Use CSS for simple transitions and respect `prefers-reduced-motion` with an immediate state change. |

## The 20 exclusions

Audit the visible UI, authored copy, and interactive states against every item.

1. **Arrows on every button.** Use a text label by default. Reserve arrows for genuine direction, such as previous and next.
2. **Little dots between words.** Use spacing, a line break, or normal punctuation to separate labels.
3. **Overusing eyebrows.** Use a preheading only when it gives the reader necessary context.
4. **Color choices dictated by a template or past redesign.** Use the current brief and verify contrast instead of inheriting an arbitrary palette.
5. **One italic word in the headline.** Keep the whole headline upright. Use wording, line breaks, or weight for emphasis.
6. **Sparkle icons.** Use a labeled control or an icon with a specific function.
7. **Everything in a card.** Keep page sections in the open layout. Enclose media, tools, or grouped content when its boundary helps.
8. **The word “quiet.”** Leave it out of portfolio copy.
9. **Numbered sections.** Use descriptive headings. Sequence numbers belong to content that has actual steps.
10. **Pulsing status dots.** Express verified status with a static text label.
11. **Blurry glows that obscure the hero.** Keep the headline, actions, and visual hierarchy readable.
12. **Instrument Serif.** Use the typography defined in this guide.
13. **Decorative accent borders without a purpose.** Give meaningful boundaries and states a clear, accessible treatment.
14. **Three icon cards in a row.** Use an editorial list, project rows, or a composition suited to the content.
15. **Pills above the headline.** Let the headline lead. Show useful metadata alongside the content it describes.
16. **The word “real.”** Leave it out of portfolio copy. Name the evidence or the work directly.
17. **Made-up stats.** Tie each published figure to a verifiable source and include units and context where needed.
18. **Two-word sentences.** Avoid clipped fragments as a writing device. Use complete sentences in prose and concise functional labels on controls.
19. **Sections fading on scroll.** Render every section visible on arrival, including taglines. Scrolling leaves content fully opaque.
20. **Dithering.** Keep surface fills and image treatments clean.

## Approved implementation references

Consult these seven primary sources when designing a new pattern. Note the exact upstream pattern, documentation URL, or repository source file and revision in the implementation notes whenever it informs the work. Review any copied source and its license, reuse existing portfolio components where they fit, and apply this guide and its exclusions to the final result. These references inform composition, behavior, and motion; they do not mandate a visual style, runtime, or dependency.

| Source | Use on this portfolio | Official reference |
| --- | --- | --- |
| React Bits | Reference a focused React interaction for project media or an interactive demo. Reuse only the behavior that serves the task and restyle it with portfolio tokens. | [Components](https://reactbits.dev/c/components) and [micro-interactions](https://reactbits.dev/c/micro) |
| Watermelon UI | Study how blocks compose a section, especially responsive hierarchy and the relationship between text, media, and actions. Implement with the portfolio's content and layout. | [UI blocks](https://ui.watermelon.sh/blocks) |
| Kokonut UI | Reference a functional control such as tabs or a navigation pattern where content calls for it. Check keyboard behavior, selected states, and labels in the adapted version. | [Navigation components](https://kokonutui.com/docs/navigation) |
| Apache ECharts | Use for substantiated case-study data when a chart answers a specific question. Label units and sources, distinguish series beyond color, and provide a readable text summary or data table. | [Apache ECharts](https://echarts.apache.org/en/index.html) and [chart accessibility](https://echarts.apache.org/handbook/en/best-practices/aria/) |
| Anime.js | Use a scoped timeline when a user-triggered interaction needs coordinated motion. Keep the final state usable with reduced motion and clean up the animation when its component unmounts. | [Timeline documentation](https://animejs.com/documentation/timeline) |
| GetLayers AI | Reference complete page compositions, independent sections, typography-led presentation, and illustrative 3D or motion layers. Select the specific layer that solves the content or interaction problem and adapt its principle to the existing Astro site; evaluate its visual and runtime costs independently. | [GetLayers](https://www.getlayers.ai/), [documentation](https://www.getlayers.ai/docs), [templates](https://www.getlayers.ai/templates), [sections](https://www.getlayers.ai/sections), [3D scenes](https://www.getlayers.ai/3d-scenes), [design tools](https://www.getlayers.ai/tools) |
| NullMotion | Reference motion design as a sequence of explicitly timed, composable visual beats. Study its separation of scene specification, timing calculation, timeline rendering, and frame-synchronized preview to plan optional project demonstrations or explanatory motion before polishing them. It is a local film breakdown tool, not a website component library. | [Repository](https://github.com/blixvip/NullMotion), [README and architecture](https://github.com/blixvip/NullMotion/blob/main/README.md), [draft format and timing](https://github.com/blixvip/NullMotion/blob/main/docs/drafts.md), [draft engine](https://github.com/blixvip/NullMotion/blob/main/public/drafts.mjs), [section timing](https://github.com/blixvip/NullMotion/blob/main/public/sections.mjs) |

Build ordinary page structure in Astro. Use a React island only for a component that needs client-side interaction, and load charts and animation code only where used. Keep primary navigation, project descriptions, outcomes, and contact details available when JavaScript is unavailable.

### Element-level reference index

These are references previously consulted for individual elements, not instructions to use those elements in every design. Select a pattern only when it solves the current brief.

| Element or behavior | Exact references |
| --- | --- |
| Hero composition and text editing | [Watermelon UI Hero 26](https://ui.watermelon.sh/block/hero-26), [React Bits Text Type](https://reactbits.dev/text-animations/text-type), [Kokonut UI Typing Text](https://kokonutui.com/docs/texts/type-writer) |
| Media and text composition | [Watermelon UI Blog Section 1](https://ui.watermelon.sh/block/blog-1), [blog section blocks](https://ui.watermelon.sh/blocks/blog) |
| Project media and optional supporting material | [React Bits Tilted Card](https://reactbits.dev/components/tilted-card), [Source Stack](https://reactbits.dev/micro/source-stack), [Scroll Stack](https://pro.reactbits.dev/docs/components/scroll-stack) |
| Background effects | [React Bits Iridescence](https://www.reactbits.dev/backgrounds/iridescence) |
| Contents navigation and tab selection | [Kokonut UI Scroll Index](https://kokonutui.com/docs/navigation/scroll-index), [Swipe Tabs](https://kokonutui.com/docs/navigation/smooth-tab) |
| Scroll, camera movement, and animation controls | [Yogi Suria's One Thread](https://ysuriadesign.co/), [Anime.js onScroll](https://animejs.com/documentation/events/onscroll/), [Timeline callbacks](https://animejs.com/documentation/timeline/call-functions), [Timeline playback](https://animejs.com/documentation/editor/interface/timeline), [CSS properties](https://animejs.com/documentation/animation/animatable-properties/css-properties), [CSS transforms](https://animejs.com/documentation/animation/animatable-properties/css-transforms/) |
| Data display and text equivalents | [ECharts accessibility](https://echarts.apache.org/handbook/en/best-practices/aria/) |
| Native links, disclosures, and figures | [MDN `:target`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:target), [HTML `details`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/details), [HTML `figure`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/figure) |
| Spatial and vector primitives | [MDN `transform-style`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/transform-style), [CSS `perspective`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/transform-function/perspective), [CSS `translateZ`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/transform-function/translateZ), [SVG `viewBox`](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/viewBox), [SVG `text`](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/text) |
| Portfolio-scale composition and identity | GetLayers [templates](https://www.getlayers.ai/templates), [Marcus Vane](https://www.getlayers.ai/layer/marcus-vane) (dominant name typography with an integrated portrait), [Laocoon](https://www.getlayers.ai/layer/laocoon) (a single central object explored in depth) |
| Technical storytelling and project inspection | GetLayers [Process Layers](https://www.getlayers.ai/layer/process-layers) (progressive assembly and separation of a physical system), [Blueprint Tabs](https://www.getlayers.ai/layer/blueprint-tabs) (selection changes the associated illustration), [Headline Gallery](https://www.getlayers.ai/layer/headline-gallery) (typography and imagery within the same composition) |
| Optional illustrative depth, media, and effects | GetLayers [3D scenes](https://www.getlayers.ai/3d-scenes), [backgrounds](https://www.getlayers.ai/backgrounds), [gradients](https://www.getlayers.ai/gradients), [design tools](https://www.getlayers.ai/tools); select and test an individual effect only when it clarifies the content. |
| Storyboard structure and deterministic scene timing | NullMotion [Writing drafts](https://github.com/blixvip/NullMotion/blob/main/docs/drafts.md), [`public/sections.mjs`](https://github.com/blixvip/NullMotion/blob/main/public/sections.mjs), [`public/drafts.mjs`](https://github.com/blixvip/NullMotion/blob/main/public/drafts.mjs) |
| Playback synchronization, seeking, and review | NullMotion [`public/demo.mjs`](https://github.com/blixvip/NullMotion/blob/main/public/demo.mjs), [README: implementation and export](https://github.com/blixvip/NullMotion/blob/main/README.md#how-it-works) |
| Previous portfolio implementations (historical, non-binding) | [Original backdrop](https://github.com/ughshwin/ashwingupta.dev/blob/aabf407d851df20d1d3ff0e60f67d4022c20d593/src/app/components/AIBackground.tsx), [original entrance](https://github.com/ughshwin/ashwingupta.dev/blob/aabf407d851df20d1d3ff0e60f67d4022c20d593/src/components/Entrance.astro), [selected work](https://www.ashwingupta.dev/#featured) |

### Applying GetLayers and NullMotion in a redesign

**GetLayers — composition and layer selection.** The [official documentation](https://www.getlayers.ai/docs) distinguishes full-page/hero templates from individual page sections and independent visual effects. Treat the library as a way to choose the appropriate scale of a reference: page composition first, a specific section next, then media or motion only where useful. A template can inform hierarchy, scale, and narrative rhythm; a section can inform the relationship between a control, explanatory text, and visual evidence. For example, an original system decomposition can illustrate architecture without reproducing the Process Layers computer, and a view selector can coordinate a diagram and its explanation without copying Blueprint Tabs' appearance. Choose assets, typography, and styling for this portfolio. Keep static content in Astro, use an island only when required, and test mobile, contrast, loading, and reduced-motion behavior. Do not migrate to the templates' Next.js stack or introduce WebGL, full-screen video, or animation runtimes merely because a preview uses them. The provider offers prompts for adaptation and source downloads under its access plans; inspect the specific authorized layer, its dependencies, and [terms of use](https://www.getlayers.ai/terms-of-use) before adoption. Do not extract gated prompts, reproduce proprietary assets, or redistribute the library.

**NullMotion — motion direction and engineering.** Its public code and [draft guide](https://github.com/blixvip/NullMotion/blob/main/docs/drafts.md) describe named sections composed of small declarative beats, with timing calculated independently of the renderer. Its preview seeks paused GSAP timelines against a shared video clock, making intermediate frames and section boundaries inspectable. Use that idea to storyboard an optional motion-led explanation of an engineering workflow: author what each beat communicates, define its start/end and final state, then review the sequence before adding visual polish. If a sequence needs interactive playback, derive one authoritative progress value for all associated elements; test pause, seek, replay, interruption, and boundary states. Keep timing logic independently testable, scope the renderer, and prefer existing CSS or Anime.js where sufficient. A cinematic prototype or locally rendered clip can be useful for an optional project illustration, but never make the main portfolio a non-interactive video, replace semantic text with fixed-size scenes, hide essential content until a sequence completes, or take over native scrolling. The reference repository's [README](https://github.com/blixvip/NullMotion/blob/main/README.md) and [package metadata](https://github.com/blixvip/NullMotion/blob/main/package.json) identify its code as MIT; retain applicable notices and review [third-party notices](https://github.com/blixvip/NullMotion/blob/main/THIRD_PARTY_NOTICES.md) if reusing code. The bundled reference films and brand marks are not licensed by that code license. Do not import or publish them, and do not mistake the separate hosted Null Studio product for the public repository (`https://github.com/blixvip/NullMotion.git`).

Both references were reviewed on 2026-12-23 using public documentation, catalog/layer descriptions, and the relevant NullMotion source files. The individual examples are non-binding candidates; review their actual appearance and behavior at implementation time. No premium source, third-party media, runtime, or theme is approved or installed by this reference review alone.

## Review before shipping a design change

- [ ] Check the first viewport and full page at mobile and desktop widths for hierarchy, legibility, and consistent use of the chosen visual direction.
- [ ] Confirm the layout works at 390px and 1280px without overflow, clipped labels, or lost information. Check intermediate widths when the layout changes columns.
- [ ] Check all 20 exclusions against the changed UI and copy. Trace each new quantitative claim to its source.
- [ ] Use keyboard navigation, visible focus, and reduced motion. Check that labels, icons, and required boundaries hold up against their rendered surfaces.
- [ ] Verify every added link and action, test relevant component states, and record upstream references for any adopted pattern.
