<!--
	The site header.

	Sticky and quiet: a single-page site needs no navigation, so the header
	carries the brand on one side and the appearance menu plus the repository
	link on the other. The mark echoes the tree view — a disclosure caret and
	three rows, drawn in the value palette.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { REPO_URL } from '$lib/brand';
	import Wordmark from './Wordmark.svelte';
	import AppearanceMenu from './AppearanceMenu.svelte';
</script>

<a class="skip" href="#main">Skip to content</a>

<header class="header">
	<div class="header__inner page page--wide">
		<a class="brand" href={resolve('/')} aria-label="Home">
			<span class="brand__mark" aria-hidden="true">
				<svg viewBox="0 0 64 64" width="26" height="26">
					<path d="M12 17 26 17 19 27.5Z" fill="var(--accent)" />
					<rect x="31" y="14" width="21" height="7.5" rx="3.75" fill="var(--value-key)" />
					<rect x="19" y="29" width="17" height="7.5" rx="3.75" fill="var(--value-string)" />
					<rect x="41" y="29" width="10" height="7.5" rx="3.75" fill="var(--value-number)" />
					<rect x="19" y="44" width="13" height="7.5" rx="3.75" fill="var(--value-boolean)" />
				</svg>
			</span>
			<Wordmark size="md" accented />
		</a>

		<div class="header__tools">
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- external URL -->
			<a class="tool" href={REPO_URL} aria-label="Source on GitHub" title="Source on GitHub">
				<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true" fill="currentColor">
					<path
						d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.42 7.42 0 0 1 2-.27c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"
					/>
				</svg>
			</a>
			<AppearanceMenu />
		</div>
	</div>
</header>

<style>
	.skip {
		position: absolute;
		inset-inline-start: var(--space-4);
		inset-block-start: calc(var(--space-4) * -6);
		z-index: 100;
		padding: var(--space-3) var(--space-4);
		background: var(--accent);
		color: var(--accent-contrast);
		border-radius: var(--radius-2);
		font-weight: 600;
		transition: inset-block-start var(--dur-fast) var(--ease-out);
	}

	.skip:focus {
		inset-block-start: var(--space-4);
	}

	.header {
		position: sticky;
		top: 0;
		z-index: 40;
		background: color-mix(in oklab, var(--bg) 88%, transparent);
		backdrop-filter: blur(14px) saturate(1.4);
		border-bottom: var(--border);
	}

	.header__inner {
		display: flex;
		align-items: center;
		gap: var(--space-5);
		min-height: var(--header-height);
	}

	.brand {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		text-decoration: none;
		flex-shrink: 0;
	}

	.brand__mark {
		display: grid;
		place-items: center;
	}

	.header__tools {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		margin-inline-start: auto;
	}

	.tool {
		display: grid;
		place-items: center;
		padding: var(--space-2);
		border: var(--border);
		border-radius: var(--radius-2);
		color: var(--text-muted);
		transition:
			color var(--dur-fast) var(--ease-out),
			border-color var(--dur-fast) var(--ease-out);
	}

	.tool:hover {
		color: var(--text);
		border-color: var(--hairline-strong);
	}
</style>
