/**
 * Searching the parsed document.
 *
 * One matching rule, used both by the full scan and by the tree rows when they
 * decide whether to highlight themselves: case-insensitive substring over
 * object keys and over scalar text. Strings match on their raw content (what
 * the visitor pasted), not the quoted-and-escaped form the tree prints; array
 * indexes are positions, not names, so they are not matched as keys.
 */

import type { JsonObject, JsonValue, PathSegment } from './types';

export interface SearchMatch {
	path: PathSegment[];
	field: 'key' | 'value';
}

/** Past this many matches the scan stops — stepping through more is noise. */
export const SEARCH_LIMIT = 1000;

/** The text a scalar is searched by, or null for containers. */
export function scalarSearchText(value: JsonValue): string | null {
	if (value === null) return 'null';
	switch (typeof value) {
		case 'string':
			return value;
		case 'number':
		case 'boolean':
			return String(value);
		default:
			return null;
	}
}

/** Whether one row — an object key (or null) plus its value — matches. */
export function rowMatches(key: string | null, value: JsonValue, query: string): boolean {
	const q = query.trim().toLowerCase();
	if (q === '') return false;
	if (key !== null && key.toLowerCase().includes(q)) return true;
	const text = scalarSearchText(value);
	return text !== null && text.toLowerCase().includes(q);
}

interface ScanNode {
	value: JsonValue;
	key: string | null;
	segment: PathSegment | null;
	parent: ScanNode | null;
}

function pathOf(node: ScanNode): PathSegment[] {
	const path: PathSegment[] = [];
	for (let n: ScanNode | null = node; n !== null; n = n.parent) {
		if (n.segment !== null) path.push(n.segment);
	}
	return path.reverse();
}

/**
 * Every match in document order, capped at `limit`. Iterative, with parent
 * links instead of per-node path copies, so a huge document costs a scan —
 * not a million throwaway arrays.
 */
export function searchJson(value: JsonValue, query: string, limit = SEARCH_LIMIT): SearchMatch[] {
	const q = query.trim().toLowerCase();
	if (q === '') return [];

	const matches: SearchMatch[] = [];
	const stack: ScanNode[] = [{ value, key: null, segment: null, parent: null }];

	while (stack.length > 0 && matches.length < limit) {
		const node = stack.pop()!;
		const { value: current, key } = node;

		if (key !== null && key.toLowerCase().includes(q)) {
			matches.push({ path: pathOf(node), field: 'key' });
		} else {
			const text = scalarSearchText(current);
			if (text !== null && text.toLowerCase().includes(q)) {
				matches.push({ path: pathOf(node), field: 'value' });
			}
		}

		// Children pushed in reverse so they pop in document order.
		if (Array.isArray(current)) {
			for (let i = current.length - 1; i >= 0; i--) {
				stack.push({ value: current[i], key: null, segment: i, parent: node });
			}
		} else if (current !== null && typeof current === 'object') {
			const keys = Object.keys(current);
			for (let i = keys.length - 1; i >= 0; i--) {
				const k = keys[i];
				stack.push({ value: (current as JsonObject)[k], key: k, segment: k, parent: node });
			}
		}
	}

	return matches;
}
