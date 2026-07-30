<!--
	One row of the tree, and — when it is an object or array — its children,
	rendered recursively. Children only mount while their branch is open, so a
	huge document costs DOM only where the visitor actually drills in.

	Expansion state lives per node and is keyed by the entry's label, so it
	survives live edits to the document. The `bulk` prop broadcasts
	expand-all/collapse-all: a version bump tells every mounted node to adopt
	`bulk.open`, and nodes mounted later inherit it as their starting state.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import type { JsonObject, JsonValue, PathSegment } from '$json/types';
	import {
		childCount,
		countLabel,
		formatScalar,
		isContainer,
		kindOf,
		pathFor,
		preview
	} from '$json/tree';
	import { rowMatches } from '$json/search';
	import TreeNode from './TreeNode.svelte';

	interface Bulk {
		version: number;
		open: boolean;
	}

	/**
	 * The search broadcast: the live query (rows highlight themselves against
	 * it) plus the current match's path, revealed on each version bump.
	 */
	interface Search {
		query: string;
		version: number;
		path: PathSegment[] | null;
	}

	interface Props {
		value: JsonValue;
		label?: string;
		labelKind?: 'key' | 'index' | 'root';
		depth?: number;
		segments?: PathSegment[];
		bulk: Bulk;
		search?: Search;
	}

	let {
		value,
		label = '',
		labelKind = 'root',
		depth = 0,
		segments = [],
		bulk,
		search = { query: '', version: 0, path: null }
	}: Props = $props();

	const kind = $derived(kindOf(value));
	const container = $derived(isContainer(kind));
	const count = $derived(childCount(value));

	/** Branches this shallow start open — unless they are huge. */
	const AUTO_OPEN_DEPTH = 2;
	const AUTO_OPEN_MAX_CHILDREN = 50;
	/**
	 * Expand-all stops opening at this depth. Component mounting is synchronous
	 * recursion, so unbounded depth would blow the call stack; past the cap,
	 * branches open one manual click at a time, which never recurses deeply.
	 */
	const MAX_BROADCAST_DEPTH = 64;
	/**
	 * An open branch renders at most this many children per "Show more" click,
	 * so a million-element array costs a page of rows, not a frozen tab.
	 */
	const PAGE_SIZE = 200;
	/** Strings longer than this render truncated behind a "show all" toggle. */
	const STRING_LIMIT = 240;

	let open = $state(initialOpen());
	// Starting from 0 lets the effect re-apply the current broadcast on mount,
	// which lands on the same value initialOpen chose — so it stays idempotent.
	let seenVersion = 0;

	function initialOpen(): boolean {
		if (depth === 0) return true;
		if (bulk.version > 0) return bulk.open && depth < MAX_BROADCAST_DEPTH;
		return depth < AUTO_OPEN_DEPTH && childCount(value) <= AUTO_OPEN_MAX_CHILDREN;
	}

	$effect(() => {
		if (bulk.version !== seenVersion) {
			seenVersion = bulk.version;
			// Version 0 is the reset after a document change, not a broadcast:
			// mounted nodes keep whatever state the visitor gave them.
			if (bulk.version > 0) {
				open = depth === 0 ? true : bulk.open && depth < MAX_BROADCAST_DEPTH;
			}
		}
	});

	let visibleCount = $state(PAGE_SIZE);

	// A changed document starts back at one page — "Show more" clicks belong to
	// the document they were made on, and this node survives document changes
	// because the each blocks are keyed by label.
	$effect.pre(() => {
		void value;
		untrack(() => {
			if (visibleCount !== PAGE_SIZE) visibleCount = PAGE_SIZE;
		});
	});

	// Only the visible page is materialized — never one wrapper per child of a
	// million-element array.
	const visibleEntries = $derived.by(() => {
		if (Array.isArray(value)) {
			return value.slice(0, visibleCount).map((child, i) => ({
				label: String(i),
				segment: i as PathSegment,
				value: child,
				isIndex: true
			}));
		}
		if (value !== null && typeof value === 'object') {
			return Object.keys(value)
				.slice(0, visibleCount)
				.map((key) => ({
					label: key,
					segment: key as PathSegment,
					value: (value as JsonObject)[key],
					isIndex: false
				}));
		}
		return [];
	});

	const hiddenCount = $derived(container ? Math.max(0, count - visibleCount) : 0);

	/* --- Search ------------------------------------------------------------ */

	let rowEl = $state<HTMLDivElement | null>(null);
	let seenReveal = 0;

	/** Where a broadcast path stands relative to this node. */
	function relationTo(path: PathSegment[]): 'none' | 'ancestor' | 'exact' {
		if (path.length < segments.length) return 'none';
		for (let i = 0; i < segments.length; i++) {
			if (path[i] !== segments[i]) return 'none';
		}
		return path.length === segments.length ? 'exact' : 'ancestor';
	}

	/** Extend the visible page so the child at `segment` is rendered. */
	function ensureChildVisible(segment: PathSegment | undefined) {
		if (segment === undefined) return;
		let index = -1;
		if (Array.isArray(value)) {
			if (typeof segment === 'number') index = segment;
		} else if (value !== null && typeof value === 'object') {
			index = Object.keys(value).indexOf(String(segment));
		}
		if (index >= visibleCount) {
			visibleCount = Math.ceil((index + 1) / PAGE_SIZE) * PAGE_SIZE;
		}
	}

	// Revealing cascades: each ancestor opens and pages the next step in, which
	// mounts the next level, whose own effect (seenReveal starts at 0) carries
	// the reveal further — until the exact node scrolls itself into view.
	$effect(() => {
		if (search.version === seenReveal) return;
		seenReveal = search.version;
		const path = search.path;
		if (!path) return;
		const relation = relationTo(path);
		if (relation === 'ancestor' && container) {
			open = true;
			ensureChildVisible(path[segments.length]);
		} else if (relation === 'exact') {
			rowEl?.scrollIntoView({ block: 'nearest' });
		}
	});

	const isHit = $derived(
		search.query.trim() !== '' &&
			rowMatches(labelKind === 'key' ? label : null, value, search.query)
	);
	const isCurrentMatch = $derived(search.path !== null && relationTo(search.path) === 'exact');

	const scalarText = $derived(container ? '' : formatScalar(value));
	const isLongString = $derived(kind === 'string' && scalarText.length > STRING_LIMIT + 24);
	let showFull = $state(false);
	const shownScalar = $derived(
		isLongString && !showFull ? scalarText.slice(0, STRING_LIMIT) + '…"' : scalarText
	);

	let copied = $state<'path' | 'value' | null>(null);
	let copyTimer: ReturnType<typeof setTimeout> | undefined;

	async function copy(what: 'path' | 'value') {
		const text =
			what === 'path'
				? pathFor(segments)
				: typeof value === 'string'
					? value
					: container
						? JSON.stringify(value, null, 2)
						: String(value);
		try {
			await navigator.clipboard.writeText(text);
			copied = what;
			clearTimeout(copyTimer);
			copyTimer = setTimeout(() => (copied = null), 1200);
		} catch {
			// Clipboard unavailable (permissions, insecure context) — nothing to do.
		}
	}
</script>

<li class="node">
	<div
		bind:this={rowEl}
		class="noderow"
		class:noderow--hit={isHit}
		class:noderow--current={isCurrentMatch}
	>
		{#if container}
			<button type="button" class="main" aria-expanded={open} onclick={() => (open = !open)}>
				<svg class="caret" class:caret--open={open} viewBox="0 0 12 12" aria-hidden="true">
					<path d="M4 2.5 8.5 6 4 9.5Z" fill="currentColor" />
				</svg>
				{#if labelKind === 'key'}
					<span class="key">{JSON.stringify(label)}</span><span class="punct">:</span>
				{:else if labelKind === 'index'}
					<span class="index">{label}</span><span class="punct">:</span>
				{/if}
				<span class="badge">{kind === 'array' ? '[ ]' : '{ }'}</span>
				<span class="count">{countLabel(value)}</span>
				{#if !open && count > 0}
					<span class="preview">{preview(value)}</span>
				{/if}
			</button>
		{:else}
			<span class="main main--leaf">
				<span class="caret caret--spacer" aria-hidden="true"></span>
				{#if labelKind === 'key'}
					<span class="key">{JSON.stringify(label)}</span><span class="punct">:</span>
				{:else if labelKind === 'index'}
					<span class="index">{label}</span><span class="punct">:</span>
				{/if}
				<span class="value value--{kind}">{shownScalar}</span>
				{#if isLongString}
					<button type="button" class="more" onclick={() => (showFull = !showFull)}>
						{showFull ? 'show less' : `show all ${scalarText.length - 2} chars`}
					</button>
				{/if}
			</span>
		{/if}

		<span class="actions">
			<!-- Permanently mounted so the live region exists before its text changes;
			     a region inserted together with its text is not announced. -->
			<span class="copiednote" role="status">{copied ? `copied ${copied}` : ''}</span>
			<button
				type="button"
				class="action"
				title="Copy path — {pathFor(segments)}"
				onclick={() => copy('path')}
			>
				path
			</button>
			<button type="button" class="action" title="Copy value" onclick={() => copy('value')}>
				value
			</button>
		</span>
	</div>

	{#if container && open && count > 0}
		<ul class="children">
			{#each visibleEntries as entry (entry.label)}
				<TreeNode
					value={entry.value}
					label={entry.label}
					labelKind={entry.isIndex ? 'index' : 'key'}
					depth={depth + 1}
					segments={[...segments, entry.segment]}
					{bulk}
					{search}
				/>
			{/each}
			{#if hiddenCount > 0}
				<li class="node">
					<button type="button" class="showmore" onclick={() => (visibleCount += PAGE_SIZE)}>
						Show {Math.min(PAGE_SIZE, hiddenCount).toLocaleString('en-US')} more ({hiddenCount.toLocaleString(
							'en-US'
						)} hidden)
					</button>
				</li>
			{/if}
		</ul>
	{/if}
</li>

<style>
	.node {
		list-style: none;
	}

	.noderow {
		display: flex;
		align-items: baseline;
		gap: var(--space-2);
		padding-block: var(--tree-row-pad);
		padding-inline: var(--space-2);
		border-radius: var(--radius-1);
		font-family: var(--font-mono);
		font-size: var(--step--1);
		line-height: 1.55;
	}

	.noderow:hover,
	.noderow:focus-within {
		background: var(--surface-2);
	}

	.noderow--hit {
		background: color-mix(in oklab, var(--accent) 10%, transparent);
	}

	.noderow--current,
	.noderow--current:hover,
	.noderow--current:focus-within {
		background: var(--accent-wash);
		box-shadow: inset 0 0 0 1px var(--accent);
	}

	.main {
		display: flex;
		align-items: baseline;
		gap: 0.45em;
		min-width: 0;
		text-align: start;
		font: inherit;
		color: var(--text);
		padding: 0;
	}

	.main--leaf {
		flex-wrap: wrap;
	}

	.caret {
		width: 0.7em;
		height: 0.7em;
		flex-shrink: 0;
		align-self: center;
		color: var(--text-faint);
		transition: transform var(--dur-fast) var(--ease-out);
	}

	.caret--open {
		transform: rotate(90deg);
	}

	.main:hover .caret {
		color: var(--accent);
	}

	.caret--spacer {
		display: inline-block;
	}

	.key {
		color: var(--value-key);
		font-weight: 500;
		word-break: break-word;
	}

	.index {
		color: var(--text-faint);
	}

	.punct {
		color: var(--text-faint);
	}

	.badge {
		color: var(--text-faint);
		letter-spacing: -0.08em;
	}

	.count {
		color: var(--text-faint);
		font-size: var(--step--2);
		white-space: nowrap;
	}

	.preview {
		color: var(--text-faint);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		min-width: 0;
		flex: 0 1 auto;
	}

	.value {
		word-break: break-word;
		white-space: pre-wrap;
	}

	.value--string {
		color: var(--value-string);
	}
	.value--number {
		color: var(--value-number);
	}
	.value--boolean {
		color: var(--value-boolean);
	}
	.value--null {
		color: var(--value-null);
		font-style: italic;
	}

	.more {
		font: inherit;
		font-size: var(--step--2);
		color: var(--accent-strong);
		padding: 0 0.3em;
	}

	.more:hover {
		color: var(--accent);
	}

	/* Hidden with opacity, not display, so the copy buttons stay in the tab
	   order — tabbing onto one triggers :focus-within and reveals it. */
	.actions {
		display: inline-flex;
		align-items: baseline;
		gap: var(--space-1);
		margin-inline-start: auto;
		flex-shrink: 0;
		opacity: 0;
		pointer-events: none;
		transition: opacity var(--dur-instant) var(--ease-out);
	}

	.noderow:hover .actions,
	.noderow:focus-within .actions {
		opacity: 1;
		pointer-events: auto;
	}

	.action {
		font-family: var(--font-mono);
		font-size: var(--step--2);
		color: var(--text-faint);
		padding: 0.1em 0.45em;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-1);
		background: var(--surface-1);
	}

	.action:hover {
		color: var(--text);
		border-color: var(--hairline-strong);
	}

	.copiednote {
		color: var(--positive);
		font-size: var(--step--2);
		white-space: nowrap;
	}

	.children {
		margin: 0;
		padding-inline-start: var(--tree-indent);
		border-inline-start: 1px solid var(--hairline);
		margin-inline-start: calc(var(--space-2) + 0.32em);
	}

	.showmore {
		font-family: var(--font-mono);
		font-size: var(--step--2);
		color: var(--accent-strong);
		padding: var(--tree-row-pad) var(--space-2);
		border-radius: var(--radius-1);
	}

	.showmore:hover {
		color: var(--accent);
		background: var(--surface-2);
	}
</style>
