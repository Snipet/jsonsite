/** Any value JSON.parse can produce. */
export type JsonValue = null | boolean | number | string | JsonValue[] | JsonObject;

export interface JsonObject {
	[key: string]: JsonValue;
}

/** The six things a tree row can be. */
export type JsonKind = 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null';

/** A step down the tree: an object key or an array index. */
export type PathSegment = string | number;
