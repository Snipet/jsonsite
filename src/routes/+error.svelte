<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { pageTitle } from '$lib/brand';
</script>

<svelte:head>
	<title>{pageTitle(String(page.status))}</title>
</svelte:head>

<section class="page err">
	<p class="eyebrow">{page.status}</p>
	<h1>{page.error?.message ?? 'Something went sideways'}</h1>
	<p class="err__hint">
		There is only one page here — <a href={resolve('/')}>head back to the viewer</a>.
	</p>
</section>

<style>
	.err {
		padding-block: var(--space-8);
	}

	.err__hint {
		margin-block-start: var(--space-4);
		color: var(--text-muted);
	}
</style>
