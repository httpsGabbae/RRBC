import fs from 'node:fs';
import path from 'node:path';
import type { NormalizedDatabaseSnapshot } from '../../backend/src/knowledge_database_types.ts';

const WORKSPACE_ROOT = process.cwd();
const JSON_PATH = path.join(WORKSPACE_ROOT, 'database', 'exports', 'normalized_knowledge_database.json');
const REPORT_PATH = path.join(WORKSPACE_ROOT, 'documentation', 'knowledge_coverage_summary.md');

const snapshot = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8')) as NormalizedDatabaseSnapshot;

const table_rows = Object.entries(snapshot.tables)
  .map(([table_name, rows]) => `| \`${table_name}\` | ${rows.length} |`)
  .join('\n');

const confidence_map = new Map<string, number>();
for (const entity_record of snapshot.tables.entities) {
  confidence_map.set(entity_record.confidence_tier, (confidence_map.get(entity_record.confidence_tier) ?? 0) + 1);
}
const confidence_rows = Array.from(confidence_map.entries())
  .map(([tier, count]) => `| \`${tier}\` | ${count} |`)
  .join('\n');

const conflict_entities = snapshot.tables.entities.filter((entity_record) => entity_record.has_conflict === 1);
const conflict_list = conflict_entities
  .map((entity_record) => `- \`${entity_record.entity_id}\` — ${entity_record.canonical_name}`)
  .join('\n');

const report_markdown = `# Normalized Knowledge Database Coverage Summary

- **Active Build ID:** \`${snapshot.metadata.active_build_id}\`
- **Verification Date:** \`${snapshot.metadata.verification_date}\`
- **Generated At:** \`${snapshot.metadata.generated_at}\`
- **Coordinate Policy:** ${snapshot.metadata.coordinate_disclaimer}

## Table Row Counts (${Object.keys(snapshot.tables).length} Tables)
| Table | Rows |
| --- | ---: |
${table_rows}

## Entity Confidence Distribution
| Confidence Tier | Entities |
| --- | ---: |
${confidence_rows}

## Preserved Conflicts (${conflict_entities.length})
${conflict_list}
`;

fs.writeFileSync(REPORT_PATH, report_markdown, 'utf8');
console.log(`WROTE ${REPORT_PATH}`);
