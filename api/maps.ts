import type { IncomingMessage, ServerResponse } from 'node:http';
import { get_map_layer_bundle } from '../backend/src/knowledge_database_service.ts';
import { load_normalized_database_snapshot } from '../backend/src/load_snapshot_for_serverless.ts';

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  const snapshot = load_normalized_database_snapshot();
  const request_url = new URL(req.url ?? '/api/maps', 'http://localhost');
  const map_id = request_url.searchParams.get('map_id') ?? undefined;
  const maps = get_map_layer_bundle(snapshot, map_id);
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(
    JSON.stringify({
      coordinate_disclaimer: snapshot.metadata.coordinate_disclaimer,
      is_extracted_game_coordinate: false,
      maps,
    })
  );
}
