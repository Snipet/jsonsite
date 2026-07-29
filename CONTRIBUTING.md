# Contributing

## The workflow

1. Cut a branch from `dev` — `feat/tree-search`, `fix/error-caret`, whatever reads clearly.
2. Do the work. Keep commits focused; write messages that explain _why_.
3. Before pushing, run the same gauntlet CI will:

   ```sh
   npm run lint && npm run check && npm test && npm run build
   ```

4. Open a PR into `dev`. CI must pass; the template's checklist applies.
5. Releases are PRs from `dev` into `main` — nothing lands on `main` any other way. Merging into
   `main` is what deploys production, so a release PR should describe what ships.

## Code style

- Formatting is Prettier's job (`npm run format`), linting is ESLint's — neither is a debate.
- TypeScript throughout; `svelte-check` (`npm run check`) must be clean.
- Svelte 5 runes (`$state`, `$derived`, `$effect`, `$props`) — no legacy stores or `export let`.
- Logic that can live outside a component does: `src/lib/json/` is DOM-free and unit-tested.
  New logic should arrive with tests (`src/**/*.test.ts`, run by Vitest).
- Styling uses the design tokens in `src/lib/styles/tokens.css`. No hard-coded colours in
  components — if a colour is missing, it becomes a token first. Check changes in both themes
  and both densities.

## Branding

The site is `json[dot]seanfunk`, always lowercase, and the bracketed `[dot]` is literal — it is
part of the name, never replaced with a period, never capitalised. `src/lib/brand.ts` is the one
place the name lives; components take it from there.

## Privacy stance

Nothing a visitor pastes may leave the browser: no network calls with document content, no
analytics, no error reporting that captures input. The only persistence is `localStorage`
(settings and the last document), and clearing the input clears it.
