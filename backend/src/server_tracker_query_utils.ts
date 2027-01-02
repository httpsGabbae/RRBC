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
