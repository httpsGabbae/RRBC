import type { IncomingMessage, ServerResponse } from 'node:http';
import { get_game_version_timeline } from '../backend/src/knowledge_database_service.ts';
import { load_normalized_database_snapshot } from '../backend/src/load_snapshot_for_serverless.ts';

export default function handler(_req: IncomingMessage, res: ServerResponse): void {
  const snapshot = load_normalized_database_snapshot();
  const versions = get_game_version_timeline(snapshot);
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify({ active_build_id: snapshot.metadata.active_build_id, versions }));
}
