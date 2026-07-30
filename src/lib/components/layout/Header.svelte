<!--
	The site header.

	Sticky and quiet: a single-page site needs no navigation, so the header
	carries the brand on one side and the appearance menu plus the repository
	link on the other. The mark echoes the tree view — a disclosure caret and
	three rows, drawn in the value palette.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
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
</style>
