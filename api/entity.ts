import type { IncomingMessage, ServerResponse } from 'node:http';
import { get_entity_dossier_by_id } from '../backend/src/knowledge_database_service.ts';
import { load_normalized_database_snapshot } from '../backend/src/load_snapshot_for_serverless.ts';

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  const snapshot = load_normalized_database_snapshot();
  const request_url = new URL(req.url ?? '/api/entity', 'http://localhost');
  const entity_id = (request_url.searchParams.get('id') ?? '').trim();
  const dossier = get_entity_dossier_by_id(snapshot, entity_id);
  if (!dossier) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: `Entity not found: ${entity_id}` }));
    return;
  }
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(dossier));
}
