# json[dot]seanfunk

[![CI](https://github.com/Snipet/jsonsite/actions/workflows/ci.yml/badge.svg?branch=dev)](https://github.com/Snipet/jsonsite/actions/workflows/ci.yml)

Paste any JSON and read it as a tree — expand the branches that matter, collapse the ones that
don't. A single-page static site: everything is parsed and rendered in the browser, and nothing
you paste ever leaves it.

Part of the seanfunk family of sites, alongside
[rubiks[dot]seanfunk](https://rubiks.seanfunk.xyz/), and sharing its visual language: the same
neutrals, the same periwinkle accent, the same type scale. What is site-specific here is the
**value palette** — the five colours the tree gives to JSON keys and scalar types.

## Features

- **Collapsible tree view** — objects and arrays open and close per branch, with entry counts and
  single-line previews on collapsed nodes, plus expand-all / collapse-all.
- **Copy path, copy value** — every row can copy a JSONPath-style pointer (`$.users[3].name`,
  with bracket quoting where dots would break) or its subtree as JSON.
- **Search with Ctrl/Cmd+F** — a custom finder over keys and values. Matches highlight in the
  tree; Enter / Shift+Enter step through them, and each step expands the branches (and extends
  the pages) needed to bring the match into view.
- **Full-height workspace** — the input and tree panels fill the first screen and scroll
  internally, so big documents get the whole viewport.
- **Errors that point somewhere** — parse failures show the line and column, quote the offending
  line with a caret, and recognise the classic mistakes (single quotes, trailing commas,
  unquoted keys, `undefined`) with a suggested fix.
- **Format and minify** — reindent to two spaces or strip whitespace, in place.
- **Steady while you type** — input is parsed on a short debounce, and the tree keeps showing the
  last valid document (dimmed) while the input is mid-edit.
- **Private by construction** — no uploads, no analytics, no cookies. The last document is kept
  in `localStorage` so a reload doesn't eat it; clearing the input clears it.
- **Appearance settings** — dark / light / system theme, comfortable / compact density, and a
  motion preference, adopted before first paint so nothing flashes.

## Stack

[SvelteKit 2](https://svelte.dev/docs/kit) with [Svelte 5](https://svelte.dev/docs/svelte)
(runes), TypeScript, `@sveltejs/adapter-static` (fully prerendered — the build output in `build/`
is plain files), [Vitest](https://vitest.dev/) for tests, ESLint + Prettier for hygiene.

## Getting started

Requires Node 22 (see `.node-version`).

```sh
npm ci
npm run dev
```

| Script            | What it does                                        |
| ----------------- | --------------------------------------------------- |
| `npm run dev`     | Dev server with hot reload                          |
| `npm run build`   | Production build into `build/`                      |
| `npm run preview` | Serve the production build locally                  |
| `npm run check`   | `svelte-check` type checking                        |
| `npm test`        | Vitest, once (`npm run test:watch` to stay running) |
| `npm run lint`    | Prettier check + ESLint                             |
| `npm run format`  | Prettier write                                      |

## Project structure

```
src/
  lib/
    brand.ts              The site name, in one place ([dot] is literal)
    styles/               Design tokens and base styles (shared visual language)
    json/                 Parsing + tree logic, DOM-free and unit-tested
    state/                Appearance settings and input persistence (localStorage)
    components/
      layout/             Header, Footer, Wordmark, AppearanceMenu
      ui/                 Button, Card, Segmented
      viewer/             JsonInput, Tree, TreeNode (the recursive row)
  routes/                 One page, prerendered
```

## Branching and releases

- **`main`** is production. Cloudflare Pages watches it; a push to `main` is a release.
- **`dev`** is the integration branch — all day-to-day work lands here first.
- Features and fixes are developed on branches cut from `dev` and merged into `dev` via PR.
- A release is a PR from `dev` into `main`.

CI (`.github/workflows/ci.yml`) runs format + lint, type check, tests and a production build on
every PR into `dev` or `main` and on every push to either.

Recommended branch protection (Settings → Branches) once the repo is set up: require the CI
check and a PR before merging into `main`, and optionally into `dev`.

## Deployment

**Production — Cloudflare Pages**, watching `main`:

| Setting                | Value           |
| ---------------------- | --------------- |
| Production branch      | `main`          |
| Build command          | `npm run build` |
| Build output directory | `build`         |

Node version is picked up from `.node-version`. No environment variables are needed —
production serves from the domain root. `static/_headers` carries the caching and security
headers Cloudflare Pages applies.

**Preview — GitHub Pages**, watching `dev` (`.github/workflows/deploy-pages.yml`): every push to
`dev` republishes the preview site. One-time setup: Settings → Pages → Source: "GitHub
Actions". The workflow sets `BASE_PATH=/jsonsite` so assets resolve from the repo sub-path;
until Pages is enabled the deploy job fails harmlessly.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow, and note the PR checklist in the
template. The name is `json[dot]seanfunk`, lowercase, with the bracketed `[dot]` kept literally —
it is part of the name, not a stand-in for a full stop.
