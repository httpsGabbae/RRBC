import type { IncomingMessage, ServerResponse } from 'node:http';
import { get_database_overview_metrics } from '../backend/src/knowledge_database_service';
import { load_normalized_database_snapshot } from '../backend/src/load_snapshot_for_serverless';

export default function handler(_req: IncomingMessage, res: ServerResponse): void {
  const snapshot = load_normalized_database_snapshot();
  const overview = get_database_overview_metrics(snapshot);
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400');
  res.end(JSON.stringify({ status: 'ok', runtime: 'typescript-json-snapshot', ...overview }));
}
