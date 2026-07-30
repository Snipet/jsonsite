# json[dot]seanfunk

Single-page static JSON tree viewer. SvelteKit 2 + Svelte 5 (runes) + TypeScript,
`adapter-static` (fully prerendered), Vitest, ESLint + Prettier.

## Commands

- `npm run dev` — dev server
- `npm run lint && npm run check && npm test && npm run build` — the full CI gauntlet; run it
  before pushing
- Single test file: `npx vitest run src/lib/json/parse.test.ts`

## Branching

- `main` = production (Cloudflare Pages watches it). Never commit to it directly.
- `dev` = integration. All work happens on branches cut from `dev`, merged via PR.
- Releases are PRs from `dev` into `main`.

## Architecture notes

- `src/lib/json/` is the DOM-free core (parsing with error locations/hints, tree traversal,
  paths, previews, search). It is unit-tested; changes here need tests.
- Ctrl/Cmd+F is intercepted by `Tree.svelte`; matches come from `$json/search` and the current
  one is revealed through the `search` prop broadcast (same version-counter pattern as `bulk`).
- `src/lib/components/viewer/TreeNode.svelte` renders one row and recurses; children only mount
  while a branch is open. Expand/collapse-all is broadcast through the `bulk` prop
  (version counter + target state), not through shared state.
- Appearance settings live in `src/lib/state/settings.svelte.ts` (a runes class persisted to
  localStorage) and are mirrored to `<html data-*>` attributes; `src/app.html` re-applies them
  inline before first paint.
- Design tokens in `src/lib/styles/tokens.css` are shared visual language with the sibling site
  rubiks[dot]seanfunk — keep neutrals/accent/type scale in sync conceptually; the JSON value
  palette (`--value-*`) is this site's own.

## Conventions

- Svelte 5 runes only — no `export let`, no legacy stores.
- No hard-coded colours in components; add a token instead.
- The brand string is literal `json[dot]seanfunk` (lowercase, brackets kept); it lives only in
  `src/lib/brand.ts`.
- Nothing a visitor pastes may leave the browser (no analytics, no error reporting of content).
