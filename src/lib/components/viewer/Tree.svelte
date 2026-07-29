<!--
	The tree panel: a toolbar, a stats line and the root node. Holds the
	expand-all/collapse-all broadcast that TreeNode listens to.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import type { JsonValue } from '$json/types';
	import { isContainer, kindOf, stats } from '$json/tree';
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
</script>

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

	{#if value === undefined}
		<div class="tree__empty">
			<p>Paste some JSON in the input panel and the tree grows here.</p>
		</div>
	{:else}
		<div class="tree__viewport scroll-x" class:tree__viewport--stale={stale}>
			<ul class="tree__root">
				<TreeNode {value} {bulk} />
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

	.tree__empty {
		padding: var(--space-6) var(--space-4);
		color: var(--text-faint);
		font-size: var(--step--1);
	}

	.tree__viewport {
		overflow: auto;
		max-height: min(70vh, 46rem);
		padding: var(--space-2);
		border-top: var(--border);
		transition: opacity var(--dur-fast) var(--ease-out);
	}

	.tree__viewport--stale {
		opacity: 0.55;
	}

	.tree__root {
		margin: 0;
		padding: 0;
	}
</style>
