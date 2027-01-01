# Footer credit refinement

Before the change, the built homepage footer rendered the old Claude Code/Codex attribution with computed `text-align: start` at 1280px and 390px. The shared Instruments layout already consumed the canonical Contact copy; its `.credit` rule centered the container but did not center its text. The earlier Review layout already had a credit alignment rule.

Updated the canonical `Contact.json` attribution to “Engineered with Astra and Sol” and set `text-align: center` on the existing `.credit` rule. Preserved the original footer structure, icons, separators, responsive type sizes and other controls. No new design pattern or external dependency was introduced.

`test:home:browser` now checks the complete credit, center alignment of each rendered line and absence of overflow at 2048, 1280, 1100 and 390px in both themes. All passed on the built site, as did `npm run build:verified`. The change is local, not deployed.
