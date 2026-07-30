<!--
	The input panel: a mono textarea, a small toolbar and — when the document
	does not parse — an error card that points at the line, quotes it, and
	suggests a fix for the classic mistakes.
-->
<script lang="ts">
	import { parseJson, type ParseError } from '$json/parse';
	import { SAMPLE_JSON } from '$json/sample';
	import { byteSize, formatBytes } from '$json/tree';
	import Button from '../ui/Button.svelte';

	interface Props {
		value: string;
		error: ParseError | null;
	}

	let { value = $bindable(), error }: Props = $props();

	const empty = $derived(value.trim() === '');
	const bytes = $derived(byteSize(value));
	const status = $derived(empty ? 'empty' : error ? 'invalid' : 'valid');

	const caretLine = $derived(
		error?.excerpt !== undefined && error.caret !== undefined
			? ' '.repeat(Math.max(0, error.caret - 1)) + '^'
			: null
	);

	/** Re-emit the current document with the given indentation, if it parses. */
	function reformat(space?: number) {
		const parsed = parseJson(value);
		if (!parsed.ok) return;
		value =
			space === undefined
				? JSON.stringify(parsed.value)
				: JSON.stringify(parsed.value, null, space);
	}
</script>

<div class="input">
	<div class="input__bar">
		<h2 class="input__title">Input</h2>
		<p class="input__status input__status--{status}">
			{#if status === 'empty'}
				empty
			{:else if status === 'invalid'}
				invalid · {formatBytes(bytes)}
			{:else}
				valid · {formatBytes(bytes)}
			{/if}
		</p>
		<div class="input__actions">
			<Button size="sm" variant="secondary" onclick={() => (value = SAMPLE_JSON)}>Sample</Button>
			<Button
				size="sm"
				variant="secondary"
				disabled={empty || status === 'invalid'}
				title="Reindent with two spaces"
				onclick={() => reformat(2)}
			>
				Format
			</Button>
			<Button
				size="sm"
				variant="ghost"
				disabled={empty || status === 'invalid'}
				title="Strip all whitespace"
				onclick={() => reformat()}
			>
				Minify
			</Button>
			<Button size="sm" variant="ghost" disabled={empty} onclick={() => (value = '')}>Clear</Button>
		</div>
	</div>

	<textarea
		class="input__area"
		bind:value
		rows={12}
		spellcheck="false"
		autocomplete="off"
		autocapitalize="off"
		aria-label="JSON input"
		aria-invalid={status === 'invalid'}
		placeholder="Paste or type JSON here…"
	></textarea>

	{#if error}
		<div class="error" role="alert">
			<p class="error__title">
				{#if error.line !== undefined && error.column !== undefined}
					<strong>Line {error.line}, column {error.column}</strong> —
				{/if}
				{error.message}
			</p>
			{#if error.excerpt !== undefined && error.excerpt !== '' && caretLine}
				<pre class="error__excerpt">{error.excerpt + '\n' + caretLine}</pre>
			{/if}
			{#if error.hint}
				<p class="error__hint">{error.hint}</p>
			{/if}
		</div>
	{/if}
</div>

<style>
	.input {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
		height: 100%;
		min-height: 0;
	}

	.input__bar {
		display: flex;
		align-items: baseline;
		gap: var(--space-3);
		flex-wrap: wrap;
		padding-inline: var(--space-2);
		padding-block-start: var(--space-2);
	}

	.input__title {
		font-size: var(--step-0);
		font-weight: 650;
	}

	.input__status {
		font-size: var(--step--2);
		font-variant-numeric: tabular-nums;
	}

	.input__status--valid {
		color: var(--positive);
	}

	.input__status--invalid {
		color: var(--danger);
	}

	.input__status--empty {
		color: var(--text-faint);
	}

	.input__actions {
		display: flex;
		gap: var(--space-1);
		margin-inline-start: auto;
		flex-wrap: wrap;
	}

	.input__area {
		width: 100%;
		/* Fills whatever the panel gives it; the rows attribute only matters on
		   narrow screens, where the panel is content-sized. */
		flex: 1 1 auto;
		min-height: 8rem;
		resize: none;
		padding: var(--space-3);
		background: var(--surface-2);
		border: var(--border);
		border-radius: var(--radius-2);
		color: var(--text);
		font-family: var(--font-mono);
		font-size: var(--step--1);
		line-height: 1.55;
		tab-size: 2;
	}

	.input__area:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 0;
		border-color: transparent;
	}

	.error {
		display: grid;
		gap: var(--space-2);
		flex-shrink: 0;
		max-height: 11rem;
		overflow-y: auto;
		padding: var(--space-3);
		background: color-mix(in oklab, var(--danger) 8%, transparent);
		border: 1px solid color-mix(in oklab, var(--danger) 35%, var(--hairline));
		border-radius: var(--radius-2);
	}

	.error__title {
		color: var(--text);
		font-size: var(--step--1);
	}

	.error__title strong {
		color: var(--danger);
	}

	.error__excerpt {
		margin: 0;
		padding: var(--space-2) var(--space-3);
		background: var(--surface-2);
		border-radius: var(--radius-1);
		font-size: var(--step--2);
		line-height: 1.5;
		overflow-x: auto;
		color: var(--text-muted);
	}

	.error__hint {
		color: var(--text-muted);
		font-size: var(--step--1);
	}
</style>
