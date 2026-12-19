// Aggregate "telemetry" for admins, derived only from data the database
// already holds - no page views, IPs or user agents are recorded. Every metric
// is one cheap aggregate query; the insights page runs them in parallel.
import { sql } from 'drizzle-orm';
import { db } from './db';

/** postgres-js returns a RowList, PGlite a Results object; both carry rows. */
function rowsOf<T>(result: unknown): T[] {
	if (Array.isArray(result)) return result as T[];
	const maybe = result as { rows?: T[] } | null;
	return maybe?.rows ?? [];
}

async function executeRows<T>(statement: ReturnType<typeof sql>): Promise<T[]> {
	try {
		return rowsOf<T>(await db.execute(statement));
	} catch (error) {
		// Drizzle wraps the driver error; the cause is what Postgres actually said.
		console.error('insights query failed:', (error as { cause?: unknown }).cause ?? error);
		throw error;
	}
}

async function queryOne<T>(statement: ReturnType<typeof sql>): Promise<T> {
	return (await executeRows<T>(statement))[0];
}

export interface AmenityCoverage {
	stations: number;
	warm_sleep_known: number;
	outlets_known: number;
	toilets_known: number;
	toilets_at_night_known: number;
	open_24h_known: number;
	opening_hours_known: number;
	wifi_known: number;
	wifi_limit_known: number;
	additional_info_known: number;
}

/** How many stations have each amenity actually known (NULL means nobody knows). */
export function amenityCoverage(): Promise<AmenityCoverage> {
	return queryOne<AmenityCoverage>(sql`
		SELECT
			count(*)::int AS stations,
			count(has_warm_sleep)::int AS warm_sleep_known,
			count(has_outlets)::int AS outlets_known,
			count(has_toilets)::int AS toilets_known,
			count(toilets_open_at_night)::int AS toilets_at_night_known,
			count(is_open_24h)::int AS open_24h_known,
			count(opening_hours)::int AS opening_hours_known,
			count(has_wifi)::int AS wifi_known,
			count(wifi_has_limit)::int AS wifi_limit_known,
			count(additional_info)::int AS additional_info_known
		FROM stations
	`);
}

export interface DataGaps {
	missing_station_id: number;
	no_amenities_at_all: number;
	no_hours_at_all: number;
	no_additional_info: number;
}

/** Stations that are dead ends for a visitor: nothing known, nothing to show. */
export function dataGaps(): Promise<DataGaps> {
	return queryOne<DataGaps>(sql`
		SELECT
			count(*) FILTER (WHERE station_id_ger IS NULL)::int AS missing_station_id,
			count(*) FILTER (
				WHERE has_warm_sleep IS NULL AND has_outlets IS NULL
					AND has_toilets IS NULL AND is_open_24h IS NULL AND has_wifi IS NULL
			)::int AS no_amenities_at_all,
			count(*) FILTER (WHERE opening_hours IS NULL AND is_open_24h IS NULL)::int AS no_hours_at_all,
			count(*) FILTER (WHERE additional_info IS NULL)::int AS no_additional_info
		FROM stations
	`);
}

export interface OperationsCoverage {
	stations: number;
	with_operations: number;
	with_ds100: number;
	ris_active: number;
	iris_active: number;
	ris_unknown: number;
	no_transports: number;
	stale_90d: number;
}

/** Identifier and service coverage from the imported operations data. */
export function operationsCoverage(): Promise<OperationsCoverage> {
	return queryOne<OperationsCoverage>(sql`
		SELECT
			count(*)::int AS stations,
			count(o.station_eva)::int AS with_operations,
			count(*) FILTER (WHERE o.ds100 IS NOT NULL)::int AS with_ds100,
			count(*) FILTER (WHERE o.is_active_ris)::int AS ris_active,
			count(*) FILTER (WHERE o.is_active_iris)::int AS iris_active,
			count(*) FILTER (WHERE o.is_active_ris IS NULL)::int AS ris_unknown,
			count(*) FILTER (WHERE o.available_transports = '[]'::jsonb)::int AS no_transports,
			count(*) FILTER (WHERE o.imported_at < now() - interval '90 days')::int AS stale_90d
		FROM stations s
		LEFT JOIN station_operations o ON o.station_eva = s.eva
	`);
}

export interface CategoryCount {
	category: number;
	stations: number;
}

export function categoryDistribution(): Promise<CategoryCount[]> {
	return executeRows(sql`
		SELECT category, count(*)::int AS stations
		FROM stations
		GROUP BY category
		ORDER BY category
	`).then(rowsOf<CategoryCount>);
}

export interface CityCount {
	city: string;
	stations: number;
}

export function topCities(limit = 10): Promise<CityCount[]> {
	return executeRows(sql`
		SELECT city, count(*)::int AS stations
		FROM stations
		GROUP BY city
		ORDER BY count(*) DESC, city
		LIMIT ${limit}
	`).then(rowsOf<CityCount>);
}

export interface QueueStatus {
	status: string;
	edits: number;
	oldest: string | null;
	newest: string | null;
}

export function queueByStatus(): Promise<QueueStatus[]> {
	return executeRows(sql`
		SELECT
			status,
			count(*)::int AS edits,
			min(created_at)::text AS oldest,
			max(created_at)::text AS newest
		FROM pending_edits
		GROUP BY status
		ORDER BY edits DESC
	`).then(rowsOf<QueueStatus>);
}

export interface QueueAges {
	open: number;
	lt_1d: number;
	d1_3: number;
	d3_7: number;
	d7_30: number;
	gt_30d: number;
	oldest_age_days: number | null;
	stations_with_multiple_pending: number;
}

/** Is the review queue draining, and how old is the oldest open edit? */
export async function queueAges(): Promise<QueueAges> {
	const ages = await queryOne<Omit<QueueAges, 'stations_with_multiple_pending'>>(sql`
		SELECT
			count(*)::int AS open,
			count(*) FILTER (WHERE created_at > now() - interval '1 day')::int AS lt_1d,
			count(*) FILTER (WHERE created_at <= now() - interval '1 day'
				AND created_at > now() - interval '3 days')::int AS d1_3,
			count(*) FILTER (WHERE created_at <= now() - interval '3 days'
				AND created_at > now() - interval '7 days')::int AS d3_7,
			count(*) FILTER (WHERE created_at <= now() - interval '7 days'
				AND created_at > now() - interval '30 days')::int AS d7_30,
			count(*) FILTER (WHERE created_at <= now() - interval '30 days')::int AS gt_30d,
			round(extract(epoch FROM now() - min(created_at)) / 86400)::float8 AS oldest_age_days
		FROM pending_edits
		WHERE status = 'pending'
	`);

	const contention = await queryOne<{ stations_with_multiple_pending: number }>(sql`
		SELECT count(*)::int AS stations_with_multiple_pending
		FROM (
			SELECT station_eva
			FROM pending_edits
			WHERE status = 'pending'
			GROUP BY station_eva
			HAVING count(*) > 1
		) AS multi
	`);

	return { ...ages, stations_with_multiple_pending: contention.stations_with_multiple_pending };
}

export interface ReviewWeek {
	week: string;
	approved: number;
	rejected: number;
}

/** How many edits were reviewed per week - a flat line while the queue grows is the alarm. */
export function reviewThroughput(): Promise<ReviewWeek[]> {
	return executeRows(sql`
		SELECT
			to_char(date_trunc('week', reviewed_at), 'YYYY-MM-DD') AS week,
			count(*) FILTER (WHERE status = 'approved')::int AS approved,
			count(*) FILTER (WHERE status = 'rejected')::int AS rejected
		FROM pending_edits
		WHERE reviewed_at IS NOT NULL
		GROUP BY 1
		ORDER BY 1
	`).then(rowsOf<ReviewWeek>);
}

export interface ReviewLatency {
	reviewed: number;
	approved: number;
	rejected: number;
	approval_rate_pct: number | null;
	median_review_hours: number | null;
	p90_review_hours: number | null;
}

/** Approval rate and how long an edit waits for review. */
export function reviewLatency(): Promise<ReviewLatency> {
	return queryOne<ReviewLatency>(sql`
		SELECT
			count(*) FILTER (WHERE reviewed_at IS NOT NULL)::int AS reviewed,
			count(*) FILTER (WHERE status = 'approved')::int AS approved,
			count(*) FILTER (WHERE status = 'rejected')::int AS rejected,
			round(
				count(*) FILTER (WHERE status = 'approved')::numeric * 100
				/ nullif(count(*) FILTER (WHERE reviewed_at IS NOT NULL), 0), 1
			)::float8 AS approval_rate_pct,
			round((percentile_cont(0.5) WITHIN GROUP (
				ORDER BY extract(epoch FROM reviewed_at - created_at)
			) FILTER (WHERE reviewed_at IS NOT NULL))::numeric / 3600, 1)::float8 AS median_review_hours,
			round((percentile_cont(0.9) WITHIN GROUP (
				ORDER BY extract(epoch FROM reviewed_at - created_at)
			) FILTER (WHERE reviewed_at IS NOT NULL))::numeric / 3600, 1)::float8 AS p90_review_hours
		FROM pending_edits
	`);
}

export interface Contributor {
	id: string;
	name: string | null;
	pending: number;
	approved: number;
	rejected: number;
	submitted: number;
	last_submitted: string | null;
}

/** Top submitters by edit count; names only, never email or picture. */
export function topContributors(limit = 10): Promise<Contributor[]> {
	return executeRows(sql`
		SELECT
			u.id,
			u.name,
			count(*) FILTER (WHERE p.status = 'pending')::int AS pending,
			count(*) FILTER (WHERE p.status = 'approved')::int AS approved,
			count(*) FILTER (WHERE p.status = 'rejected')::int AS rejected,
			count(*)::int AS submitted,
			max(p.created_at)::text AS last_submitted
		FROM pending_edits p
		JOIN users u ON u.id = p.user_id
		GROUP BY u.id, u.name
		ORDER BY submitted DESC
		LIMIT ${limit}
	`).then(rowsOf<Contributor>);
}

export interface UserWeek {
	week: string;
	new_users: number;
}

export function userGrowth(): Promise<UserWeek[]> {
	return executeRows(sql`
		SELECT
			to_char(date_trunc('week', created_at), 'YYYY-MM-DD') AS week,
			count(*)::int AS new_users
		FROM users
		GROUP BY 1
		ORDER BY 1
	`).then(rowsOf<UserWeek>);
}

export interface People {
	users: number;
	admins: number;
	unexpired_sessions: number;
	users_with_session: number;
}

/** Sessions are a 30-day proxy for "signed in recently", not "online now". */
export async function peopleTotals(): Promise<People> {
	const users = await queryOne<{ users: number; admins: number }>(sql`
		SELECT count(*)::int AS users, count(*) FILTER (WHERE is_admin)::int AS admins FROM users
	`);
	const sessionRows = await queryOne<{
		unexpired_sessions: number;
		users_with_session: number;
	}>(sql`
		SELECT count(*)::int AS unexpired_sessions, count(DISTINCT user_id)::int AS users_with_session
		FROM sessions
		WHERE expires_at > now()
	`);
	return { ...users, ...sessionRows };
}

/** Everything the insights page needs, fetched together. */
export async function loadInsights() {
	const [
		coverage,
		gaps,
		operations,
		categories,
		cities,
		statuses,
		ages,
		throughput,
		latency,
		contributors,
		growth,
		people
	] = await Promise.all([
		amenityCoverage(),
		dataGaps(),
		operationsCoverage(),
		categoryDistribution(),
		topCities(),
		queueByStatus(),
		queueAges(),
		reviewThroughput(),
		reviewLatency(),
		topContributors(),
		userGrowth(),
		peopleTotals()
	]);

	return {
		coverage,
		gaps,
		operations,
		categories,
		cities,
		statuses,
		ages,
		throughput,
		latency,
		contributors,
		growth,
		people
	};
}
