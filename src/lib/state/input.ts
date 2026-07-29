/**
 * The one piece of user data the site keeps: the last pasted document, so a
 * reload does not eat it. It stays in this browser's localStorage and nowhere
 * else. Documents past the cap are simply not saved — losing persistence beats
 * fighting the storage quota.
 */

import { browser } from '$app/environment';

const KEY = 'json-seanfunk:input:v1';

/** localStorage stores UTF-16 code units; stay well inside the usual 5 MB. */
const MAX_SAVED_LENGTH = 256 * 1024;

/** The saved document, or null if nothing (or nothing restorable) is stored. */
export function loadInput(): string | null {
	if (!browser) return null;
	try {
		return localStorage.getItem(KEY);
	} catch {
		return null;
	}
}

export function saveInput(text: string): void {
	if (!browser) return;
	try {
		if (text.length > MAX_SAVED_LENGTH) return;
		localStorage.setItem(KEY, text);
	} catch {
		// Private browsing or a full quota: the site still works, it just forgets.
	}
}
