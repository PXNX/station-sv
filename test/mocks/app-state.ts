// Minimal `$app/state` stand-in. Tests set the fields before rendering.
export const page = {
	url: new URL('http://localhost/'),
	route: { id: '/' },
	status: 200,
	error: null as { message: string } | null,
	data: {},
	params: {},
	state: {}
};

export const navigating = {
	from: null as { url: URL } | null,
	to: null as { url: URL } | null,
	type: null as string | null,
	willUnload: null as boolean | null,
	delta: null as number | null,
	complete: null as Promise<void> | null
};

export const updated = {
	current: false,
	check: async () => false
};

/** Point the mock at another URL, e.g. before rendering a route component. */
export function setPageUrl(url: string) {
	page.url = new URL(url, 'http://localhost');
}

/** Restore the default state; called from test/setup.ts between tests. */
export function resetAppState() {
	page.url = new URL('http://localhost/');
	page.status = 200;
	page.error = null;
	navigating.from = null;
	navigating.to = null;
	navigating.type = null;
	navigating.willUnload = null;
	navigating.delta = null;
	navigating.complete = null;
}
