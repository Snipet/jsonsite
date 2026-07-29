/**
 * The site's name, in one place.
 *
 * Written lowercase throughout, with the bracketed `[dot]` kept literally — it is
 * part of the name, not a stand-in for a full stop. Never capitalise it, not even
 * at the start of a sentence or in a page title.
 */

export const BRAND = 'json[dot]seanfunk';

/** The three pieces, for rendering the wordmark with the bracket styled apart. */
export const BRAND_PARTS = ['json', '[dot]', 'seanfunk'] as const;

export const TAGLINE =
	'Paste any JSON and read it as a tree — expand the branches that matter, collapse the ones that don’t.';

/** The public repository, linked from the header and footer. */
export const REPO_URL = 'https://github.com/Snipet/jsonsite';

/** Build a page title. Sub-pages would read "about · json[dot]seanfunk". */
export function pageTitle(section?: string): string {
	return section ? `${section} · ${BRAND}` : BRAND;
}
