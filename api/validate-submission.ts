import type { IncomingMessage, ServerResponse } from 'node:http';
import { validate_community_submission_payload } from '../backend/src/community_submission_validator.ts';
import { load_normalized_database_snapshot } from '../backend/src/load_snapshot_for_serverless.ts';
import type { CommunitySubmissionInput } from '../backend/src/knowledge_database_types.ts';

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Use POST with a JSON submission payload.' }));
    return;
  }

  const body_chunks: Buffer[] = [];
  for await (const chunk of req) {
    body_chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  let parsed_body: Partial<CommunitySubmissionInput> = {};
  try {
    parsed_body = JSON.parse(Buffer.concat(body_chunks).toString('utf8')) as Partial<CommunitySubmissionInput>;
  } catch {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ is_valid: false, validation_errors: ['Invalid JSON request body.'] }));
    return;
  }

  const snapshot = load_normalized_database_snapshot();
  const known_categories = snapshot.tables.entity_categories.map((row) => row.category_code);
  const validation_result = validate_community_submission_payload(parsed_body, known_categories);

  res.statusCode = validation_result.is_valid ? 200 : 400;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(validation_result));
}
