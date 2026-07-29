<script lang="ts">
	import { REPO_URL } from '$lib/brand';
	import Wordmark from './Wordmark.svelte';
</script>

<footer class="footer">
	<div class="page page--wide footer__inner">
		<div class="footer__brand">
			<Wordmark size="sm" />
			<p class="footer__blurb">
				A JSON tree viewer that runs entirely in this tab. Paste anything — it is parsed here and
				rendered here, and it never leaves your browser.
			</p>
		</div>

		<nav class="footer__nav" aria-label="Footer">
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- external URL -->
			<a href={REPO_URL}>Source on GitHub</a>
			<a href="https://rubiks.seanfunk.xyz/">rubiks[dot]seanfunk</a>
		</nav>

		<p class="footer__legal">
			No uploads, no analytics, no cookies. The last document you pasted is kept in this browser's
			storage so a reload does not eat it — clear the input and it is gone.
		</p>
	</div>
</footer>

<style>
	.footer {
		margin-block-start: var(--space-9);
		padding-block: var(--space-7);
		border-top: var(--border);
		background: color-mix(in oklab, var(--bg-deep) 60%, transparent);
	}

	.footer__inner {
		display: grid;
		gap: var(--space-5);
	}

	.footer__brand {
		display: grid;
		gap: var(--space-2);
	}

	.footer__blurb {
		max-width: 44ch;
		color: var(--text-muted);
		font-size: var(--step--1);
	}

	.footer__nav {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-4);
	}

	.footer__nav a {
		color: var(--text-muted);
		font-size: var(--step--1);
		font-weight: 560;
		text-decoration: none;
		border-bottom: 2px solid transparent;
		padding-bottom: 2px;
	}

	.footer__nav a:hover {
		color: var(--text);
		border-bottom-color: var(--accent);
	}

	.footer__legal {
		max-width: 68ch;
		color: var(--text-faint);
		font-size: var(--step--2);
		line-height: var(--leading-snug);
	}
</style>
