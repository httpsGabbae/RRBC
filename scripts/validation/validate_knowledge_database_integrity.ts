import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const WORKSPACE_ROOT = process.cwd();
const SQLITE_PATH = path.join(WORKSPACE_ROOT, 'database', 'exports', 'rob_run_knowledge_prototype.sqlite');
const JSON_PATH = path.join(WORKSPACE_ROOT, 'database', 'exports', 'normalized_knowledge_database.json');

const REQUIRED_TABLES = [
  'entity_categories',
  'entity_types',
  'game_versions',
  'sources',
  'entities',
  'maps',
  'locations',
  'buildings',
  'interiors',
  'containers',
  'locks',
  'keys',
  'spawn_points',
  'items',
  'cargo',
  'vehicles',
  'npcs',
  'missions',
  'mechanics',
  'relationships',
  'observations',
  'entity_versions',
];

const database = new DatabaseSync(SQLITE_PATH, { open: true, readOnly: true });
database.exec('PRAGMA foreign_keys = ON;');

const fk_violations = database.prepare('PRAGMA foreign_key_check;').all();
if (fk_violations.length > 0) {
  console.error('FOREIGN KEY VIOLATIONS:', fk_violations);
  process.exit(1);
}

const existing_tables = (
  database.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as Array<{ name: string }>
).map((row) => row.name);

for (const table_name of REQUIRED_TABLES) {
  if (!existing_tables.includes(table_name)) {
    console.error(`MISSING TABLE: ${table_name}`);
    process.exit(1);
  }
  const count_row = database.prepare(`SELECT COUNT(*) AS row_count FROM ${table_name}`).get() as { row_count: number };
  if (count_row.row_count <= 0) {
    console.error(`EMPTY TABLE: ${table_name}`);
    process.exit(1);
  }
}

const extracted_coord_rows = database
  .prepare('SELECT COUNT(*) AS bad_count FROM maps WHERE is_extracted_game_coordinate != 0')
  .get() as { bad_count: number };
if (extracted_coord_rows.bad_count !== 0) {
  console.error('ERROR: Map falsely marked as extracted game coordinates.');
  process.exit(1);
}

const non_null_world_coords = database
  .prepare('SELECT COUNT(*) AS bad_count FROM locations WHERE verified_world_x IS NOT NULL OR verified_world_y IS NOT NULL')
  .get() as { bad_count: number };
if (non_null_world_coords.bad_count !== 0) {
  console.error('ERROR: Unverified world coordinates must remain NULL.');
  process.exit(1);
}

const json_text = fs.readFileSync(JSON_PATH, 'utf8');
if (/vertexaisearch\.cloud\.google\.com/i.test(json_text)) {
  console.error('ERROR: Redirect URL detected in JSON snapshot.');
  process.exit(1);
}
if (/76561198987624749|doruc|RTX 4050/i.test(json_text)) {
  console.error('ERROR: Potential PII detected in JSON snapshot.');
  process.exit(1);
}

database.close();
console.log(`VALIDATION PASSED: ${REQUIRED_TABLES.length} tables populated, 0 FK violations, 0 fabricated coords, 0 PII/redirect leaks.`);
