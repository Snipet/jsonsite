<!--
	The tree panel: a toolbar, a stats line, the find bar and the root node.
	Holds the expand-all/collapse-all broadcast that TreeNode listens to, and
	the document search — Ctrl/Cmd+F is intercepted here, matches are found by
	the DOM-free scan in $json/search, and the current match is revealed by
	broadcasting its path down the tree.
-->
<script lang="ts">
	import { tick, untrack } from 'svelte';
	import type { JsonValue, PathSegment } from '$json/types';
	import { isContainer, kindOf, stats } from '$json/tree';
	import { searchJson, SEARCH_LIMIT } from '$json/search';
	import Button from '../ui/Button.svelte';
	import TreeNode from './TreeNode.svelte';

	interface Props {
		value: JsonValue | undefined;
		/** True while the input has an error and this is the last valid parse. */
		stale?: boolean;
	}

	let { value, stale = false }: Props = $props();

	let bulk = $state({ version: 0, open: true });

	// A new document starts from the depth defaults, not from a stale broadcast.
	// `$effect.pre` matters: it runs before the DOM update that mounts the new
	// document's nodes, so none of them can read the old broadcast during init.
	// `untrack` matters too: reading bulk here must not make this effect re-run
	// on the broadcasts themselves, or it would swallow them.
	$effect.pre(() => {
		void value;
		untrack(() => {
			if (bulk.version !== 0) bulk = { version: 0, open: true };
		});
	});

	const treeStats = $derived(value === undefined ? null : stats(value));
	const container = $derived(value !== undefined && isContainer(kindOf(value)));

	/** Past this many nodes, expand-all would ask the DOM for too much at once. */
	const EXPAND_ALL_LIMIT = 50_000;
	const tooBig = $derived((treeStats?.nodes ?? 0) > EXPAND_ALL_LIMIT);

	function expandAll() {
		bulk = { version: bulk.version + 1, open: true };
	}

	function collapseAll() {
		bulk = { version: bulk.version + 1, open: false };
	}

	/* --- Search ------------------------------------------------------------ */

	let searchOpen = $state(false);
	let queryInput = $state('');
	let query = $state('');
	let searchEl = $state<HTMLInputElement | null>(null);
	let current = $state(0);
	let reveal = $state<{ version: number; path: PathSegment[] } | null>(null);

	// Scanning a large document on every keystroke is wasteful; trail the box.
	$effect(() => {
		const text = queryInput;
		if (text === query) return;
		const timer = setTimeout(() => (query = text), 150);
		return () => clearTimeout(timer);
	});

	const matches = $derived(
		value !== undefined && query.trim() !== '' ? searchJson(value, query) : []
	);

	// A fresh result set — new query or edited document — restarts at the top.
	$effect(() => {
		const list = matches;
		untrack(() => {
			current = 0;
			if (list.length > 0) {
				reveal = { version: (reveal?.version ?? 0) + 1, path: list[0].path };
			}
		});
	});

	const countText = $derived(
		matches.length === 0
			? queryInput.trim() === ''
				? ''
				: 'no matches'
			: `${current + 1} / ${matches.length}${matches.length >= SEARCH_LIMIT ? '+' : ''}`
	);

	function step(delta: number) {
		if (matches.length === 0) return;
		current = (current + delta + matches.length) % matches.length;
		reveal = { version: (reveal?.version ?? 0) + 1, path: matches[current].path };
	}

	async function openSearch() {
		searchOpen = true;
		await tick();
		searchEl?.focus();
		searchEl?.select();
	}

	function closeSearch() {
		searchOpen = false;
		queryInput = '';
		query = '';
		reveal = null;
		current = 0;
	}
</script>

<svelte:window
	onkeydown={(e) => {
		if ((e.ctrlKey || e.metaKey) && (e.key === 'f' || e.key === 'F') && value !== undefined) {
			e.preventDefault();
			openSearch();
		} else if (e.key === 'Escape' && searchOpen) {
			closeSearch();
		}
	}}
/>

<div class="tree">
	<div class="tree__bar">
		<h2 class="tree__title">Tree</h2>
		{#if treeStats}
			<p class="tree__stats">
				{treeStats.nodes.toLocaleString('en-US')}
				{treeStats.nodes === 1 ? 'node' : 'nodes'} · depth {treeStats.depth}
				{#if stale}
					<span class="tree__stale">showing the last valid parse</span>
				{/if}
			</p>
		{/if}
		<div class="tree__actions">
			<Button
				size="sm"
				variant="ghost"
				disabled={value === undefined}
				title="Search keys and values (Ctrl+F / ⌘F)"
				aria-pressed={searchOpen}
				onclick={() => (searchOpen ? closeSearch() : openSearch())}
			>
				Search
			</Button>
			<Button
				size="sm"
				variant="ghost"
				disabled={!container || tooBig}
				title={tooBig ? 'This document is too large to expand at once' : undefined}
				onclick={expandAll}
			>
				Expand all
			</Button>
			<Button size="sm" variant="ghost" disabled={!container} onclick={collapseAll}>
				Collapse all
			</Button>
		</div>
	</div>

	{#if searchOpen}
		<div class="tree__search">
			<input
				bind:this={searchEl}
				bind:value={queryInput}
				class="tree__searchinput"
				type="text"
				spellcheck="false"
				autocomplete="off"
				placeholder="Search keys and values…"
				aria-label="Search keys and values"
				onkeydown={(e) => {
					if (e.key === 'Enter') {
						e.preventDefault();
						step(e.shiftKey ? -1 : 1);
					}
				}}
			/>
			<span class="tree__searchcount" role="status">{countText}</span>
			<Button
				size="sm"
				variant="ghost"
				icon
				disabled={matches.length === 0}
				aria-label="Previous match (Shift+Enter)"
				onclick={() => step(-1)}
			>
				<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
					<path
						d="M4 10 8 6l4 4"
						stroke="currentColor"
						stroke-width="1.8"
						fill="none"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				</svg>
			</Button>
			<Button
				size="sm"
				variant="ghost"
				icon
				disabled={matches.length === 0}
				aria-label="Next match (Enter)"
				onclick={() => step(1)}
			>
				<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
					<path
						d="M4 6l4 4 4-4"
						stroke="currentColor"
						stroke-width="1.8"
						fill="none"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				</svg>
			</Button>
			<Button size="sm" variant="ghost" icon aria-label="Close search (Esc)" onclick={closeSearch}>
				<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
					<path
						d="M4 4l8 8M12 4l-8 8"
						stroke="currentColor"
						stroke-width="1.8"
						fill="none"
						stroke-linecap="round"
					/>
				</svg>
			</Button>
		</div>
	{/if}

	{#if value === undefined}
		<div class="tree__empty">
			<p>Paste some JSON in the input panel and the tree grows here.</p>
		</div>
	{:else}
		<div class="tree__viewport scroll-x" class:tree__viewport--stale={stale}>
			<ul class="tree__root">
				<TreeNode
					{value}
					{bulk}
					search={{ query, version: reveal?.version ?? 0, path: reveal?.path ?? null }}
				/>
			</ul>
		</div>
	{/if}
</div>

<style>
	.tree {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
		height: 100%;
		min-height: 0;
	}

	.tree__bar {
		display: flex;
		align-items: baseline;
		gap: var(--space-3);
		flex-wrap: wrap;
		padding-inline: var(--space-2);
		padding-block-start: var(--space-2);
	}

	.tree__title {
		font-size: var(--step-0);
		font-weight: 650;
	}

	.tree__stats {
		color: var(--text-faint);
		font-size: var(--step--2);
		font-variant-numeric: tabular-nums;
	}

	.tree__stale {
		color: var(--caution);
		margin-inline-start: var(--space-2);
	}

	.tree__actions {
		display: flex;
		gap: var(--space-1);
		margin-inline-start: auto;
	}

	.tree__search {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		padding-inline: var(--space-2);
	}

	.tree__searchinput {
		flex: 1;
		min-width: 0;
		padding: 0.4em 0.7em;
		background: var(--surface-2);
		border: var(--border);
		border-radius: var(--radius-2);
		color: var(--text);
		font-family: var(--font-mono);
		font-size: var(--step--1);
	}

	.tree__searchinput:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 0;
		border-color: transparent;
	}

	.tree__searchcount {
		color: var(--text-faint);
		font-size: var(--step--2);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.tree__empty {
		padding: var(--space-6) var(--space-4);
		color: var(--text-faint);
		font-size: var(--step--1);
	}

	.tree__viewport {
		overflow: auto;
		flex: 1 1 auto;
		min-height: 0;
		padding: var(--space-2);
		border-top: var(--border);
		transition: opacity var(--dur-fast) var(--ease-out);
	}

	@media (max-width: 68rem) {
		/* Stacked layout: the panel is content-sized, so the viewport needs its
		   own ceiling to keep the footer reachable. */
		.tree__viewport {
			max-height: 65vh;
		}
	}

	.tree__viewport--stale {
		opacity: 0.55;
	}

	.tree__root {
		margin: 0;
		padding: 0;
	}
</style>
