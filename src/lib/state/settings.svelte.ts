/**
 * Appearance settings, persisted to localStorage.
 *
 * Reads are safe during prerendering: the defaults are used on the server and
 * the stored values are adopted on mount, which keeps the prerendered HTML
 * stable. The inline script in app.html applies the same values before first
 * paint so a hard refresh never flashes the wrong theme.
 */

import { browser } from '$app/environment';

export type Theme = 'dark' | 'light' | 'system';
export type Density = 'comfortable' | 'compact';
export type MotionPref = 'system' | 'full' | 'reduced';

export interface SettingsShape {
	theme: Theme;
	density: Density;
	motion: MotionPref;
}

const DEFAULTS: SettingsShape = {
	theme: 'system',
	density: 'comfortable',
	motion: 'system'
};

const VALID: { [K in keyof SettingsShape]: readonly SettingsShape[K][] } = {
	theme: ['dark', 'light', 'system'],
	density: ['comfortable', 'compact'],
	motion: ['system', 'full', 'reduced']
};

const KEY = 'json-seanfunk:settings:v1';

function load(): SettingsShape {
	if (!browser) return { ...DEFAULTS };
	try {
		const raw = localStorage.getItem(KEY);
		if (!raw) return { ...DEFAULTS };
		const parsed = JSON.parse(raw) as Partial<SettingsShape>;
		// Only adopt values we know about, so a stale payload cannot inject junk.
		const merged = { ...DEFAULTS };
		for (const key of Object.keys(DEFAULTS) as (keyof SettingsShape)[]) {
			const candidate = parsed[key];
			if (candidate !== undefined && (VALID[key] as readonly string[]).includes(candidate)) {
				// @ts-expect-error — key-wise assignment of a validated value
				merged[key] = candidate;
			}
		}
		return merged;
	} catch {
		return { ...DEFAULTS };
	}
}

class Settings {
	#value = $state<SettingsShape>({ ...DEFAULTS });
	#hydrated = $state(false);

	get current(): SettingsShape {
		return this.#value;
	}

	get hydrated(): boolean {
		return this.#hydrated;
	}

	/** Adopt stored values. Call once, from the root layout's mount. */
	hydrate() {
		if (!browser || this.#hydrated) return;
		this.#value = load();
		this.#hydrated = true;
	}

	set<K extends keyof SettingsShape>(key: K, value: SettingsShape[K]) {
		this.#value = { ...this.#value, [key]: value };
		this.#persist();
	}

	reset() {
		this.#value = { ...DEFAULTS };
		this.#persist();
	}

	#persist() {
		if (!browser) return;
		try {
			localStorage.setItem(KEY, JSON.stringify(this.#value));
		} catch {
			// Private browsing or a full quota: the site still works, it just forgets.
		}
	}

	/** The `data-*` attributes the root element should carry. */
	get documentAttributes(): Record<string, string> {
		const s = this.#value;
		const attrs: Record<string, string> = { 'data-density': s.density };
		if (s.theme !== 'system') attrs['data-theme'] = s.theme;
		if (s.motion !== 'system') attrs['data-motion'] = s.motion;
		return attrs;
	}
}

export const settings = new Settings();

export const SETTING_LABELS = {
	theme: { system: 'Auto', light: 'Light', dark: 'Dark' },
	density: { comfortable: 'Comfortable', compact: 'Compact' },
	motion: { system: 'Auto', full: 'Full', reduced: 'Reduced' }
} as const;
