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
