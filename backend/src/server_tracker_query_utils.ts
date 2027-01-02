export type ServerRegionCode = 'eu' | 'na';
export type ServerPoolType = 'first-timers' | 'veterans';
export type ServerSortOption = 'game' | 'id' | 'name' | 'population' | 'age';

export interface SanitizedServerTrackerParams {
  region: ServerRegionCode;
  type: ServerPoolType;
  sort: ServerSortOption;
  desc: '0' | '1';
  page: number;
  q: string;
}

const ALLOWED_REGIONS: ServerRegionCode[] = ['eu', 'na'];
const ALLOWED_POOL_TYPES: ServerPoolType[] = ['first-timers', 'veterans'];
const ALLOWED_SORTS: ServerSortOption[] = ['game', 'id', 'name', 'population', 'age'];

export function sanitize_server_tracker_query_params(raw_params: {
  region?: string | null;
  type?: string | null;
  sort?: string | null;
  desc?: string | null;
  page?: string | number | null;
  q?: string | null;
}): SanitizedServerTrackerParams {
  const raw_region = (raw_params.region ?? 'eu').trim().toLowerCase();
  const region: ServerRegionCode = ALLOWED_REGIONS.includes(raw_region as ServerRegionCode)
    ? (raw_region as ServerRegionCode)
    : 'eu';

  const raw_type = (raw_params.type ?? 'first-timers').trim().toLowerCase();
  const type: ServerPoolType = ALLOWED_POOL_TYPES.includes(raw_type as ServerPoolType)
    ? (raw_type as ServerPoolType)
    : 'first-timers';

  const raw_sort = (raw_params.sort ?? 'game').trim().toLowerCase();
  const sort: ServerSortOption = ALLOWED_SORTS.includes(raw_sort as ServerSortOption)
    ? (raw_sort as ServerSortOption)
    : 'game';

  const desc: '0' | '1' = String(raw_params.desc ?? '1') === '0' ? '0' : '1';

  const parsed_page = Number(raw_params.page ?? 1);
  const page = Number.isFinite(parsed_page)
    ? Math.min(500, Math.max(1, Math.floor(parsed_page)))
    : 1;

  const q = (raw_params.q ?? '').trim().slice(0, 60);

  return { region, type, sort, desc, page, q };
}

export function map_occupancy_code_to_label(
  occupancy_code: number
): 'Open' | 'Filling' | 'Full' | 'Unknown' {
  if (occupancy_code === 0) return 'Open';
  if (occupancy_code === 1) return 'Filling';
  if (occupancy_code === 2) return 'Full';
  return 'Unknown';
}

export function format_elapsed_server_age(
  start_timestamp_ms: number,
  now_timestamp_ms: number
): string {
  const elapsed_ms = Math.max(0, now_timestamp_ms - start_timestamp_ms);
  const total_minutes = Math.floor(elapsed_ms / 60_000);
  if (total_minutes < 1) {
    return '<1m';
  }
  const total_hours = Math.floor(total_minutes / 60);
  const days = Math.floor(total_hours / 24);
  const remaining_hours = total_hours % 24;
  const remaining_minutes = total_minutes % 60;

  if (days >= 7) {
    return new Date(start_timestamp_ms).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });
  }
  if (days > 0) {
    return `${days}d ${remaining_hours}h`;
  }
  if (total_hours > 0) {
    return `${total_hours}h ${remaining_minutes}m`;
  }
  return `${total_minutes}m`;
}

export function format_countdown_until_timestamp(
  target_timestamp_ms: number | null,
  now_timestamp_ms: number
): string {
  if (target_timestamp_ms === null || !Number.isFinite(target_timestamp_ms)) {
    return 'Unknown';
  }
  const remaining_ms = target_timestamp_ms - now_timestamp_ms;
  if (remaining_ms <= 60_000) {
    return 'Due soon';
  }
  const total_minutes = Math.floor(remaining_ms / 60_000);
  const days = Math.floor(total_minutes / 1440);
  const hours = Math.floor((total_minutes % 1440) / 60);
  const minutes = total_minutes % 60;

  if (days > 0) {
    return `${days}d ${hours}h`;
  }
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

export const SERVER_LIFESPAN_DAYS = 7;
export const SERVER_LIFESPAN_MS = SERVER_LIFESPAN_DAYS * 24 * 60 * 60 * 1000;

export function calculate_server_wipe_timestamp(start_timestamp_ms: number): number {
  return start_timestamp_ms + SERVER_LIFESPAN_MS;
}

export function calculate_server_remaining_ms(
  start_timestamp_ms: number,
  now_timestamp_ms: number
): number {
  return Math.max(0, calculate_server_wipe_timestamp(start_timestamp_ms) - now_timestamp_ms);
}

export function calculate_server_lifespan_progress(
  start_timestamp_ms: number,
  now_timestamp_ms: number
): number {
  const elapsed_ms = Math.max(0, now_timestamp_ms - start_timestamp_ms);
  const progress_percent = Math.round((elapsed_ms / SERVER_LIFESPAN_MS) * 100);
  return Math.min(100, Math.max(0, progress_percent));
}

export function format_server_remaining_time(
  start_timestamp_ms: number,
  now_timestamp_ms: number
): string {
  const remaining_ms = calculate_server_remaining_ms(start_timestamp_ms, now_timestamp_ms);
  if (remaining_ms <= 60_000) {
    return 'Wiping soon';
  }
  return format_countdown_until_timestamp(
    calculate_server_wipe_timestamp(start_timestamp_ms),
    now_timestamp_ms
  );
}

export const SERVER_MAX_SPAWN_INTERVAL_HOURS = 4;
export const SERVER_MAX_SPAWN_INTERVAL_MS = SERVER_MAX_SPAWN_INTERVAL_HOURS * 60 * 60 * 1000;

export interface NextNewServerEstimate {
  newest_server_start_ts: number | null;
  four_hour_cap_ts: number | null;
  next_scheduled_ts: number | null;
  latest_guaranteed_ts: number | null;
  latest_source: 'scheduled' | 'four_hour_cap' | null;
  median_gap_ms: number | null;
  typical_estimate_ts: number | null;
  sample_gap_count: number;
}

export function format_duration_compact(duration_ms: number): string {
  const safe_ms = Math.max(0, duration_ms);
  const total_minutes = Math.round(safe_ms / 60_000);
  if (total_minutes < 1) return '<1m';
  const hours = Math.floor(total_minutes / 60);
  const minutes = total_minutes % 60;
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

export function estimate_next_new_server_window(
  recent_start_timestamps_ms: number[],
  next_scheduled_ts: number | null,
  now_timestamp_ms: number
): NextNewServerEstimate {
  const valid_unique_timestamps = Array.from(
    new Set(
      recent_start_timestamps_ms.filter(
        (timestamp_value) => Number.isFinite(timestamp_value) && timestamp_value > 0
      )
    )
  ).sort((first_ts, second_ts) => second_ts - first_ts);

  const newest_server_start_ts = valid_unique_timestamps[0] ?? null;
  const four_hour_cap_ts =
    newest_server_start_ts !== null ? newest_server_start_ts + SERVER_MAX_SPAWN_INTERVAL_MS : null;

  const valid_scheduled_ts =
    next_scheduled_ts !== null &&
    Number.isFinite(next_scheduled_ts) &&
    next_scheduled_ts > now_timestamp_ms
      ? next_scheduled_ts
      : null;

  const positive_gaps_ms: number[] = [];
  for (let index = 0; index < valid_unique_timestamps.length - 1; index += 1) {
    const gap_ms = valid_unique_timestamps[index] - valid_unique_timestamps[index + 1];
    if (gap_ms > 0 && gap_ms <= SERVER_MAX_SPAWN_INTERVAL_MS + 60_000) {
      positive_gaps_ms.push(gap_ms);
    }
  }
  positive_gaps_ms.sort((first_gap, second_gap) => first_gap - second_gap);

  let median_gap_ms: number | null = null;
  if (positive_gaps_ms.length > 0) {
    const middle_index = Math.floor(positive_gaps_ms.length / 2);
    median_gap_ms =
      positive_gaps_ms.length % 2 === 1
        ? positive_gaps_ms[middle_index]
        : Math.round((positive_gaps_ms[middle_index - 1] + positive_gaps_ms[middle_index]) / 2);
  }

  let latest_guaranteed_ts: number | null = null;
  let latest_source: 'scheduled' | 'four_hour_cap' | null = null;
  if (four_hour_cap_ts !== null && valid_scheduled_ts !== null) {
    if (valid_scheduled_ts <= four_hour_cap_ts) {
      latest_guaranteed_ts = valid_scheduled_ts;
      latest_source = 'scheduled';
    } else {
      latest_guaranteed_ts = four_hour_cap_ts;
      latest_source = 'four_hour_cap';
    }
  } else if (four_hour_cap_ts !== null) {
    latest_guaranteed_ts = four_hour_cap_ts;
    latest_source = 'four_hour_cap';
  } else if (valid_scheduled_ts !== null) {
    latest_guaranteed_ts = valid_scheduled_ts;
    latest_source = 'scheduled';
  }

  let typical_estimate_ts: number | null = null;
  if (newest_server_start_ts !== null && median_gap_ms !== null) {
    const raw_estimate = newest_server_start_ts + median_gap_ms;
    typical_estimate_ts =
      latest_guaranteed_ts !== null ? Math.min(raw_estimate, latest_guaranteed_ts) : raw_estimate;
  }

  return {
    newest_server_start_ts,
    four_hour_cap_ts,
    next_scheduled_ts: valid_scheduled_ts,
    latest_guaranteed_ts,
    latest_source,
    median_gap_ms,
    typical_estimate_ts,
    sample_gap_count: positive_gaps_ms.length,
  };
}
