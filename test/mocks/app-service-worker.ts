// `$app/service-worker` stand-in: `self` records listeners so tests can invoke
// them like the browser would.
export const listeners: Record<string, (event: unknown) => void> = {};

export const self = {
	addEventListener: (type: string, listener: (event: unknown) => void) => {
		listeners[type] = listener;
	},
	skipWaiting: () => {},
	clients: { claim: () => {} },
	location: { origin: 'http://localhost' }
};
