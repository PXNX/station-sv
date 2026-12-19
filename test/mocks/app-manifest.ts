// Minimal `$app/manifest` stand-in for service-worker tests.
export const assets: { path: string }[] = [{ path: 'favicon.png' }];
export const immutable: { path: string }[] = [{ path: '_app/immutable/entry.js' }];
export const prerendered: { path: string }[] = [{ path: 'offline' }];
export const version = 'test';
