import type { IncomingMessage, ServerResponse } from 'node:http';
import { get_keys_vault_catalog } from '../backend/src/knowledge_database_service';
import { load_normalized_database_snapshot } from '../backend/src/load_snapshot_for_serverless';

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  const snapshot = load_normalized_database_snapshot();
  const request_url = new URL(req.url ?? '/api/keys-vault', 'http://localhost');
  const sort_param = request_url.searchParams.get('sort') === 'net_haul' ? 'net_haul' : 'rarity';
  const payload = get_keys_vault_catalog(snapshot, {
    query_text: request_url.searchParams.get('q') ?? undefined,
    filter_category: request_url.searchParams.get('category') ?? undefined,
    area_name: request_url.searchParams.get('area') ?? undefined,
    sort_by: sort_param,
  });
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400');
  res.end(JSON.stringify(payload));
}
