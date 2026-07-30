<script lang="ts">
	import '$lib/styles/base.css';
	import { onMount } from 'svelte';
	import { settings } from '$state/settings.svelte';
	import Header from '$components/layout/Header.svelte';
	import Footer from '$components/layout/Footer.svelte';

	let { children } = $props();

	onMount(() => {
		settings.hydrate();
	});

	// Keep the document element in step with the appearance settings, so the
	// theme applies to the scrollbar and the browser chrome too.
	$effect(() => {
		const root = document.documentElement;
		const attrs = settings.documentAttributes;
		for (const name of ['data-theme', 'data-density', 'data-motion']) {
			const value = attrs[name];
			if (value) root.setAttribute(name, value);
			else root.removeAttribute(name);
		}
	});
</script>

<div class="shell">
	<Header />
	<main id="main" class="shell__main">
		{@render children()}
	</main>
	<Footer />
</div>

<style>
	.shell {
		display: flex;
		flex-direction: column;
		min-height: 100vh;
		min-height: 100dvh;
	}

	.shell__main {
		flex: 1;
		padding-block-start: var(--space-4);
	}
</style>
