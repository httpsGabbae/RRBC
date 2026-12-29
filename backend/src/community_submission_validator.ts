import type {
  CommunitySubmissionInput,
  CommunitySubmissionValidationResult,
  ConfidenceTier,
  SpawnClassification,
} from './knowledge_database_types.ts';

const ALLOWED_CONFIDENCE_TIERS: readonly ConfidenceTier[] = [
  'OFFICIAL',
  'GAME-DERIVED',
  'COMMUNITY-VERIFIED',
  'COMMUNITY-REPORTED',
  'UNVERIFIED',
];

const ALLOWED_SPAWN_CLASSIFICATIONS: readonly SpawnClassification[] = [
  'NOT_APPLICABLE',
  'FIXED_SPAWN',
  'RANDOM_SPAWN',
  'BARTER_ACQUISITION',
  'CONFIRMED_OCCUPIED',
  'EMPTY_OBSERVED',
  'UNVERIFIED_COMMUNITY_REPORT',
  'FIXED_SCHEDULE',
];

const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const STEAM_ID64_PATTERN = /\b7656119\d{10}\b/;
const IPV4_PATTERN = /\b(?:\d{1,3}\.){3}\d{1,3}\b/;
const REDIRECT_URL_PATTERN = /vertexaisearch\.cloud\.google\.com/i;

export function validate_community_submission_payload(
  raw_submission: Partial<CommunitySubmissionInput>,
  known_category_codes: string[]
): CommunitySubmissionValidationResult {
  const validation_errors: string[] = [];

  const entity_id = String(raw_submission.entity_id ?? '').trim();
  const category_code = String(raw_submission.category_code ?? '').trim();
  const game_build_id = String(raw_submission.game_build_id ?? '').trim();
  const observation_text = String(raw_submission.observation_text ?? '').trim();
  const source_reference_url = String(raw_submission.source_reference_url ?? '').trim();
  const canonical_name_if_new = String(raw_submission.canonical_name_if_new ?? '').trim();
  const confidence_tier = raw_submission.confidence_tier;
  const spawn_classification = raw_submission.spawn_classification;

  if (!entity_id || !/^[A-Z0-9-]+$/.test(entity_id)) {
    validation_errors.push('Entity ID must use uppercase letters, numbers, and hyphens (e.g., BLD-LB-BANK or NEW-ITEM-01).');
  }

  if (!known_category_codes.includes(category_code)) {
    validation_errors.push(`Category code must be one of: ${known_category_codes.join(', ')}.`);
  }

  if (!game_build_id || !/^[A-Za-z0-9._-]+$/.test(game_build_id)) {
    validation_errors.push('Game build ID is required (for example: 27754565).');
  }

  if (!confidence_tier || !ALLOWED_CONFIDENCE_TIERS.includes(confidence_tier)) {
    validation_errors.push('Confidence tier must be one of the 5 standard tiers.');
  }

  if (!spawn_classification || !ALLOWED_SPAWN_CLASSIFICATIONS.includes(spawn_classification)) {
    validation_errors.push('Spawn classification must match an approved taxonomy label.');
  }

  if (observation_text.length < 15) {
    validation_errors.push('Observation text must be at least 15 characters with verifiable details.');
  }

  const combined_text = `${entity_id} ${canonical_name_if_new} ${observation_text} ${source_reference_url}`;
  if (EMAIL_PATTERN.test(combined_text)) {
    validation_errors.push('Privacy rule (RA 10173 / GDPR): do not include email addresses in submissions.');
  }
  if (STEAM_ID64_PATTERN.test(combined_text)) {
    validation_errors.push('Privacy rule (RA 10173 / GDPR): do not include SteamID64 identifiers.');
  }
  if (IPV4_PATTERN.test(combined_text)) {
    validation_errors.push('Privacy rule: remove IP addresses before submitting.');
  }
  if (REDIRECT_URL_PATTERN.test(combined_text)) {
    validation_errors.push('Use a direct canonical URL rather than a search redirect link.');
  }

  if (source_reference_url.length > 0 && !source_reference_url.startsWith('https://')) {
    validation_errors.push('Source reference URL must start with https:// when provided.');
  }

  if (validation_errors.length > 0) {
    return {
      is_valid: false,
      validation_errors,
      sanitized_record: null,
      github_pr_markdown: null,
    };
  }

  const verification_date = new Date().toISOString().slice(0, 10);
  const sanitized_record = {
    entity_id,
    canonical_name_if_new: canonical_name_if_new || null,
    category_code,
    game_build_id,
    confidence_tier: confidence_tier as ConfidenceTier,
    spawn_classification: spawn_classification as SpawnClassification,
    observation_text,
    source_reference_url: source_reference_url || null,
    submitted_anonymously: true,
    verification_date,
  };

  const github_pr_markdown = [
    `### Anonymous Observation Proposal: \`${entity_id}\``,
    '',
    `- **Category:** \`${category_code}\``,
    `- **Game Build ID:** \`${game_build_id}\``,
    `- **Confidence Tier:** \`${confidence_tier}\``,
    `- **Spawn Classification:** \`${spawn_classification}\``,
    `- **Source URL:** ${source_reference_url || '`unknown`'}`,
    `- **Date:** \`${verification_date}\``,
    '',
    '#### Observation',
    observation_text,
    '',
    '#### Normalized JSON Payload',
    '```json',
    JSON.stringify(sanitized_record, null, 2),
    '```',
  ].join('\n');

  return {
    is_valid: true,
    validation_errors: [],
    sanitized_record,
    github_pr_markdown,
  };
}
