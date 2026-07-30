import { describe, expect, it } from 'vitest';
import { rowMatches, scalarSearchText, searchJson } from './search';

describe('scalarSearchText', () => {
	it('uses raw string content, not the quoted form', () => {
		expect(scalarSearchText('line one\nline "two"')).toBe('line one\nline "two"');
	});

	it('stringifies numbers, booleans and null', () => {
		expect(scalarSearchText(42.5)).toBe('42.5');
		expect(scalarSearchText(true)).toBe('true');
		expect(scalarSearchText(null)).toBe('null');
	});

	it('returns null for containers', () => {
		expect(scalarSearchText({})).toBeNull();
		expect(scalarSearchText([])).toBeNull();
	});
});

describe('rowMatches', () => {
	it('matches keys and scalar values case-insensitively', () => {
		expect(rowMatches('userName', null, 'username')).toBe(true);
		expect(rowMatches(null, 'Hello World', 'hello')).toBe(true);
		expect(rowMatches('a', 1, 'nope')).toBe(false);
	});

	it('never matches on an empty or blank query', () => {
		expect(rowMatches('a', 'a', '')).toBe(false);
		expect(rowMatches('a', 'a', '   ')).toBe(false);
	});
});

describe('searchJson', () => {
	const doc = {
		name: 'json[dot]seanfunk',
		nested: { deep: { needle: true } },
		list: ['hay', 'needle in a haystack', 7],
		count: 42
	};

	it('finds key and value matches with full paths', () => {
		const results = searchJson(doc, 'needle');
		expect(results).toEqual([
			{ path: ['nested', 'deep', 'needle'], field: 'key' },
			{ path: ['list', 1], field: 'value' }
		]);
	});

	it('returns matches in document order', () => {
		const results = searchJson(doc, 'a');
		const paths = results.map((r) => r.path.join('.'));
		expect(paths).toEqual(['name', 'list.0', 'list.1']);
	});

	it('is case-insensitive', () => {
		expect(searchJson(doc, 'NEEDLE')).toHaveLength(2);
	});

	it('matches numbers, booleans and null by their literal text', () => {
		expect(searchJson(doc, '42')).toEqual([{ path: ['count'], field: 'value' }]);
		expect(searchJson({ a: null }, 'null')).toEqual([{ path: ['a'], field: 'value' }]);
	});

	it('does not treat array indexes as keys', () => {
		// If indexes were keys, searching "1" would match list[1]'s position.
		expect(searchJson({ list: ['a', 'b'] }, '1')).toEqual([]);
	});

	it('matches container keys without descending into their text', () => {
		expect(searchJson(doc, 'nested')).toEqual([{ path: ['nested'], field: 'key' }]);
	});

	it('returns nothing for an empty query', () => {
		expect(searchJson(doc, '')).toEqual([]);
		expect(searchJson(doc, '  ')).toEqual([]);
	});

	it('stops at the limit', () => {
		const wide = Array.from({ length: 50 }, () => 'needle');
		expect(searchJson(wide, 'needle', 10)).toHaveLength(10);
	});

	it('handles an own __proto__ key', () => {
		const tricky = JSON.parse('{"__proto__": {"x": "needle"}}');
		expect(searchJson(tricky, 'needle')).toEqual([{ path: ['__proto__', 'x'], field: 'value' }]);
	});
});
