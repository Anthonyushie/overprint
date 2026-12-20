# Contributing

Start with a synthetic example of the task. Prefer a native element or a composition of existing components. Add a primitive when several consumers need the same interaction. Keep product-specific behaviour in the consuming app.

1. Edit the canonical tokens, component or stylesheet in `src/`. Run `npm run build` to refresh generated files.
2. Add a named example to `src/catalog.json`. Include the normal case, keyboard expectations, a failure or empty state when relevant, and the reason to choose it.
3. Typecheck the public interface and test the behaviour. For a visual change, inspect Pop, Mono, Night and Ink at narrow and wide sizes. Check long labels, keyboard order, focus return, contrast, zoom, forced colours and reduced motion. Test with a screen reader before claiming accessibility conformance.
4. Run `npm run check`. If an intentional design change affects the reference images, run `node tests/browser.js --update`, inspect all affected images and rerun the checks. Never refresh baselines just to silence a diff.
5. Record the change in the changelog. Describe migration for a renamed token, interaction, markup dependency or prop. Breaking changes in the 0.x line increment the minor version. Compatible fixes increment the patch. After 1.0, breaking changes require a major version.
6. Review each staged change, including diagrams and image metadata, before committing. Use focused signed commits. Keep package visibility private. Never include real production layouts, data, screenshots, hostnames, personal paths or credentials. No publishing, telemetry or preview deployment.

Browser automation covers selected WCAG rules. Manual verification remains important for assistive technology, font availability and real design-host behaviour. Capture screenshots only from the synthetic local gallery.
