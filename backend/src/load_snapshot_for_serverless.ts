import fs from 'node:fs';
import path from 'node:path';
import type { NormalizedDatabaseSnapshot } from './knowledge_database_types.ts';

let cached_snapshot: NormalizedDatabaseSnapshot | null = null;

export function load_normalized_database_snapshot(): NormalizedDatabaseSnapshot {
  if (cached_snapshot) {
    return cached_snapshot;
  }
  const snapshot_path = path.join(
    process.cwd(),
    'database',
    'exports',
    'normalized_knowledge_database.json'
  );
  const raw_json_text = fs.readFileSync(snapshot_path, 'utf8');
  cached_snapshot = JSON.parse(raw_json_text) as NormalizedDatabaseSnapshot;
  return cached_snapshot;
}
