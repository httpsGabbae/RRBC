import React, { useEffect, useState } from 'react';
import {
  Server,
  RefreshCw,
  Search,
  Star,
  Clock,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ChevronDown,
  Activity,
  X,
} from 'lucide-react';
import type {
  MetaforgePlayersResponse,
  MetaforgeServerEntry,
  MetaforgeServerHistoryResponse,
  MetaforgeServersResponse,
} from '../../../backend/src/knowledge_database_types.ts';
import {
  calculate_server_lifespan_progress,
  calculate_server_remaining_ms,
  calculate_server_wipe_timestamp,
  estimate_next_new_server_window,
  format_countdown_until_timestamp,
  format_duration_compact,
  format_elapsed_server_age,
  format_server_remaining_time,
  map_occupancy_code_to_label,
} from '../../../backend/src/server_tracker_query_utils.ts';
import type {
  ServerPoolType,
  ServerRegionCode,
  ServerSortOption,
} from '../../../backend/src/server_tracker_query_utils.ts';
import {
  fetch_live_player_count,
  fetch_live_servers,
  fetch_server_history,
} from '../services/companion_api_client.ts';

interface TrackedServerBookmark {
  key: string;
  id: number;
  name: string;
  region: ServerRegionCode;
  type: ServerPoolType;
}

const WATCHLIST_STORAGE_KEY = 'looty_bay_tracked_servers_v1';

function read_saved_watchlist(): TrackedServerBookmark[] {
  try {
    const raw = window.localStorage.getItem(WATCHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TrackedServerBookmark[]) : [];
  } catch {
    return [];
  }
}

function get_occupancy_badge_style(occupancy_code: number): string {
  if (occupancy_code === 0) {
    return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400';
  }
  if (occupancy_code === 1) {
    return 'border-amber-500/30 bg-amber-500/10 text-amber-300';
  }
  if (occupancy_code === 2) {
    return 'border-rose-500/35 bg-rose-500/10 text-rose-400';
  }
  return 'border-white/10 bg-white/[0.04] text-[var(--text-secondary)]';
}

function format_short_datetime(timestamp_ms: number | null): string {
  if (timestamp_ms === null || !Number.isFinite(timestamp_ms)) return '—';
  return new Date(timestamp_ms).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function get_remaining_time_color_class(remaining_ms: number): string {
  const two_hours_ms = 2 * 60 * 60 * 1000;
  const twelve_hours_ms = 12 * 60 * 60 * 1000;
  if (remaining_ms <= two_hours_ms) return 'text-rose-300';
  if (remaining_ms <= twelve_hours_ms) return 'text-amber-300';
  return 'text-[var(--text-secondary)]';
}

function get_remaining_badge_style(remaining_ms: number): string {
  const two_hours_ms = 2 * 60 * 60 * 1000;
  const twelve_hours_ms = 12 * 60 * 60 * 1000;
  if (remaining_ms <= two_hours_ms) {
    return 'border-rose-500/35 bg-rose-500/10 text-rose-300';
  }
  if (remaining_ms <= twelve_hours_ms) {
    return 'border-amber-500/35 bg-amber-500/10 text-amber-300';
  }
  return 'border-[var(--border-subtle)] bg-white/[0.04] text-[var(--text-secondary)]';
}

export function LiveServerTrackerView(): React.ReactElement {
  const [region, set_region] = useState<ServerRegionCode>('eu');
  const [pool_type, set_pool_type] = useState<ServerPoolType>('first-timers');
  const [sort_by, set_sort_by] = useState<ServerSortOption>('game');
  const [sort_desc, set_sort_desc] = useState<'0' | '1'>('1');
  const [page, set_page] = useState<number>(1);
  const [search_input, set_search_input] = useState<string>('');
  const [debounced_query, set_debounced_query] = useState<string>('');
  const [refresh_nonce, set_refresh_nonce] = useState<number>(0);

  const [players_data, set_players_data] = useState<MetaforgePlayersResponse | null>(null);
  const [servers_data, set_servers_data] = useState<MetaforgeServersResponse | null>(null);
  const [upcoming_wipe_servers, set_upcoming_wipe_servers] = useState<MetaforgeServerEntry[]>([]);
  const [newest_spawn_timestamps, set_newest_spawn_timestamps] = useState<number[]>([]);
  const [show_more_upcoming, set_show_more_upcoming] = useState<boolean>(false);
  const [now_ms, set_now_ms] = useState<number>(() => Date.now());
  const [loading_list, set_loading_list] = useState<boolean>(true);
  const [error_message, set_error_message] = useState<string | null>(null);

  const [watchlist, set_watchlist] = useState<TrackedServerBookmark[]>(() =>
    typeof window !== 'undefined' ? read_saved_watchlist() : []
  );
  const [only_tracked, set_only_tracked] = useState<boolean>(false);

  const [selected_server, set_selected_server] = useState<MetaforgeServerEntry | null>(null);
  const [history_data, set_history_data] = useState<MetaforgeServerHistoryResponse | null>(null);
  const [loading_history, set_loading_history] = useState<boolean>(false);
  const [show_closed_servers, set_show_closed_servers] = useState<boolean>(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      set_debounced_query(search_input.trim());
      set_page(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search_input]);

  useEffect(() => {
    try {
      window.localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(watchlist));
    } catch {
      // Ignore storage quota errors
    }
  }, [watchlist]);

  useEffect(() => {
    void fetch_live_player_count().then((payload) => {
      if (payload) set_players_data(payload);
    });
  }, [refresh_nonce]);

  useEffect(() => {
    let is_cancelled = false;
    set_loading_list(true);
    set_error_message(null);

    void fetch_live_servers({
      region,
      type: pool_type,
      sort: sort_by,
      desc: sort_desc,
      page,
      q: debounced_query,
    }).then((result) => {
      if (is_cancelled) return;
      if (result.error) {
        set_error_message(result.error);
      } else {
        set_servers_data(result.data);
      }
      set_loading_list(false);
    });

    return () => {
      is_cancelled = true;
    };
  }, [region, pool_type, sort_by, sort_desc, page, debounced_query, refresh_nonce]);

  useEffect(() => {
    const clock_interval = window.setInterval(() => {
      set_now_ms(Date.now());
    }, 30_000);
    return () => window.clearInterval(clock_interval);
  }, []);

  useEffect(() => {
    let is_cancelled = false;
    void Promise.all([
      fetch_live_servers({
        region,
        type: pool_type,
        sort: 'age',
        desc: '1',
        page: 1,
        q: '',
      }),
      fetch_live_servers({
        region,
        type: pool_type,
        sort: 'age',
        desc: '0',
        page: 1,
        q: '',
      }),
    ]).then(([oldest_result, newest_result]) => {
      if (is_cancelled) return;
      if (!oldest_result.error && oldest_result.data) {
        const sorted_by_wipe = [...oldest_result.data.servers].sort(
          (first_server, second_server) =>
            calculate_server_wipe_timestamp(first_server.startTs) -
            calculate_server_wipe_timestamp(second_server.startTs)
        );
        set_upcoming_wipe_servers(sorted_by_wipe.slice(0, 12));
      }
      if (!newest_result.error && newest_result.data) {
        set_newest_spawn_timestamps(newest_result.data.servers.map((server_item) => server_item.startTs));
      }
    });
    return () => {
      is_cancelled = true;
    };
  }, [region, pool_type, refresh_nonce]);

  useEffect(() => {
    if (!selected_server) {
      set_history_data(null);
      return;
    }
    let is_cancelled = false;
    set_loading_history(true);
    void fetch_server_history(region, selected_server.id, pool_type).then((payload) => {
      if (is_cancelled) return;
      set_history_data(payload);
      set_loading_history(false);
    });
    return () => {
      is_cancelled = true;
    };
  }, [selected_server, region, pool_type]);

  const tracked_key_set = new Set(watchlist.map((bookmark) => bookmark.key));
  const visible_upcoming_servers = show_more_upcoming
    ? upcoming_wipe_servers.slice(0, 12)
    : upcoming_wipe_servers.slice(0, 6);
  const next_new_server_estimate = estimate_next_new_server_window(
    newest_spawn_timestamps,
    servers_data?.region.nextScheduledTs ?? null,
    now_ms
  );

  const toggle_track_server = (server_entry: MetaforgeServerEntry) => {
    const bookmark_key = `${region}:${pool_type}:${server_entry.id}`;
    set_watchlist((previous) => {
      if (previous.some((item) => item.key === bookmark_key)) {
        return previous.filter((item) => item.key !== bookmark_key);
      }
      return [
        ...previous,
        {
          key: bookmark_key,
          id: server_entry.id,
          name: server_entry.name,
          region,
          type: pool_type,
        },
      ];
    });
  };

  const remove_bookmark = (bookmark_key: string) => {
    set_watchlist((previous) => previous.filter((item) => item.key !== bookmark_key));
  };

  const jump_to_bookmark = (bookmark: TrackedServerBookmark) => {
    set_region(bookmark.region);
    set_pool_type(bookmark.type);
    set_search_input(String(bookmark.id));
    set_debounced_query(String(bookmark.id));
    set_page(1);
    set_only_tracked(false);
  };

  const visible_servers = (servers_data?.servers ?? []).filter((server_entry) => {
    if (!only_tracked) return true;
    return tracked_key_set.has(`${region}:${pool_type}:${server_entry.id}`);
  });

  const sparkline_points = history_data?.points ?? [];
  let sparkline_polyline = '';
  let sparkline_area = '';
  if (sparkline_points.length > 1) {
    const max_pop = Math.max(2, ...sparkline_points.map((pt) => pt.population));
    sparkline_polyline = sparkline_points
      .map((pt, point_index) => {
        const plot_x = (point_index / (sparkline_points.length - 1)) * 280;
        const plot_y = 60 - (pt.population / max_pop) * 52 - 4;
        return `${plot_x.toFixed(1)},${plot_y.toFixed(1)}`;
      })
      .join(' ');
    sparkline_area = `0,60 ${sparkline_polyline} 280,60`;
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="vault-panel rounded-2xl p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <Server className="h-4 w-4 text-emerald-400" />
            <h2 className="text-lg font-semibold text-white">Servers</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono-code font-medium text-emerald-300 tabular-nums">
              <span className="vault-live-dot h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {players_data?.players !== null && players_data?.players !== undefined
                ? `${players_data.players.toLocaleString()} online`
                : '— online'}
            </span>
            {servers_data?.region.nextScheduledTs && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 font-mono-code text-amber-300 tabular-nums">
                <Clock className="h-3 w-3" />
                Next launch in{' '}
                {format_countdown_until_timestamp(servers_data.region.nextScheduledTs, now_ms)}
              </span>
            )}
            <button
              type="button"
              onClick={() => set_refresh_nonce((prev) => prev + 1)}
              className="emil-press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3 py-1.5 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-white"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading_list ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {(servers_data?.maintenance.active || servers_data?.maintenance.notice) && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 p-2.5 text-xs text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <span>
              <strong>Maintenance:</strong>{' '}
              {servers_data.maintenance.notice ?? 'Scheduled maintenance is currently active.'}
            </span>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-0.5">
            {(servers_data?.regions ?? [
              { id: 'eu', name: 'Europe', count: 0 },
              { id: 'na', name: 'North America', count: 0 },
            ]).map((region_opt) => {
              const is_active = region === region_opt.id;
              return (
                <button
                  key={region_opt.id}
                  type="button"
                  onClick={() => {
                    set_region(region_opt.id === 'na' ? 'na' : 'eu');
                    set_page(1);
                    set_selected_server(null);
                  }}
                  className={`emil-press cursor-pointer rounded-md px-2.5 py-1 font-medium tabular-nums ${
                    is_active
                      ? 'bg-white/[0.1] text-white'
                      : 'text-[var(--text-secondary)] hover:text-white'
                  }`}
                >
                  {region_opt.name}{' '}
                  <span className="font-mono-code text-[var(--text-muted)]">
                    {region_opt.count || ''}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-0.5">
            {(servers_data?.types ?? [
              { id: 'first-timers', name: 'First-timers', count: 0 },
              { id: 'veterans', name: 'Veterans', count: 0 },
            ]).map((type_opt) => {
              const is_active = pool_type === type_opt.id;
              return (
                <button
                  key={type_opt.id}
                  type="button"
                  onClick={() => {
                    set_pool_type(type_opt.id === 'veterans' ? 'veterans' : 'first-timers');
                    set_page(1);
                    set_selected_server(null);
                  }}
                  className={`emil-press cursor-pointer rounded-md px-2.5 py-1 font-medium tabular-nums ${
                    is_active
                      ? 'bg-white/[0.1] text-white'
                      : 'text-[var(--text-secondary)] hover:text-white'
                  }`}
                >
                  {type_opt.name}{' '}
                  <span className="font-mono-code text-[var(--text-muted)]">
                    {type_opt.count || ''}
                  </span>
                </button>
              );
            })}
          </div>

          <label className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              type="search"
              value={search_input}
              onChange={(event) => set_search_input(event.target.value)}
              placeholder="Search server name or #ID..."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] py-1.5 pr-3 pl-8 text-xs text-white placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)]"
            />
          </label>

          <select
            value={sort_by}
            onChange={(event) => {
              set_sort_by(event.target.value as ServerSortOption);
              set_page(1);
            }}
            aria-label="Sort servers"
            className="emil-press cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2.5 py-1.5 text-xs text-white"
          >
            <option value="game">Game order</option>
            <option value="age">Age</option>
            <option value="population">Population</option>
            <option value="name">Name</option>
            <option value="id">Server ID</option>
          </select>

          <button
            type="button"
            onClick={() => set_sort_desc((prev) => (prev === '1' ? '0' : '1'))}
            className="emil-press inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2.5 py-1.5 text-[var(--text-secondary)] hover:text-white"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            {sort_desc === '1' ? 'Desc' : 'Asc'}
          </button>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-[var(--text-secondary)] hover:text-white">
            <input
              type="checkbox"
              checked={only_tracked}
              onChange={(event) => set_only_tracked(event.target.checked)}
              className="accent-white"
            />
            <span className="tabular-nums">Tracked ({watchlist.length})</span>
          </label>
        </div>
      </div>

      {(visible_upcoming_servers.length > 0 ||
        next_new_server_estimate.latest_guaranteed_ts !== null) && (
        <div className="vault-panel rounded-2xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-amber-300" />
              <h3 className="text-sm font-semibold text-white">Upcoming servers</h3>
              <span className="rounded border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-0.5 font-mono-code text-[10px] text-[var(--text-secondary)]">
                7-day cycle
              </span>
            </div>

            {servers_data?.region.nextScheduledTs && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 px-3 py-1 font-mono-code text-[11px] text-amber-200 tabular-nums">
                Daily drop in{' '}
                {format_countdown_until_timestamp(servers_data.region.nextScheduledTs, now_ms)} ·{' '}
                {format_short_datetime(servers_data.region.nextScheduledTs)}
              </span>
            )}
          </div>

          {next_new_server_estimate.latest_guaranteed_ts !== null && (
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="vault-inset rounded-xl border-amber-500/25 p-3">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-[var(--text-secondary)]">Next server (latest)</span>
                  <span className="rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 font-mono-code text-[9px] font-medium text-amber-200">
                    {next_new_server_estimate.latest_source === 'scheduled' ? 'Daily drop' : '4h cap'}
                  </span>
                </div>
                <div className="mt-1 font-mono-code text-base font-semibold text-amber-200 tabular-nums">
                  {format_countdown_until_timestamp(
                    next_new_server_estimate.latest_guaranteed_ts,
                    now_ms
                  )}
                </div>
                <div className="mt-0.5 font-mono-code text-[10px] text-[var(--text-muted)] tabular-nums">
                  By {format_short_datetime(next_new_server_estimate.latest_guaranteed_ts)}
                </div>
              </div>

              <div className="vault-inset rounded-xl p-3">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-[var(--text-secondary)]">Typical pace (est.)</span>
                  <span className="font-mono-code text-[10px] text-[var(--text-muted)] tabular-nums">
                    {next_new_server_estimate.median_gap_ms !== null
                      ? `~${format_duration_compact(next_new_server_estimate.median_gap_ms)}`
                      : '—'}
                  </span>
                </div>
                <div className="mt-1 font-mono-code text-base font-semibold text-emerald-300 tabular-nums">
                  {next_new_server_estimate.typical_estimate_ts !== null
                    ? next_new_server_estimate.typical_estimate_ts <= now_ms + 60_000
                      ? 'Due soon'
                      : format_countdown_until_timestamp(
                          next_new_server_estimate.typical_estimate_ts,
                          now_ms
                        )
                    : '—'}
                </div>
                <div className="mt-0.5 font-mono-code text-[10px] text-[var(--text-muted)] tabular-nums">
                  {next_new_server_estimate.sample_gap_count > 0
                    ? `Median of last ${next_new_server_estimate.sample_gap_count} spawns`
                    : 'Waiting for spawn history'}
                </div>
              </div>

              <div className="vault-inset rounded-xl p-3">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-[var(--text-secondary)]">Daily scheduled drop</span>
                  <span className="font-mono-code text-[10px] text-[var(--text-muted)] uppercase">
                    {region}
                  </span>
                </div>
                <div className="mt-1 font-mono-code text-base font-semibold text-white tabular-nums">
                  {next_new_server_estimate.next_scheduled_ts !== null
                    ? format_countdown_until_timestamp(
                        next_new_server_estimate.next_scheduled_ts,
                        now_ms
                      )
                    : '—'}
                </div>
                <div className="mt-0.5 font-mono-code text-[10px] text-[var(--text-muted)] tabular-nums">
                  {next_new_server_estimate.next_scheduled_ts !== null
                    ? format_short_datetime(next_new_server_estimate.next_scheduled_ts)
                    : 'Schedule unavailable'}
                </div>
              </div>
            </div>
          )}

          {visible_upcoming_servers.length > 0 && (
            <>
              <div className="mt-3.5 mb-2 text-[11px] font-medium text-[var(--text-muted)]">
                Wiping soon (7-day cycle)
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {visible_upcoming_servers.map((server_entry) => {
                  const bookmark_key = `${region}:${pool_type}:${server_entry.id}`;
                  const is_tracked = tracked_key_set.has(bookmark_key);
                  const wipe_timestamp = calculate_server_wipe_timestamp(server_entry.startTs);
                  const remaining_ms = calculate_server_remaining_ms(server_entry.startTs, now_ms);
                  const lifespan_progress = calculate_server_lifespan_progress(
                    server_entry.startTs,
                    now_ms
                  );
                  const remaining_label = format_server_remaining_time(
                    server_entry.startTs,
                    now_ms
                  );
                  return (
                    <div
                      key={server_entry.id}
                      onClick={() => set_selected_server(server_entry)}
                      className="vault-inset emil-press flex cursor-pointer flex-col gap-2 rounded-xl p-3 text-xs hover:border-[var(--border-strong)]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono-code text-[11px] text-[var(--text-muted)] tabular-nums">
                              #{server_entry.id}
                            </span>
                            <span className="truncate font-semibold text-white">
                              {server_entry.name}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${get_occupancy_badge_style(server_entry.occupancy)}`}
                            >
                              {map_occupancy_code_to_label(server_entry.occupancy)}
                            </span>
                            <span
                              className={`rounded border px-1.5 py-0.5 font-mono-code text-[10px] font-medium tabular-nums ${get_remaining_badge_style(remaining_ms)}`}
                            >
                              {remaining_label === 'Wiping soon'
                                ? remaining_label
                                : `Wipes in ${remaining_label}`}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label={
                            is_tracked
                              ? `Untrack ${server_entry.name}`
                              : `Track ${server_entry.name}`
                          }
                          onClick={(click_event) => {
                            click_event.stopPropagation();
                            toggle_track_server(server_entry);
                          }}
                          className="emil-press flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[var(--border-subtle)] bg-white/[0.03] hover:bg-white/[0.08]"
                        >
                          <Star
                            className={`h-3.5 w-3.5 ${
                              is_tracked
                                ? 'fill-amber-300 text-amber-300'
                                : 'text-[var(--text-muted)]'
                            }`}
                          />
                        </button>
                      </div>

                      <div className="flex items-center justify-between font-mono-code text-[10px] text-[var(--text-muted)] tabular-nums">
                        <span>{format_short_datetime(wipe_timestamp)}</span>
                        <span>{lifespan_progress}% of 7d</span>
                      </div>

                      <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/[0.07]">
                        <div
                          className={`h-full rounded-full ${
                            remaining_ms <= 2 * 60 * 60 * 1000 ? 'bg-rose-400' : 'bg-amber-400'
                          }`}
                          style={{ width: `${lifespan_progress}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {upcoming_wipe_servers.length > 6 && (
                <div className="mt-2.5 flex justify-end">
                  <button
                    type="button"
                    onClick={() => set_show_more_upcoming((previous) => !previous)}
                    className="emil-press cursor-pointer rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-white"
                  >
                    {show_more_upcoming ? 'Show 6' : `Show ${upcoming_wipe_servers.length}`}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {watchlist.length > 0 && (
        <div className="vault-panel flex flex-wrap items-center gap-2 rounded-2xl px-4 py-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-amber-300">
            <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
            Watchlist
          </span>
          {watchlist.map((bookmark) => (
            <span
              key={bookmark.key}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-1 text-white"
            >
              <button
                type="button"
                onClick={() => jump_to_bookmark(bookmark)}
                className="cursor-pointer tabular-nums hover:text-amber-300"
              >
                #{bookmark.id} {bookmark.name}
                <span className="ml-1 font-mono-code text-[10px] uppercase text-[var(--text-muted)]">
                  {bookmark.region}/{bookmark.type === 'veterans' ? 'vet' : 'new'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => remove_bookmark(bookmark.key)}
                aria-label={`Remove ${bookmark.name} from watchlist`}
                className="cursor-pointer text-[var(--text-muted)] hover:text-rose-400"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {error_message && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/35 bg-rose-500/10 p-4 text-xs text-rose-200">
          <span>Unable to load servers: {error_message}.</span>
          <button
            type="button"
            onClick={() => set_refresh_nonce((prev) => prev + 1)}
            className="emil-press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-rose-400/40 bg-rose-500/15 px-3 py-1.5 font-medium text-white hover:bg-rose-500/25"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      )}

      {selected_server && (
        <div className="vault-panel rounded-2xl border-[var(--border-strong)] p-4 text-xs">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-sky-400" />
                <h3 className="text-sm font-semibold text-white tabular-nums">
                  #{selected_server.id} {selected_server.name}
                </h3>
                <span
                  className={`rounded border px-2 py-0.5 text-[10px] font-medium ${get_occupancy_badge_style(selected_server.occupancy)}`}
                >
                  {map_occupancy_code_to_label(selected_server.occupancy)}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap gap-3 font-mono-code text-[11px] text-[var(--text-muted)] tabular-nums">
                <span>Started: {format_short_datetime(selected_server.startTs)}</span>
                <span>Age: {format_elapsed_server_age(selected_server.startTs, now_ms)}</span>
                <span
                  className={get_remaining_time_color_class(
                    calculate_server_remaining_ms(selected_server.startTs, now_ms)
                  )}
                >
                  Ends:{' '}
                  {format_short_datetime(calculate_server_wipe_timestamp(selected_server.startTs))}{' '}
                  ({format_server_remaining_time(selected_server.startTs, now_ms)})
                </span>
                <span>Wipes: {selected_server.wipes}</span>
                <span>Peak: {selected_server.peak}</span>
                <span>Full at: {format_short_datetime(selected_server.fullAt)}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => set_selected_server(null)}
              aria-label="Close server history"
              className="emil-press cursor-pointer rounded border border-[var(--border-subtle)] p-1 text-[var(--text-secondary)] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3">
            {loading_history ? (
              <div className="text-[var(--text-muted)]">Loading history...</div>
            ) : history_data?.available && sparkline_points.length > 1 ? (
              <div className="space-y-3">
                <svg viewBox="0 0 280 64" className="h-20 w-full max-w-md">
                  <defs>
                    <linearGradient id="server-pop-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#34d399" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <polygon fill="url(#server-pop-fill)" points={sparkline_area} />
                  <polyline
                    fill="none"
                    stroke="#34d399"
                    strokeWidth={1.75}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={sparkline_polyline}
                  />
                </svg>
                {history_data.runs.length > 0 && (
                  <table className="w-full max-w-lg border-collapse text-left text-[11px]">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                        <th className="py-1 font-medium">Run start</th>
                        <th className="py-1 font-medium">Wiped at</th>
                        <th className="py-1 text-right font-medium">Peak</th>
                      </tr>
                    </thead>
                    <tbody>
                      {history_data.runs.map((run_entry, run_index) => (
                        <tr
                          key={run_index}
                          className="border-b border-white/[0.04] last:border-b-0"
                        >
                          <td className="py-1 font-mono-code text-[var(--text-secondary)] tabular-nums">
                            {format_short_datetime(run_entry.startTs)}
                          </td>
                          <td className="py-1 font-mono-code text-[var(--text-muted)] tabular-nums">
                            {format_short_datetime(run_entry.wipedAt)}
                          </td>
                          <td className="py-1 text-right font-mono-code text-emerald-400 tabular-nums">
                            {run_entry.peak}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            ) : (
              <div className="text-[var(--text-muted)]">
                No hourly population history recorded yet for #{selected_server.id}.
              </div>
            )}
          </div>
        </div>
      )}

      <div className="space-y-2.5 md:hidden">
        {visible_servers.map((server_entry) => {
          const bookmark_key = `${region}:${pool_type}:${server_entry.id}`;
          const is_tracked = tracked_key_set.has(bookmark_key);
          const is_selected = selected_server?.id === server_entry.id;
          return (
            <div
              key={server_entry.id}
              onClick={() => set_selected_server(server_entry)}
              className={`vault-card flex cursor-pointer items-center justify-between gap-3 rounded-2xl p-3.5 text-xs ${
                is_selected ? 'border-[var(--accent-vault)]/60' : ''
              }`}
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-code text-[11px] text-[var(--text-muted)] tabular-nums">
                    #{server_entry.id}
                  </span>
                  <span className="truncate font-semibold text-white">{server_entry.name}</span>
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${get_occupancy_badge_style(server_entry.occupancy)}`}
                  >
                    {map_occupancy_code_to_label(server_entry.occupancy)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-3 font-mono-code text-[11px] text-[var(--text-secondary)] tabular-nums">
                  <span>{format_elapsed_server_age(server_entry.startTs, now_ms)}</span>
                  <span
                    className={get_remaining_time_color_class(
                      calculate_server_remaining_ms(server_entry.startTs, now_ms)
                    )}
                  >
                    Ends {format_server_remaining_time(server_entry.startTs, now_ms)}
                  </span>
                  <span>Wipes {server_entry.wipes}</span>
                  <span className="text-emerald-400">Peak {server_entry.peak}</span>
                </div>
              </div>
              <button
                type="button"
                aria-label={is_tracked ? `Untrack ${server_entry.name}` : `Track ${server_entry.name}`}
                onClick={(click_event) => {
                  click_event.stopPropagation();
                  toggle_track_server(server_entry);
                }}
                className="emil-press flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)]"
              >
                <Star
                  className={`h-4 w-4 ${
                    is_tracked ? 'fill-amber-300 text-amber-300' : 'text-[var(--text-muted)]'
                  }`}
                />
              </button>
            </div>
          );
        })}
        {!loading_list && visible_servers.length === 0 && (
          <div className="vault-panel rounded-2xl p-6 text-center text-xs text-[var(--text-muted)]">
            {only_tracked
              ? 'None of your tracked servers match this filter.'
              : 'No servers matched your search.'}
          </div>
        )}
      </div>

      <div className="vault-panel hidden overflow-x-auto rounded-2xl md:block">
        <table className="w-full min-w-[740px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-inset)] font-medium text-[var(--text-muted)]">
              <th className="w-10 px-3 py-2.5 text-center">Track</th>
              <th className="px-3 py-2.5">ID</th>
              <th className="px-3 py-2.5">Server</th>
              <th className="px-3 py-2.5">Occupancy</th>
              <th className="px-3 py-2.5">Age</th>
              <th className="px-3 py-2.5">Ends in</th>
              <th className="px-3 py-2.5 text-right">Wipes</th>
              <th className="px-3 py-2.5 text-right">Peak</th>
              <th className="px-3 py-2.5 text-right">History</th>
            </tr>
          </thead>
          <tbody>
            {visible_servers.map((server_entry) => {
              const bookmark_key = `${region}:${pool_type}:${server_entry.id}`;
              const is_tracked = tracked_key_set.has(bookmark_key);
              const is_selected = selected_server?.id === server_entry.id;
              return (
                <tr
                  key={server_entry.id}
                  onClick={() => set_selected_server(server_entry)}
                  className={`cursor-pointer border-b border-[var(--border-subtle)] last:border-b-0 hover:bg-white/[0.03] ${
                    is_selected ? 'bg-white/[0.05]' : ''
                  }`}
                >
                  <td
                    className="px-3 py-2 text-center"
                    onClick={(event) => {
                      event.stopPropagation();
                      toggle_track_server(server_entry);
                    }}
                  >
                    <button
                      type="button"
                      aria-label={
                        is_tracked
                          ? `Untrack ${server_entry.name}`
                          : `Track ${server_entry.name}`
                      }
                      className="emil-press cursor-pointer rounded p-1 hover:bg-white/[0.08]"
                    >
                      <Star
                        className={`h-3.5 w-3.5 ${
                          is_tracked
                            ? 'fill-amber-300 text-amber-300'
                            : 'text-[var(--text-muted)] hover:text-amber-300'
                        }`}
                      />
                    </button>
                  </td>
                  <td className="px-3 py-2 font-mono-code text-[var(--text-secondary)] tabular-nums">
                    #{server_entry.id}
                  </td>
                  <td className="px-3 py-2 font-medium text-white">
                    <div className="flex items-center gap-2">
                      <span>{server_entry.name}</span>
                      {server_entry.scheduled && (
                        <span className="rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-medium text-amber-300">
                          Scheduled
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={`rounded border px-2 py-0.5 text-[10px] font-medium ${get_occupancy_badge_style(server_entry.occupancy)}`}
                    >
                      {map_occupancy_code_to_label(server_entry.occupancy)}
                    </span>
                  </td>
                  <td className="px-3 py-2 font-mono-code text-[var(--text-secondary)] tabular-nums">
                    {format_elapsed_server_age(server_entry.startTs, now_ms)}
                  </td>
                  <td
                    className={`px-3 py-2 font-mono-code tabular-nums ${get_remaining_time_color_class(
                      calculate_server_remaining_ms(server_entry.startTs, now_ms)
                    )}`}
                  >
                    {format_server_remaining_time(server_entry.startTs, now_ms)}
                  </td>
                  <td className="px-3 py-2 text-right font-mono-code text-[var(--text-secondary)] tabular-nums">
                    {server_entry.wipes}
                  </td>
                  <td className="px-3 py-2 text-right font-mono-code text-emerald-400 tabular-nums">
                    {server_entry.peak}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <span className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-0.5 text-[10px] text-[var(--text-secondary)]">
                      <Activity className="h-3 w-3" />
                      View
                    </span>
                  </td>
                </tr>
              );
            })}

            {!loading_list && visible_servers.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-[var(--text-muted)]">
                  {only_tracked
                    ? 'None of your tracked servers match this filter.'
                    : 'No servers matched your search.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {servers_data && servers_data.pages > 1 && (
        <div className="vault-panel flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-xs">
          <span className="text-[var(--text-muted)] tabular-nums">
            {servers_data.servers.length} of {servers_data.total} · page {servers_data.page}/
            {servers_data.pages}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => set_page((prev) => Math.max(1, prev - 1))}
              className="emil-press inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2.5 py-1 text-[var(--text-secondary)] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={page >= servers_data.pages}
              onClick={() => set_page((prev) => Math.min(servers_data.pages, prev + 1))}
              className="emil-press inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2.5 py-1 text-[var(--text-secondary)] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {servers_data && servers_data.region.closed.length > 0 && (
        <div className="vault-panel overflow-hidden rounded-2xl">
          <button
            type="button"
            onClick={() => set_show_closed_servers((prev) => !prev)}
            className="emil-press flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left text-xs font-medium text-white hover:bg-white/[0.02]"
          >
            <span className="tabular-nums">
              Closed servers ({servers_data.region.name} ·{' '}
              {servers_data.region.closed.length})
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[var(--text-muted)] ${
                show_closed_servers ? 'rotate-180' : ''
              }`}
              style={{ transition: 'transform 180ms var(--ease-out)' }}
            />
          </button>

          {show_closed_servers && (
            <div className="max-h-72 overflow-auto border-t border-[var(--border-subtle)]">
              <table className="w-full min-w-[540px] border-collapse text-left text-[11px]">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-muted)]">
                    <th className="px-3 py-2 font-medium">ID</th>
                    <th className="px-3 py-2 font-medium">Server</th>
                    <th className="px-3 py-2 font-medium">Started</th>
                    <th className="px-3 py-2 font-medium">Last seen</th>
                    <th className="px-3 py-2 text-right font-medium">Peak</th>
                  </tr>
                </thead>
                <tbody>
                  {servers_data.region.closed.map((closed_server) => (
                    <tr
                      key={`${closed_server.id}-${closed_server.lastSeen}`}
                      className="border-b border-white/[0.04] last:border-b-0"
                    >
                      <td className="px-3 py-1.5 font-mono-code text-[var(--text-muted)] tabular-nums">
                        #{closed_server.id}
                      </td>
                      <td className="px-3 py-1.5 text-zinc-200">{closed_server.name}</td>
                      <td className="px-3 py-1.5 font-mono-code text-[var(--text-muted)] tabular-nums">
                        {format_short_datetime(closed_server.startTs)}
                      </td>
                      <td className="px-3 py-1.5 font-mono-code text-[var(--text-muted)] tabular-nums">
                        {format_short_datetime(closed_server.lastSeen)}
                      </td>
                      <td className="px-3 py-1.5 text-right font-mono-code text-[var(--text-secondary)] tabular-nums">
                        {closed_server.peak}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
