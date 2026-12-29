import type { IncomingMessage, ServerResponse } from 'node:http';
import { get_relational_table_rows } from '../backend/src/knowledge_database_service.ts';
import { load_normalized_database_snapshot } from '../backend/src/load_snapshot_for_serverless.ts';

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  const snapshot = load_normalized_database_snapshot();
  const request_url = new URL(req.url ?? '/api/tables', 'http://localhost');
  const table_name = (request_url.searchParams.get('name') ?? 'entities').trim();
  const table_payload = get_relational_table_rows(snapshot, table_name);
  if (!table_payload) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: `Unknown table: ${table_name}` }));
    return;
  }
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(table_payload));
}
