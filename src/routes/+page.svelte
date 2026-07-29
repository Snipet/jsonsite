<script lang="ts">
	import { onMount } from 'svelte';
	import { pageTitle, TAGLINE } from '$lib/brand';
	import { parseJson } from '$json/parse';
	import { SAMPLE_JSON } from '$json/sample';
	import type { JsonValue } from '$json/types';
	import { loadInput, saveInput } from '$state/input';
	import Card from '$components/ui/Card.svelte';
	import JsonInput from '$components/viewer/JsonInput.svelte';
	import Tree from '$components/viewer/Tree.svelte';

	// The source starts as the sample so the prerendered page already shows a
	// working tree; a saved document from a previous visit replaces it on mount.
	let source = $state(SAMPLE_JSON);
	let debounced = $state(SAMPLE_JSON);
	let restored = $state(false);

	onMount(() => {
		const saved = loadInput();
		if (saved !== null && saved !== source) {
			source = saved;
			debounced = saved;
		}
		restored = true;
	});

	// Reparsing a large document on every keystroke is wasteful; trail the
	// input by a beat instead.
	$effect(() => {
		const text = source;
		if (text === debounced) return;
		const timer = setTimeout(() => (debounced = text), 150);
		return () => clearTimeout(timer);
	});

	// Persist what the visitor pasted, but never before the saved value has
	// been restored — otherwise the sample would overwrite it on load.
	$effect(() => {
		const text = debounced;
		if (!restored) return;
		saveInput(text);
	});

	const parsed = $derived(parseJson(debounced));
	const isEmpty = $derived(debounced.trim() === '');
	const error = $derived(!parsed.ok && !isEmpty ? parsed.error : null);

	// The tree keeps showing the last document that parsed, so live edits do
	// not blank the panel every time a comma goes missing for a moment.
	let doc = $state<JsonValue | undefined>(initialDoc());

	function initialDoc(): JsonValue | undefined {
		const first = parseJson(SAMPLE_JSON);
		return first.ok ? first.value : undefined;
	}

	$effect(() => {
		if (parsed.ok) doc = parsed.value;
		else if (isEmpty) doc = undefined;
	});

	const stale = $derived(doc !== undefined && !parsed.ok && !isEmpty);
</script>

<svelte:head>
	<title>{pageTitle()}</title>
	<meta name="description" content={TAGLINE} />
</svelte:head>

<section class="page hero">
	<p class="eyebrow">JSON viewer</p>
	<h1>Paste JSON. Read it as a tree.</h1>
	<p class="hero__lede">
		{TAGLINE} Everything happens in this tab — nothing you paste leaves your browser.
	</p>
</section>

<section class="page page--wide workspace">
	<Card padding="sm">
		<JsonInput bind:value={source} {error} />
	</Card>
	<Card padding="sm">
		<Tree value={doc} {stale} />
	</Card>
</section>

<style>
	.hero {
		padding-block-start: var(--space-5);
	}

	.hero__lede {
		max-width: var(--measure);
		margin-block-start: var(--space-3);
		color: var(--text-muted);
		font-size: var(--step-1);
		line-height: var(--leading-snug);
	}

	.workspace {
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
		gap: var(--space-5);
		align-items: start;
		margin-block-start: var(--space-6);
	}

	@media (max-width: 68rem) {
		.workspace {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
