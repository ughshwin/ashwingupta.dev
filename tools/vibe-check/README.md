# Vibe Check for ashwingupta.dev

This repository-local adaptation uses the production-exposure guidance from Benav Labs' Vibe Check at commit `3afad9906096a4b236b0427ce407f599d93f690d`. See the [upstream security rules](https://github.com/benavlabs/vibe-check/blob/3afad9906096a4b236b0427ce407f599d93f690d/AGENTS.md) and [MIT license](LICENSE).

Run `npm run check:vibe` after `npm run build`, or use `npm run build:verified` to build and run it alongside the existing checks. The verifier reads local generated files and checks for Git metadata, environment files, JavaScript and CSS source maps, common credential signatures, and values from secret-like environment variables. It uses Vite's production environment loading and reports affected filenames and rule names. Inspect the source of any finding, correct it, and run the check on a fresh build.

Use the [Portfolio Development Guidelines](../../docs/development-guidelines.md) for source and hosting checks, including contact handling, security headers, TLS, and preview indexing. Run the standalone tests with `node --test tools/vibe-check/check-build.test.mjs`.
