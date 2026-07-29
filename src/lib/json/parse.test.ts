import { describe, expect, it } from 'vitest';
import { findErrorPosition, hintFor, lineColFromPosition, parseJson } from './parse';

describe('parseJson', () => {
	it('parses a valid document', () => {
		const result = parseJson('{"a": [1, true, null, "x"]}');
		expect(result.ok).toBe(true);
		if (result.ok) expect(result.value).toEqual({ a: [1, true, null, 'x'] });
	});

	it('parses scalar roots', () => {
		expect(parseJson('42')).toEqual({ ok: true, value: 42 });
		expect(parseJson('"hi"')).toEqual({ ok: true, value: 'hi' });
		expect(parseJson('null')).toEqual({ ok: true, value: null });
	});

	it('fails on an empty document', () => {
		const result = parseJson('');
		expect(result.ok).toBe(false);
	});

	it('reports the line and column of a failure', () => {
		const result = parseJson('{\n  "a": 1,\n}');
		expect(result.ok).toBe(false);
		if (!result.ok) {
			expect(result.error.line).toBe(3);
			expect(result.error.column).toBe(1);
		}
	});

	it('quotes the offending line with a caret position', () => {
		const result = parseJson('{\n  "a": oops\n}');
		expect(result.ok).toBe(false);
		if (!result.ok) {
			expect(result.error.excerpt).toBe('  "a": oops');
			expect(result.error.caret).toBeGreaterThan(0);
			expect(result.error.caret).toBeLessThanOrEqual('  "a": oops'.length + 1);
		}
	});

	it('points at the end of a truncated document', () => {
		const result = parseJson('{"a": [1, 2');
		expect(result.ok).toBe(false);
		if (!result.ok) {
			expect(result.error.line).toBe(1);
			expect(result.error.hint).toMatch(/unclosed/i);
		}
	});

	it('suggests double quotes for single-quoted input', () => {
		const result = parseJson("{'a': 1}");
		expect(result.ok).toBe(false);
		if (!result.ok) expect(result.error.hint).toMatch(/double quotes/i);
	});

	it('recognises a trailing comma', () => {
		const result = parseJson('{"a": 1,}');
		expect(result.ok).toBe(false);
		if (!result.ok) expect(result.error.hint).toMatch(/trailing comma/i);
	});

	it('recognises an unquoted key', () => {
		const result = parseJson('{a: 1}');
		expect(result.ok).toBe(false);
		if (!result.ok) expect(result.error.hint).toMatch(/double-quoted/i);
	});

	it('recognises undefined and friends', () => {
		const result = parseJson('{"a": undefined}');
		expect(result.ok).toBe(false);
		if (!result.ok) expect(result.error.hint).toMatch(/undefined/i);
	});
});

describe('lineColFromPosition', () => {
	it('starts at line 1, column 1', () => {
		expect(lineColFromPosition('abc', 0)).toEqual({ line: 1, column: 1 });
	});

	it('advances columns within a line', () => {
		expect(lineColFromPosition('abc', 2)).toEqual({ line: 1, column: 3 });
	});

	it('resets the column after a newline', () => {
		expect(lineColFromPosition('ab\ncd', 3)).toEqual({ line: 2, column: 1 });
		expect(lineColFromPosition('ab\ncd', 4)).toEqual({ line: 2, column: 2 });
	});

	it('clamps past the end of the text', () => {
		expect(lineColFromPosition('ab', 99)).toEqual({ line: 1, column: 3 });
	});
});

describe('findErrorPosition', () => {
	it('returns null for valid documents', () => {
		expect(findErrorPosition('{"a": [1, 2, {"b": null}], "c": "x"}')).toBeNull();
		expect(findErrorPosition('  42  ')).toBeNull();
		expect(findErrorPosition('"str with \\"escapes\\" and \\u00e9"')).toBeNull();
		expect(findErrorPosition('[true, false, null, -1.5e-3, 0]')).toBeNull();
		expect(findErrorPosition('{}')).toBeNull();
		expect(findErrorPosition('[]')).toBeNull();
	});

	it('points at the first offending character', () => {
		expect(findErrorPosition('')).toBe(0);
		expect(findErrorPosition('x')).toBe(0);
		expect(findErrorPosition('{"a": undefined}')).toBe(6);
		expect(findErrorPosition("{'a': 1}")).toBe(1);
		expect(findErrorPosition('{a: 1}')).toBe(1);
		expect(findErrorPosition('{"a" 1}')).toBe(5);
		expect(findErrorPosition('[1 2]')).toBe(3);
		expect(findErrorPosition('{} x')).toBe(3);
	});

	it('points at trailing commas', () => {
		expect(findErrorPosition('{"a": 1,}')).toBe(8);
		expect(findErrorPosition('[1,]')).toBe(3);
	});

	it('points past the end of a truncated document', () => {
		expect(findErrorPosition('{"a": [1, 2')).toBe(11);
		expect(findErrorPosition('"unterminated')).toBe(13);
	});

	it('rejects what JSON rejects inside strings and numbers', () => {
		expect(findErrorPosition('"a\\q"')).toBe(3);
		expect(findErrorPosition('"a\nb"')).toBe(2);
		expect(findErrorPosition('"\\u12g4"')).toBe(5);
		expect(findErrorPosition('01')).toBe(1);
	});

	it('handles pathological nesting without recursing', () => {
		const deep = '['.repeat(50_000) + ']'.repeat(50_000);
		expect(findErrorPosition(deep)).toBeNull();
	});
});

describe('hintFor', () => {
	it('stays quiet when nothing is recognised', () => {
		expect(hintFor('{"a": tru}', 6)).toBeUndefined();
	});

	it('stays quiet on empty input', () => {
		expect(hintFor('', undefined)).toBeUndefined();
	});
});
