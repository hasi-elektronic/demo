# design-sync notes — hasi-elektronic

## Shape and why the setup looks unusual

- This repo is a **Vite application**, not a published component library: no
  library build, no `dist/` entry, no shipped `.d.ts`. `shape: "package"`.
- `.design-sync/ds-entry.ts` is the design-system entry the converter bundles.
  It re-exports the six shared components from `src/components/`, the two
  scroll hooks, and the react-router primitives. **Run the converter with
  `--entry ./.design-sync/ds-entry.ts`** — `package.json` has no entry field to
  discover, and without it discovery finds zero components.
- Because there is no `.d.ts` tree, component discovery finds nothing on its
  own. `cfg.componentSrcMap` is what actually defines the six-component set —
  it is an enumeration here by necessity, not an exceptions list. Adding a
  shared component means adding it to BOTH `ds-entry.ts` and `componentSrcMap`.
- Emitted `<Name>Props` are all empty (`[key: string]: unknown`). That is
  correct: none of the six components takes props.

## Styling: why there is a second Tailwind config

- `src/index.css` is Tailwind **source** (`@tailwind` directives), not a
  stylesheet — it cannot be `cfg.cssEntry`. The build compiles a real one via
  `cfg.buildCmd` into `.design-sync/.cache/ds-styles.css` (gitignored).
- `.design-sync/tailwind.ds.config.js` extends the app's own config and is
  **committed**. It exists because the app build purges to the classes the 13
  existing pages happen to use, which is wrong for a design system: the design
  agent composes new pages and would get nothing for a scale step this site
  never used. Found live — `pt-28` was missing and a preview silently
  mis-rendered because of it.
- The safelist also pins theme extensions the pages never used but that ARE
  part of the design language: `bg-gradient-primary|accent|dark` and
  `animate-fade-in-up|grid-move|float|float-delay`. Verified present in
  `_ds_bundle.css` after the change.
- Stylesheet is ~86KB. If it needs to shrink, cut the responsive block in the
  safelist first — it is the bulk.

## Provider

- `cfg.provider` is `MemoryRouter` **re-exported from the bundle**. Previews
  must never `import 'react-router-dom'` directly: that bundles a second copy
  of the library with its own context and every `<Link>` throws. The comment
  at the top of `ds-entry.ts` says the same thing — keep it.

## Previews: the three that needed real work

- `ScrollToTop` and `CookieBanner` render `null` until an internal condition is
  met, so they shipped as floor cards at first. Their previews reproduce the
  real state rather than faking markup:
  - ScrollToTop: pins `window.scrollY` and fires a `scroll` event — from
    **`useEffect`, not `useLayoutEffect`**. React flushes child passive effects
    before the parent's, so a layout effect fires before ScrollToTop has
    registered its listener and nothing happens. This cost a cycle.
  - CookieBanner: clears the `cookie-consent` key and clamps `setTimeout` to 0
    for the mount pass, because the banner reveals itself on a 1s timer and the
    screenshot is taken before that. Patch in `useLayoutEffect`, restore in
    `useEffect`.
- `WhatsAppButton`, `ScrollToTop`, `Header`, `CookieBanner` and `Layout` are
  `position: fixed`. Their previews wrap them in a box carrying
  `transform: translateZ(0)`, which makes that box the containing block for
  fixed descendants so the component lands inside the card instead of escaping
  to the page viewport.
- Keep the preview wrapper **narrower than the declared `cfg.overrides` viewport**
  (e.g. wrapper 220px inside a `300x200` card). Equal widths clip the button at
  the right edge — seen on both float buttons.

## Known render warns

- `[FONT_REMOTE]` for `Inter`, `Plus Jakarta Sans`, `JetBrains Mono` — expected
  and correct. `src/index.css` loads them from Google Fonts at runtime; the DS
  never shipped font files. Not a `[FONT_MISSING]`, no action.
- `tokens: 1 missing` (below threshold) — non-blocking, unchanged since the
  first build.

## Re-sync risks

- **The `docs/` folder is a build artifact, not documentation.** It is the
  deployed GitHub Pages output. `[DOCS_UNMAPPED]` fires for all six components
  and that is fine — there are no per-component docs to map. Do not point
  `cfg.docsDir` at `docs/`.
- **`ds-entry.ts` and `componentSrcMap` drift silently.** A component added to
  `src/components/` appears in neither automatically and will just be missing
  from the sync with no warning.
- **The safelist is a snapshot of judgement, not of the repo.** If the brand
  adds a colour or font family to `tailwind.config.js`, it will not reach the
  stylesheet until it is added to `.design-sync/tailwind.ds.config.js` too.
  Re-run the name-verification pass over `conventions.md` on every re-sync.
- **Preview state-forcing is tied to current component internals.** The
  CookieBanner preview assumes a `setTimeout` reveal and the `cookie-consent`
  key; ScrollToTop assumes a 400px `window.scrollY` threshold. If either
  component's internals change, the preview goes blank rather than failing
  loudly.
- **Never verified in the real product pane** — this run could not upload (see
  below), so the cards were only verified locally in headless chromium.

## Upload state

- **Nothing has been uploaded yet.** `DesignSync` returned:
  "needs design-system authorization, and /design-login cannot run in this
  non-interactive session." No project was created, so `cfg.projectId` is
  absent and the next run is still a first sync.
- To finish: authorize (run `/design-login` once from an interactive Claude
  Code session, or use Claude Design's "Send to Claude Code Web"), then re-run
  the driver and upload. All six components are built, verified and graded
  `good`; the grades live in `.design-sync/.cache/review/` (gitignored) so an
  upload from a fresh clone re-verifies from scratch — cheap here at six
  components.

## Toolchain used

- node 22.22.2, npm 10.9.7, `npm ci` against the committed lockfile.
- playwright **1.56.0** — chosen because the sandbox image caches chromium
  build **1194**, which 1.56.0 pins. 1.55 (1187) and 1.57 (1200) fail with
  "Executable doesn't exist". Re-check this pairing on a new image.
