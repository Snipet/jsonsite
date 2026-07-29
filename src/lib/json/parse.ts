/**
 * Parsing with useful failure.
 *
 * `JSON.parse` is the only parser here — anything it accepts, the site accepts.
 * What this module adds is the part engines are bad at: saying *where* it broke
 * and what to do about it. Chrome-era V8 reports token errors with no position
 * at all, Safari with none ever, so when the engine's message carries no
 * location, a small grammar scanner of our own finds the first offending
 * character. On top of the location, the classics — single quotes, trailing
 * commas, unquoted keys, `undefined` — get a suggested fix.
 */

import type { JsonValue } from './types';

export interface ParseError {
	/** The engine's message, trimmed of the noise we display separately. */
	message: string;
	/** 1-based, when the engine reported (or we could derive) a location. */
	line?: number;
	column?: number;
	/** 0-based character offset into the source. */
	position?: number;
	/** The offending line, windowed if it is very long. */
	excerpt?: string;
	/** 1-based caret column within `excerpt`. */
	caret?: number;
	/** A human suggestion for the common mistakes, when one is recognised. */
	hint?: string;
}

export type ParseResult = { ok: true; value: JsonValue } | { ok: false; error: ParseError };

/** How wide the excerpt window is before it gets trimmed around the caret. */
const EXCERPT_WIDTH = 80;

export function parseJson(text: string): ParseResult {
	try {
		return { ok: true, value: JSON.parse(text) as JsonValue };
	} catch (thrown) {
		const raw = thrown instanceof Error ? thrown.message : String(thrown);
		return { ok: false, error: describeError(raw, text) };
	}
}

/** Walk the source and convert a character offset to a 1-based line/column. */
export function lineColFromPosition(
	text: string,
	position: number
): { line: number; column: number } {
	let line = 1;
	let column = 1;
	const end = Math.min(Math.max(position, 0), text.length);
	for (let i = 0; i < end; i++) {
		if (text[i] === '\n') {
			line++;
			column = 1;
		} else {
			column++;
		}
	}
	return { line, column };
}

function describeError(raw: string, text: string): ParseError {
	// Firefox says "line 2 column 3", older V8 "at position 12", newer V8 both
	// or neither depending on the error class. Take whatever is on offer …
	const positionMatch = /at position (\d+)/.exec(raw);
	const lineColMatch = /line (\d+) column (\d+)/.exec(raw);

	let position = positionMatch ? Number(positionMatch[1]) : undefined;
	let line: number | undefined;
	let column: number | undefined;

	if (lineColMatch) {
		line = Number(lineColMatch[1]);
		column = Number(lineColMatch[2]);
		if (position === undefined) position = positionFromLineCol(text, line, column);
	}

	// … and when the engine offered nothing, find the spot ourselves.
	if (position === undefined) position = findErrorPosition(text) ?? undefined;

	if (position !== undefined && (line === undefined || column === undefined)) {
		({ line, column } = lineColFromPosition(text, position));
	}

	const message = raw
		.replace(/ in JSON at position \d+.*$/s, '')
		.replace(/ at position \d+/, '')
		.replace(/\s*\(line \d+ column \d+\)\s*$/, '')
		.replace(/,?\s*(?:\.\.\.)?"[\s\S]*" is not valid JSON\s*$/, '')
		.replace(/^JSON\.parse: /, '');

	const error: ParseError = { message, position, line, column };

	if (line !== undefined && column !== undefined) {
		const lineText = text.split('\n')[line - 1] ?? '';
		const { excerpt, caret } = windowExcerpt(lineText, column);
		error.excerpt = excerpt;
		error.caret = caret;
	}

	const hint = hintFor(text, position);
	if (hint) error.hint = hint;

	return error;
}

function positionFromLineCol(text: string, line: number, column: number): number {
	let position = 0;
	for (let remaining = line - 1; remaining > 0; remaining--) {
		const next = text.indexOf('\n', position);
		if (next === -1) break;
		position = next + 1;
	}
	return Math.min(position + column - 1, text.length);
}

/** Trim a long line to a window around the caret so the panel stays narrow. */
function windowExcerpt(lineText: string, column: number): { excerpt: string; caret: number } {
	if (lineText.length <= EXCERPT_WIDTH) {
		return { excerpt: lineText, caret: Math.min(column, lineText.length + 1) };
	}
	const half = Math.floor(EXCERPT_WIDTH / 2);
	const start = Math.max(0, Math.min(column - 1 - half, lineText.length - EXCERPT_WIDTH));
	const slice = lineText.slice(start, start + EXCERPT_WIDTH);
	const prefix = start > 0 ? '…' : '';
	const suffix = start + EXCERPT_WIDTH < lineText.length ? '…' : '';
	return {
		excerpt: prefix + slice + suffix,
		caret: column - start + prefix.length
	};
}

/**
 * Recognise the classics. Heuristics on purpose: they only ever add a
 * suggestion under the real error, so a miss costs nothing.
 */
export function hintFor(text: string, position: number | undefined): string | undefined {
	if (text.trim() === '') return undefined;

	const unclosed =
		'The document ends before the value is complete — look for an unclosed brace, bracket or quote.';
	if (position === undefined) return unclosed;

	const rest = text.slice(position);
	const prev = lastMeaningfulChar(text, position);

	if (/^(undefined|NaN|-?Infinity)/.test(rest)) {
		return 'JSON has no undefined, NaN or Infinity — use null, or write the value as a string.';
	}
	if (rest.startsWith("'")) {
		return 'JSON only uses double quotes — single-quoted strings and keys are not valid.';
	}
	if ((rest.startsWith('}') || rest.startsWith(']')) && prev === ',') {
		return 'Trailing commas are not allowed in JSON — remove the comma before the closing bracket.';
	}
	if (/^[A-Za-z_$]/.test(rest) && (prev === '{' || prev === ',')) {
		return 'Keys and string values must be double-quoted.';
	}
	if (position >= text.length) {
		return unclosed;
	}
	return undefined;
}

function lastMeaningfulChar(text: string, position: number): string | undefined {
	for (let i = Math.min(position, text.length) - 1; i >= 0; i--) {
		const ch = text[i];
		if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') continue;
		return ch;
	}
	return undefined;
}

/* --------------------------------------------------------------------------
   The scanner: where does the grammar first break?
   -------------------------------------------------------------------------- */

const NUMBER = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
const WHITESPACE = new Set([' ', '\t', '\n', '\r']);

/**
 * Walk the text against the JSON grammar and return the offset of the first
 * offending character — `text.length` for a document that ends too soon,
 * `null` for a document that is valid. Iterative, so nesting depth costs
 * nothing but a stack entry.
 *
 * This is not a second opinion on validity — `JSON.parse` already decided
 * that. It only runs to recover the location the engine did not report.
 */
export function findErrorPosition(text: string): number | null {
	const n = text.length;
	let i = 0;
	const stack: ('array' | 'object')[] = [];
	let mode: 'value' | 'after' = 'value';

	const skipWs = () => {
		while (i < n && WHITESPACE.has(text[i])) i++;
	};

	// Returns null on success (advancing i past the token), or the error offset.
	const scanString = (): number | null => {
		i++; // opening quote
		while (true) {
			if (i >= n) return n; // unterminated
			const ch = text[i];
			if (ch === '"') {
				i++;
				return null;
			}
			if (ch === '\\') {
				i++;
				if (i >= n) return n;
				const esc = text[i];
				if (esc === 'u') {
					for (let k = 1; k <= 4; k++) {
						if (i + k >= n) return n;
						if (!/[0-9a-fA-F]/.test(text[i + k])) return i + k;
					}
					i += 5;
				} else if ('"\\/bfnrt'.includes(esc)) {
					i++;
				} else {
					return i;
				}
			} else if (ch < ' ') {
				return i; // raw control character
			} else {
				i++;
			}
		}
	};

	const scanKeyAndColon = (): number | null => {
		skipWs();
		if (i >= n) return n;
		if (text[i] !== '"') return i;
		const bad = scanString();
		if (bad !== null) return bad;
		skipWs();
		if (i >= n) return n;
		if (text[i] !== ':') return i;
		i++;
		return null;
	};

	while (true) {
		if (mode === 'value') {
			skipWs();
			if (i >= n) return n;
			const ch = text[i];
			if (ch === '{') {
				stack.push('object');
				i++;
				skipWs();
				if (i >= n) return n;
				if (text[i] === '}') {
					i++;
					stack.pop();
					mode = 'after';
					continue;
				}
				const bad = scanKeyAndColon();
				if (bad !== null) return bad;
				continue; // mode stays 'value'
			}
			if (ch === '[') {
				stack.push('array');
				i++;
				skipWs();
				if (i >= n) return n;
				if (text[i] === ']') {
					i++;
					stack.pop();
					mode = 'after';
					continue;
				}
				continue; // mode stays 'value'
			}
			if (ch === '"') {
				const bad = scanString();
				if (bad !== null) return bad;
				mode = 'after';
				continue;
			}
			if (ch === '-' || (ch >= '0' && ch <= '9')) {
				NUMBER.lastIndex = i;
				const match = NUMBER.exec(text);
				if (!match || match[0].length === 0) return i;
				i += match[0].length;
				mode = 'after';
				continue;
			}
			if (text.startsWith('true', i)) {
				i += 4;
				mode = 'after';
				continue;
			}
			if (text.startsWith('false', i)) {
				i += 5;
				mode = 'after';
				continue;
			}
			if (text.startsWith('null', i)) {
				i += 4;
				mode = 'after';
				continue;
			}
			return i;
		}

		// mode === 'after': a complete value just ended.
		skipWs();
		if (stack.length === 0) {
			return i >= n ? null : i; // done, or trailing garbage
		}
		if (i >= n) return n;
		const top = stack[stack.length - 1];
		const ch = text[i];
		if (ch === ',') {
			i++;
			if (top === 'object') {
				const bad = scanKeyAndColon();
				if (bad !== null) return bad;
			}
			mode = 'value';
			continue;
		}
		if (top === 'object' && ch === '}') {
			i++;
			stack.pop();
			continue;
		}
		if (top === 'array' && ch === ']') {
			i++;
			stack.pop();
			continue;
		}
		return i;
	}
}
