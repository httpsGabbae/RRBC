import type { IncomingMessage, ServerResponse } from 'node:http';
import { sanitize_server_tracker_query_params } from '../backend/src/server_tracker_query_utils.js';

interface CachedApiEntry {
  expires_at_ms: number;
  payload: unknown;
}

const MAX_CACHE_ENTRIES = 200;
const PLAYERS_TTL_MS = 60_000;
const SERVERS_LIST_TTL_MS = 45_000;
const SERVER_HISTORY_TTL_MS = 120_000;
const UPSTREAM_USER_AGENT = 'LootyBayDossier/1.0 (unofficial-noncommercial-preview)';
const UPSTREAM_TIMEOUT_MS = 12_000;

async function parse_upstream_json(
  upstream_response: Response,
  endpoint_label: string
): Promise<unknown> {
  const response_text = await upstream_response.text();
  try {
    return JSON.parse(response_text) as unknown;
  } catch {
    throw new Error(`${endpoint_label} returned non-JSON response.`);
  }
}

const response_cache = new Map<string, CachedApiEntry>();

function read_cached_payload(cache_key: string, now_ms: number): unknown | null {
  const cached = response_cache.get(cache_key);
  if (!cached) return null;
  if (cached.expires_at_ms <= now_ms) {
    response_cache.delete(cache_key);
    return null;
  }
  return cached.payload;
}

function store_cached_payload(
  cache_key: string,
  payload: unknown,
  ttl_ms: number,
  now_ms: number
): void {
  if (response_cache.size >= MAX_CACHE_ENTRIES) {
    const oldest_key = response_cache.keys().next().value;
    if (oldest_key) {
      response_cache.delete(oldest_key);
    }
  }
  response_cache.set(cache_key, {
    expires_at_ms: now_ms + ttl_ms,
    payload,
  });
}

function build_upstream_headers(): Record<string, string> {
  const custom_user_agent = process.env.METAFORGE_USER_AGENT?.trim();
  const headers: Record<string, string> = {
    'User-Agent': custom_user_agent && custom_user_agent.length > 0 ? custom_user_agent : UPSTREAM_USER_AGENT,
    Accept: 'application/json',
  };
  const optional_api_key = process.env.METAFORGE_API_KEY;
  if (optional_api_key && optional_api_key.trim().length > 0) {
    headers['X-API-Key'] = optional_api_key.trim();
  }
  return headers;
}

function send_json(
  res: ServerResponse,
  status_code: number,
  payload: unknown,
  cache_control_header?: string
): void {
  res.statusCode = status_code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (status_code !== 200) {
    res.setHeader('Cache-Control', 'no-store');
  } else {
    res.setHeader(
      'Cache-Control',
      cache_control_header ?? 'public, max-age=0, s-maxage=45, stale-while-revalidate=60'
    );
  }
  res.end(JSON.stringify(payload));
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const request_url = new URL(req.url ?? '/api/servers', 'http://localhost');
  const mode = request_url.searchParams.get('mode') ?? 'list';
  const now_ms = Date.now();

  try {
    if (mode === 'players') {
      const cache_key = 'players';
      const cached = read_cached_payload(cache_key, now_ms);
      if (cached) {
        send_json(res, 200, cached);
        return;
      }
      const upstream_response = await fetch('https://metaforge.app/api/rob-run/players', {
        headers: build_upstream_headers(),
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      });
      if (upstream_response.status === 429) {
        const retry_after = Number(upstream_response.headers.get('retry-after') ?? 60);
        send_json(res, 429, {
          error: 'Upstream rate limit reached for player count.',
          retry_after_seconds: Number.isFinite(retry_after) ? retry_after : 60,
        });
        return;
      }
      if (!upstream_response.ok) {
        send_json(res, 503, { error: `Players endpoint returned HTTP ${upstream_response.status}` });
        return;
      }
      const data = await parse_upstream_json(upstream_response, 'Players endpoint');
      store_cached_payload(cache_key, data, PLAYERS_TTL_MS, now_ms);
      send_json(res, 200, data);
      return;
    }

    if (mode === 'history') {
      const sanitized = sanitize_server_tracker_query_params({
        region: request_url.searchParams.get('region'),
        type: request_url.searchParams.get('type'),
      });
      const raw_id = request_url.searchParams.get('id') ?? '';
      if (!/^\d+$/.test(raw_id)) {
        send_json(res, 400, { error: 'Valid numeric server id is required.' });
        return;
      }
      const server_id = Number(raw_id);
      const cache_key = `history:${sanitized.region}:${sanitized.type}:${server_id}`;
      const history_cache_header = 'public, max-age=0, s-maxage=90, stale-while-revalidate=60';
      const cached = read_cached_payload(cache_key, now_ms);
      if (cached) {
        send_json(res, 200, cached, history_cache_header);
        return;
      }
      const upstream_url = `https://metaforge.app/api/rob-run/servers/${sanitized.region}/${server_id}/history?type=${encodeURIComponent(sanitized.type)}`;
      const upstream_response = await fetch(upstream_url, {
        headers: build_upstream_headers(),
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      });
      if (upstream_response.status === 404) {
        const empty_history = {
          available: false,
          id: server_id,
          points: [],
          runs: [],
        };
        store_cached_payload(cache_key, empty_history, SERVER_HISTORY_TTL_MS, now_ms);
        send_json(res, 200, empty_history, history_cache_header);
        return;
      }
      if (upstream_response.status === 429) {
        const retry_after = Number(upstream_response.headers.get('retry-after') ?? 60);
        send_json(res, 429, {
          error: 'Upstream rate limit reached for server history.',
          retry_after_seconds: Number.isFinite(retry_after) ? retry_after : 60,
        });
        return;
      }
      if (!upstream_response.ok) {
        send_json(res, 503, { error: `History endpoint returned HTTP ${upstream_response.status}` });
        return;
      }
      const raw_history = (await parse_upstream_json(
        upstream_response,
        'History endpoint'
      )) as {
        id: number;
        points?: Array<{ ts: number; population: number }>;
        runs?: Array<{ startTs: number; wipedAt: number; peak: number; fullAt: number | null }>;
      };
      const normalized_history = {
        available: true,
        id: raw_history.id ?? server_id,
        points: Array.isArray(raw_history.points) ? raw_history.points : [],
        runs: Array.isArray(raw_history.runs) ? raw_history.runs : [],
      };
      store_cached_payload(cache_key, normalized_history, SERVER_HISTORY_TTL_MS, now_ms);
      send_json(res, 200, normalized_history, history_cache_header);
      return;
    }

    const params = sanitize_server_tracker_query_params({
      region: request_url.searchParams.get('region'),
      type: request_url.searchParams.get('type'),
      sort: request_url.searchParams.get('sort'),
      desc: request_url.searchParams.get('desc'),
      page: request_url.searchParams.get('page'),
      q: request_url.searchParams.get('q'),
    });

    const query_string = new URLSearchParams({
      region: params.region,
      type: params.type,
      sort: params.sort,
      desc: params.desc,
      page: String(params.page),
    });
    if (params.q) {
      query_string.set('q', params.q);
    }

    const cache_key = `list:${query_string.toString()}`;
    const cached = read_cached_payload(cache_key, now_ms);
    if (cached) {
      send_json(res, 200, cached);
      return;
    }

    const upstream_response = await fetch(
      `https://metaforge.app/api/rob-run/servers?${query_string.toString()}`,
      {
        headers: build_upstream_headers(),
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      }
    );
    if (upstream_response.status === 429) {
      const retry_after = Number(upstream_response.headers.get('retry-after') ?? 60);
      send_json(res, 429, {
        error: 'Upstream rate limit reached for servers list.',
        retry_after_seconds: Number.isFinite(retry_after) ? retry_after : 60,
      });
      return;
    }
    if (!upstream_response.ok) {
      send_json(res, 503, { error: `Servers endpoint returned HTTP ${upstream_response.status}` });
      return;
    }
    const data = await parse_upstream_json(upstream_response, 'Servers endpoint');
    store_cached_payload(cache_key, data, SERVERS_LIST_TTL_MS, now_ms);
    send_json(res, 200, data);
  } catch (error) {
    send_json(res, 503, {
      error: error instanceof Error ? error.message : 'Unable to reach live tracking API.',
    });
  }
}
