// Mutable stand-in for `$app/env` in tests.
export let browser = true;
export const dev = true;
export const building = false;
export const version = 'test';

export function setBrowser(value: boolean) {
	browser = value;
}
