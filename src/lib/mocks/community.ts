// src/lib/mocks/community.ts
// Users, sessions, pending edits and photo fixtures for the mock database.
import type { StationPhoto } from '#lib/types';

export interface MockUserRow {
	id: string;
	email: string;
	name: string;
	picture: string | null;
	isAdmin: boolean;
}

export const mockUsers: MockUserRow[] = [
	{
		id: 'mock-admin',
		email: 'admin@example.com',
		name: 'Ada Admin',
		picture: null,
		isAdmin: true
	},
	{
		id: 'mock-user',
		email: 'traveler@example.com',
		name: 'Mira Traveler',
		picture: null,
		isAdmin: false
	}
];

/** Plain tokens; the mock database stores their sha256 hash like the real auth code. */
export const mockSessions = [
	{ token: 'mock-admin-session', userId: 'mock-admin' },
	{ token: 'mock-user-session', userId: 'mock-user' }
] as const;

export interface MockPendingEditRow {
	stationEva: number;
	userId: string;
	hasWarmSleep: boolean | null;
	sleepNotes: string | null;
	hasOutlets: boolean | null;
	outletNotes: string | null;
	hasToilets: boolean | null;
	toiletNotes: string | null;
	toiletsOpenAtNight: boolean | null;
	isOpen24h: boolean | null;
	openingHours: string | null;
	hasWifi: boolean | null;
	wifiHasLimit: boolean | null;
	wifiNotes: string | null;
	additionalInfo: string | null;
	status: string;
}

export const mockPendingEdits: MockPendingEditRow[] = [
	{
		stationEva: 8011160,
		userId: 'mock-user',
		hasWarmSleep: true,
		sleepNotes: 'The quiet corner behind platform 7 is the warmest.',
		hasOutlets: true,
		outletNotes: null,
		hasToilets: true,
		toiletNotes: null,
		toiletsOpenAtNight: true,
		isOpen24h: true,
		openingHours: null,
		hasWifi: true,
		wifiHasLimit: false,
		wifiNotes: null,
		additionalInfo: null,
		status: 'pending'
	},
	{
		stationEva: 8000261,
		userId: 'mock-user',
		hasWarmSleep: null,
		sleepNotes: null,
		hasOutlets: true,
		outletNotes: null,
		hasToilets: null,
		toiletNotes: null,
		toiletsOpenAtNight: null,
		isOpen24h: null,
		openingHours: null,
		hasWifi: null,
		wifiHasLimit: null,
		wifiNotes:
			'https://example.com/an-extremely-long-unbroken-note-that-should-never-overflow-the-diff-box-abcdefghijklmnopqrstuvwxyz',
		additionalInfo: 'A long note without spaces to exercise overflow handling.',
		status: 'pending'
	}
];

/** Photos returned by the mock in place of the Railway-Stations.org API. */
export const mockStationPhotos: StationPhoto[] = [
	{ path: 'icon-512.png', photographer: 'Mock Photographer', createdAt: '2026-11-02' },
	{ path: 'icon-512.png', photographer: 'Second Photographer', createdAt: '2026-03-18' }
];
