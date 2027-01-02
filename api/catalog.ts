import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  get_metaforge_item_detail,
  search_metaforge_item_catalog,
} from '../backend/src/knowledge_database_service.js';
import type { MetaforgeCatalogSortOption } from '../backend/src/knowledge_database_service.js';
import { load_normalized_database_snapshot } from '../backend/src/load_snapshot_for_serverless.js';

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    const snapshot = load_normalized_database_snapshot();
    const request_url = new URL(req.url ?? '/api/catalog', 'http://localhost');
    const slug_param = request_url.searchParams.get('slug');

    if (slug_param) {
      const detail_payload = get_metaforge_item_detail(snapshot, slug_param);
      if (!detail_payload) {
        res.statusCode = 404;
        res.setHeader('Cache-Control', 'no-store');
        res.end(JSON.stringify({ error: `Item slug not found: ${slug_param}` }));
        return;
      }
      res.statusCode = 200;
      res.setHeader(
        'Cache-Control',
        'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400'
      );
      res.end(JSON.stringify(detail_payload));
      return;
    }

    const raw_rarity = request_url.searchParams.get('rarity');
    const parsed_rarity: number | 'unrated' | null =
      raw_rarity === 'unrated'
        ? 'unrated'
        : raw_rarity && /^\d+$/.test(raw_rarity)
          ? Number(raw_rarity)
          : null;

    const raw_tier = request_url.searchParams.get('tier');
    const parsed_tier = raw_tier && /^\d+$/.test(raw_tier) ? Number(raw_tier) : null;

    const raw_sort = request_url.searchParams.get('sort') ?? 'rarity';
    const valid_sorts: MetaforgeCatalogSortOption[] = [
      'name',
      'rarity',
      'sell_desc',
      'buy_desc',
      'per_slot_desc',
    ];
    const sort_by: MetaforgeCatalogSortOption = valid_sorts.includes(
      raw_sort as MetaforgeCatalogSortOption
    )
      ? (raw_sort as MetaforgeCatalogSortOption)
      : 'rarity';

    const raw_page = request_url.searchParams.get('page');
    const parsed_page = raw_page && /^\d+$/.test(raw_page) ? Number(raw_page) : 1;
    const raw_page_size = request_url.searchParams.get('page_size');
    const parsed_page_size = raw_page_size && /^\d+$/.test(raw_page_size) ? Number(raw_page_size) : 40;

    const payload = search_metaforge_item_catalog(snapshot, {
      query_text: request_url.searchParams.get('q') ?? undefined,
      category: request_url.searchParams.get('category') ?? undefined,
      sub_type: request_url.searchParams.get('sub_type') ?? undefined,
      rarity: parsed_rarity,
      tier: parsed_tier,
      only_shipments: request_url.searchParams.get('only_shipments') === 'true',
      sort_by,
      page: parsed_page,
      page_size: parsed_page_size,
    });

    res.statusCode = 200;
    res.setHeader(
      'Cache-Control',
      'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400'
    );
    res.end(JSON.stringify(payload));
  } catch (error) {
    res.statusCode = 500;
    res.setHeader('Cache-Control', 'no-store');
    res.end(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Unable to load catalog snapshot.',
      })
    );
  }
}
