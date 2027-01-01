# Ashwin Gupta Portfolio

Personal portfolio for technical work, research, career history, and contact. The site helps hiring managers, engineering leaders, technical peers, and collaborators understand Ashwin's role, engineering decisions, and documented outcomes.

## Repository guidance

- [Portfolio Development Guidelines](docs/development-guidelines.md): root cause analysis, implementation, security, performance, SEO, verification, and release hygiene.
- [Portfolio Design Reference](docs/design-reference.md): enduring typography, content, interaction, accessibility, the 20 exclusions, and approved component and library references. Visual themes are decided by the current design brief, not older documentation.
- [Portfolio content](src/content/portfolio/README.md): canonical content sources, shared facts, and validation.
- [SEO](SEO.md): search and discovery infrastructure.
- [Performance engineering](docs/performance-audit/PERFORMANCE-DELTA.md) and [measured before/after deltas](docs/performance-audit/MEASURED-DELTAS.md): renderer architecture, asset budgets, route and pixel audits, and repeatable regression gates.

These guides take precedence over historical design notes, prototype samples, and past implementation records. Those materials are retained for engineering context, tested behavior, source attribution, and regression evidence; they are not instructions to reproduce a past appearance. The existing site's visual implementation and verified baselines remain in their respective source files and audit artifacts.

## Product and content requirements

- Establish identity, technical positioning, and the path to work and contact early.
- Preserve project descriptions, roles, dates, supported metrics, status semantics, source links, attribution, and technical depth. Give readers access to long-form work and research without hiding essential information behind an interaction.
- Use clear headings and reading order, specific evidence-backed copy, and responsive layouts that remain usable at narrow widths. Follow the current design reference for typography.
- Keep project disclosures, navigation, contact links, email copying, and downloads keyboard-accessible. Interactive controls must expose clear states, and a contact form, if present, must handle success and failure securely.
- Respect reduced-motion preferences. Keep essential content and navigation functional without animation or JavaScript.
- Preserve existing canonical routes, metadata, protected technical diagrams, and intentional redirects. Implement presentation independently of the authored content.

## Development quick start

- Install dependencies: `npm ci`
- Start the local server: `npm run dev`
- Build and verify production output: `npm run build:verified`

## Credits and contribution context

- Original design baseline and starter portfolio code: Kajal Verma.
- Contributor: [github.com/kajalverma1104-dot](https://github.com/kajalverma1104-dot).
- Original baseline repository: [github.com/kajalverma1104-dot/Ashwinportfolio](https://github.com/kajalverma1104-dot/Ashwinportfolio).
