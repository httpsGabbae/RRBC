import type { IncomingMessage, ServerResponse } from 'node:http';
import { search_all_entities } from '../backend/src/knowledge_database_service.ts';
import { load_normalized_database_snapshot } from '../backend/src/load_snapshot_for_serverless.ts';

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  const snapshot = load_normalized_database_snapshot();
  const request_url = new URL(req.url ?? '/api/entities', 'http://localhost');
  const entities = search_all_entities(snapshot, {
    query_text: request_url.searchParams.get('q') ?? undefined,
    category_code: request_url.searchParams.get('category') ?? undefined,
    confidence_tier: request_url.searchParams.get('confidence') ?? undefined,
    only_conflicts: request_url.searchParams.get('conflicts') === 'true',
  });
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify({ count: entities.length, entities }));
}
