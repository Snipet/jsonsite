/**
 * Everything the tree view needs to know about a parsed value, kept out of the
 * components so it can be tested without a DOM. Traversals are iterative — a
 * pathologically deep document should produce a slow answer, not a stack
 * overflow.
 */

import type { JsonKind, JsonObject, JsonValue, PathSegment } from './types';

export function kindOf(value: JsonValue): JsonKind {
	if (value === null) return 'null';
	if (Array.isArray(value)) return 'array';
	switch (typeof value) {
		case 'string':
			return 'string';
		case 'number':
			return 'number';
		case 'boolean':
			return 'boolean';
		default:
			return 'object';
	}
}

export function isContainer(kind: JsonKind): boolean {
	return kind === 'object' || kind === 'array';
}

export function childCount(value: JsonValue): number {
	if (Array.isArray(value)) return value.length;
	if (value !== null && typeof value === 'object') return Object.keys(value).length;
	return 0;
}

/** "3 items" / "1 key" / "empty" — the badge next to a container. */
export function countLabel(value: JsonValue): string {
	const n = childCount(value);
	if (n === 0) return 'empty';
	const noun = Array.isArray(value) ? 'item' : 'key';
	return n === 1 ? `1 ${noun}` : `${n} ${noun}s`;
}

/** A scalar exactly as the tree prints it: strings quoted and escaped. */
export function formatScalar(value: JsonValue): string {
	if (typeof value === 'string') return JSON.stringify(value);
	return String(value);
}

/**
 * The single-line preview shown on a collapsed container, built breadth-only
 * from its direct children and cut to `budget` characters. Iteration stops the
 * moment the budget fills — it never materializes a million-element child list
 * for a 64-character one-liner.
 */
export function preview(value: JsonValue, budget = 64): string {
	const kind = kindOf(value);
	if (!isContainer(kind)) return truncate(formatScalar(value), budget);

	const array = Array.isArray(value);
	const [openCh, closeCh] = array ? ['[', ']'] : ['{', '}'];
	if (childCount(value) === 0) return openCh + closeCh;

	const parts: string[] = [];
	let used = 2;
	let truncated = false;

	const take = (key: string, child: JsonValue): boolean => {
		const childKind = kindOf(child);
		const shown = isContainer(childKind)
			? childKind === 'array'
				? '[…]'
				: '{…}'
			: truncate(formatScalar(child), 24);
		const part = array ? shown : `${key}: ${shown}`;
		if (used + part.length + 2 > budget) {
			truncated = true;
			return false;
		}
		parts.push(part);
		used += part.length + 2;
		return true;
	};

	if (array) {
		const items = value as JsonValue[];
		for (let i = 0; i < items.length; i++) {
			if (!take(String(i), items[i])) break;
		}
	} else {
		const object = value as JsonObject;
		for (const key in object) {
			if (!Object.hasOwn(object, key)) continue;
			if (!take(key, object[key])) break;
		}
	}

	if (parts.length === 0) return `${openCh}…${closeCh}`;
	return `${openCh} ${parts.join(', ')}${truncated ? ', …' : ''} ${closeCh}`;
}

function truncate(text: string, max: number): string {
	if (text.length <= max) return text;
	let cut = text.slice(0, Math.max(1, max - 1));
	// Never split a surrogate pair — a lone half renders as garbage.
	const last = cut.charCodeAt(cut.length - 1);
	if (last >= 0xd800 && last <= 0xdbff) cut = cut.slice(0, -1);
	return cut + '…';
}

export interface TreeStats {
	/** Every value in the document, containers and scalars alike. */
	nodes: number;
	/** Nesting depth; a bare scalar is 1, `{"a": 1}` is 2. */
	depth: number;
}

export function stats(value: JsonValue): TreeStats {
	let nodes = 0;
	let depth = 0;
	const stack: Array<{ value: JsonValue; level: number }> = [{ value, level: 1 }];

	while (stack.length > 0) {
		const { value: current, level } = stack.pop()!;
		nodes++;
		if (level > depth) depth = level;
		if (Array.isArray(current)) {
			for (const item of current) stack.push({ value: item, level: level + 1 });
		} else if (current !== null && typeof current === 'object') {
			for (const key of Object.keys(current)) {
				stack.push({ value: current[key], level: level + 1 });
			}
		}
	}

	return { nodes, depth };
}

const IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

/**
 * A JSONPath-style pointer for the copy-path button: `$.users[3].name`, with
 * bracket-and-quote syntax for keys that would not survive dot notation.
 */
export function pathFor(segments: readonly PathSegment[]): string {
	let path = '$';
	for (const segment of segments) {
		if (typeof segment === 'number') path += `[${segment}]`;
		else if (IDENTIFIER.test(segment)) path += `.${segment}`;
		else path += `[${JSON.stringify(segment)}]`;
	}
	return path;
}

export function byteSize(text: string): number {
	return new TextEncoder().encode(text).length;
}

export function formatBytes(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
