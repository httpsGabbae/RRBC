import type { IncomingMessage, ServerResponse } from 'node:http';
import { get_location_and_spawn_intelligence } from '../backend/src/knowledge_database_service.ts';
import { load_normalized_database_snapshot } from '../backend/src/load_snapshot_for_serverless.ts';

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  const snapshot = load_normalized_database_snapshot();
  const request_url = new URL(req.url ?? '/api/locations', 'http://localhost');
  const intelligence = get_location_and_spawn_intelligence(
    snapshot,
    request_url.searchParams.get('district') ?? undefined,
    request_url.searchParams.get('spawn_classification') ?? undefined
  );
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(intelligence));
}
