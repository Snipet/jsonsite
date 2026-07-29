import { describe, expect, it } from 'vitest';
import type { JsonValue } from './types';
import {
	byteSize,
	childCount,
	countLabel,
	formatBytes,
	formatScalar,
	isContainer,
	kindOf,
	pathFor,
	preview,
	stats
} from './tree';

describe('kindOf', () => {
	it('names all six kinds', () => {
		expect(kindOf(null)).toBe('null');
		expect(kindOf(true)).toBe('boolean');
		expect(kindOf(1.5)).toBe('number');
		expect(kindOf('x')).toBe('string');
		expect(kindOf([])).toBe('array');
		expect(kindOf({})).toBe('object');
	});

	it('separates containers from scalars', () => {
		expect(isContainer('object')).toBe(true);
		expect(isContainer('array')).toBe(true);
		expect(isContainer('string')).toBe(false);
		expect(isContainer('null')).toBe(false);
	});
});

describe('childCount and countLabel', () => {
	it('counts children', () => {
		expect(childCount([1, 2, 3])).toBe(3);
		expect(childCount({ a: 1 })).toBe(1);
		expect(childCount('long string')).toBe(0);
	});

	it('labels with the right noun and number', () => {
		expect(countLabel([])).toBe('empty');
		expect(countLabel([0])).toBe('1 item');
		expect(countLabel([0, 1])).toBe('2 items');
		expect(countLabel({})).toBe('empty');
		expect(countLabel({ a: 1 })).toBe('1 key');
		expect(countLabel({ a: 1, b: 2 })).toBe('2 keys');
	});
});

describe('formatScalar', () => {
	it('quotes and escapes strings', () => {
		expect(formatScalar('a "b"\n')).toBe('"a \\"b\\"\\n"');
	});

	it('prints numbers, booleans and null literally', () => {
		expect(formatScalar(1e100)).toBe('1e+100');
		expect(formatScalar(false)).toBe('false');
		expect(formatScalar(null)).toBe('null');
	});
});

describe('preview', () => {
	it('shows empty containers as bare brackets', () => {
		expect(preview({})).toBe('{}');
		expect(preview([])).toBe('[]');
	});

	it('inlines shallow children', () => {
		expect(preview({ a: 1, b: 'x' })).toBe('{ a: 1, b: "x" }');
		expect(preview([1, 'two', null])).toBe('[ 1, "two", null ]');
	});

	it('marks nested containers without descending', () => {
		expect(preview({ a: { b: 1 }, c: [2] })).toBe('{ a: {…}, c: […] }');
	});

	it('stops at the budget and says so', () => {
		const wide = Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`key${i}`, i]));
		const text = preview(wide, 40);
		expect(text.length).toBeLessThanOrEqual(48);
		expect(text).toContain('…');
	});

	it('never splits a surrogate pair when truncating', () => {
		// The emoji straddles the 24-code-unit cut applied to child scalars.
		const text = preview(['aaaaaaaaaaaaaaaaaaaaa🌍b']);
		expect(text).toBe('[ "aaaaaaaaaaaaaaaaaaaaa… ]');
		expect(text.isWellFormed()).toBe(true);
	});

	it('previews an own __proto__ key like any other', () => {
		const doc = JSON.parse('{"__proto__": {"x": 1}, "b": 2}');
		expect(preview(doc)).toBe('{ __proto__: {…}, b: 2 }');
		expect(childCount(doc)).toBe(2);
	});
});

describe('stats', () => {
	it('counts a scalar root as one node at depth one', () => {
		expect(stats(42)).toEqual({ nodes: 1, depth: 1 });
	});

	it('counts every value in the document', () => {
		// {a: 1, b: [2, 3]} → root, a, b, 2, 3
		expect(stats({ a: 1, b: [2, 3] })).toEqual({ nodes: 5, depth: 3 });
	});

	it('survives pathological nesting without recursing', () => {
		let deep: JsonValue = 0;
		for (let i = 0; i < 20_000; i++) deep = [deep];
		expect(stats(deep)).toEqual({ nodes: 20_001, depth: 20_001 });
	});
});

describe('pathFor', () => {
	it('starts from the document root', () => {
		expect(pathFor([])).toBe('$');
	});

	it('uses dots for plain keys and brackets for indexes', () => {
		expect(pathFor(['users', 3, 'name'])).toBe('$.users[3].name');
	});

	it('quotes keys that would not survive dot notation', () => {
		expect(pathFor(['with spaces'])).toBe('$["with spaces"]');
		expect(pathFor(['with.dots'])).toBe('$["with.dots"]');
		expect(pathFor(['0starts'])).toBe('$["0starts"]');
		expect(pathFor(['quote"inside'])).toBe('$["quote\\"inside"]');
	});

	it('keeps identifier-safe keys bare', () => {
		expect(pathFor(['$weird', '_ok', 'fine9'])).toBe('$.$weird._ok.fine9');
	});
});

describe('sizes', () => {
	it('measures bytes, not code units', () => {
		expect(byteSize('abc')).toBe(3);
		expect(byteSize('é')).toBe(2);
		expect(byteSize('🌍')).toBe(4);
	});

	it('formats with sensible units', () => {
		expect(formatBytes(512)).toBe('512 B');
		expect(formatBytes(2048)).toBe('2.0 KB');
		expect(formatBytes(3 * 1024 * 1024)).toBe('3.00 MB');
	});
});
