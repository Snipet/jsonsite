/**
 * The document the site opens with. Self-describing on purpose: it shows every
 * scalar type, nesting, escapes, unicode and keys that need quoting in a copy
 * path — so the first thing a visitor sees is also a tour of what the tree can
 * render.
 */

const sample = {
	site: 'json[dot]seanfunk',
	purpose: 'Paste JSON, read it as a tree.',
	static: true,
	nothingLeavesYourBrowser: true,
	scalars: {
		string: 'like this one',
		integer: -7,
		float: 42.5,
		huge: 1e100,
		boolean: false,
		nothing: null
	},
	nesting: {
		arrays: [
			[1, 2],
			[3, 4]
		],
		objects: { a: { b: { c: 'deep enough to collapse' } } }
	},
	mixedArray: ['strings', 2, false, null, { and: 'objects' }],
	text: {
		unicode: 'héllo → 世界 🌍',
		escaped: 'line one\nline two, with a "quote"'
	},
	'keys that need quoting': {
		'with spaces': true,
		'with.dots': true,
		'0startsWithADigit': true
	},
	empties: { object: {}, array: [] }
};

export const SAMPLE_JSON = JSON.stringify(sample, null, 2);
