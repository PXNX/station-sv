// `$app/paths` stand-in: fills [params] and prefixes nothing (no base path).
export function resolve(id: string, params: Record<string, string> = {}): string {
	const filled = id.replace(/\[([^\]]+)\]/g, (_, key: string) => params[key] ?? `[${key}]`);
	return filled.startsWith('/') ? filled : `/${filled}`;
}

export function asset(path: string): string {
	return path.startsWith('/') ? path : `/${path}`;
}

export function match(url: URL | string) {
	const pathname = typeof url === 'string' ? url : url.pathname;
	return Promise.resolve(pathname === '/' ? { id: '/' } : null);
}
