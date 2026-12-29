import type { Plugin } from 'vite';
import health_handler from '../api/health.ts';
import entities_handler from '../api/entities.ts';
import entity_handler from '../api/entity.ts';
import maps_handler from '../api/maps.ts';
import locations_handler from '../api/locations.ts';
import tables_handler from '../api/tables.ts';
import versions_handler from '../api/versions.ts';
import validate_submission_handler from '../api/validate-submission.ts';
import keys_vault_handler from '../api/keys-vault.ts';
import catalog_handler from '../api/catalog.ts';
import reference_handler from '../api/reference.ts';

export function create_local_api_vite_plugin(): Plugin {
  return {
    name: 'rob-run-local-api-middleware',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const request_path = (req.url ?? '').split('?')[0];
        if (!request_path.startsWith('/api/')) {
          next();
          return;
        }
        try {
          if (request_path === '/api/health') {
            health_handler(req, res);
            return;
          }
          if (request_path === '/api/entities') {
            entities_handler(req, res);
            return;
          }
          if (request_path === '/api/entity') {
            entity_handler(req, res);
            return;
          }
          if (request_path === '/api/maps') {
            maps_handler(req, res);
            return;
          }
          if (request_path === '/api/locations') {
            locations_handler(req, res);
            return;
          }
          if (request_path === '/api/tables') {
            tables_handler(req, res);
            return;
          }
          if (request_path === '/api/versions') {
            versions_handler(req, res);
            return;
          }
          if (request_path === '/api/keys-vault') {
            keys_vault_handler(req, res);
            return;
          }
          if (request_path === '/api/catalog') {
            catalog_handler(req, res);
            return;
          }
          if (request_path === '/api/reference') {
            reference_handler(req, res);
            return;
          }
          if (request_path === '/api/validate-submission') {
            await validate_submission_handler(req, res);
            return;
          }
          res.statusCode = 404;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: `Unknown API route: ${request_path}` }));
        } catch (error) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: error instanceof Error ? error.message : 'Server error' }));
        }
      });
    },
  };
}
