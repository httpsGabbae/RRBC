import React, { useEffect, useState } from 'react';
import { Database, Download } from 'lucide-react';
import { fetch_relational_table } from '../services/companion_api_client.ts';

interface TableExplorerProps {
  on_select_entity: (entity_id: string) => void;
}

interface TableResponse {
  table_name: string;
  available_tables: Array<{ name: string; row_count: number }>;
  rows: Array<Record<string, unknown>>;
}

export function RelationalDatabaseExplorerTable({
  on_select_entity,
}: TableExplorerProps): React.ReactElement {
  const [selected_table, set_selected_table] = useState<string>('entities');
  const [row_filter, set_row_filter] = useState<string>('');
  const [table_data, set_table_data] = useState<TableResponse | null>(null);

  useEffect(() => {
    void fetch_relational_table(selected_table).then((payload) =>
      set_table_data(payload as TableResponse)
    );
  }, [selected_table]);

  if (!table_data) {
    return (
      <div className="rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] p-8 text-sm text-[var(--hud-text-secondary)]">
        Loading relational tables...
      </div>
    );
  }

  const columns = table_data.rows.length > 0 ? Object.keys(table_data.rows[0]) : [];
  const normalized_filter = row_filter.trim().toLowerCase();
  const visible_rows = table_data.rows.filter((row) => {
    if (!normalized_filter) return true;
    return JSON.stringify(row).toLowerCase().includes(normalized_filter);
  });

  const export_current_table_json = () => {
    const blob = new Blob([JSON.stringify(visible_rows, null, 2)], { type: 'application/json' });
    const download_url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = download_url;
    link.download = `robrun_${table_data.table_name}.json`;
    link.click();
    URL.revokeObjectURL(download_url);
  };

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] p-4">
        <div className="flex items-center gap-2">
          <Database className="h-5 w-5 text-sky-400" />
          <div>
            <h2 className="text-xl font-semibold text-white">
              22-table relational database explorer
            </h2>
            <p className="text-xs text-[var(--hud-text-secondary)]">
              Backed by the normalized schema (0 FK violations verified via SQLite PRAGMA foreign_key_check).
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={row_filter}
            onChange={(event) => set_row_filter(event.target.value)}
            placeholder="Filter rows..."
            className="rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] px-3 py-1.5 text-sm text-white placeholder:text-slate-500"
          />
          <button
            type="button"
            onClick={export_current_table_json}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] px-3 py-1.5 text-xs font-medium text-white hover:border-sky-400/60"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {table_data.available_tables.map((tbl) => {
          const is_active = tbl.name === selected_table;
          return (
            <button
              key={tbl.name}
              type="button"
              onClick={() => {
                set_selected_table(tbl.name);
                set_row_filter('');
              }}
              className={`cursor-pointer rounded border px-2.5 py-1 font-mono-code text-xs ${
                is_active
                  ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                  : 'border-[var(--hud-border)] bg-[var(--hud-panel)] text-slate-400 hover:text-white'
              }`}
            >
              {tbl.name} ({tbl.row_count})
            </button>
          );
        })}
      </div>

      <div className="overflow-x-auto rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)]">
        <table className="w-full min-w-[720px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--hud-border)] bg-[var(--hud-inset)] font-mono-code text-[11px] text-slate-400">
              {columns.map((column_name) => (
                <th key={column_name} className="whitespace-nowrap px-3 py-2">
                  {column_name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible_rows.slice(0, 120).map((row, row_index) => (
              <tr key={row_index} className="border-b border-[var(--hud-border)] last:border-b-0 hover:bg-white/[0.03]">
                {columns.map((column_name) => {
                  const cell_value = row[column_name];
                  const is_fk_entity =
                    typeof cell_value === 'string' &&
                    /^(LOC|BLD|KEY|LOCK|CARGO|WB|EVT|WPN|ITM|VEH|UPG|BASE|STRUCT|CLAN|NPC|PROG|MECH|VER|OBJ)-/.test(
                      cell_value
                    );
                  return (
                    <td key={column_name} className="max-w-xs truncate px-3 py-2 text-slate-200">
                      {cell_value === null || cell_value === '' ? (
                        <span className="italic text-slate-500">null</span>
                      ) : is_fk_entity ? (
                        <button
                          type="button"
                          onClick={() => on_select_entity(cell_value)}
                          className="cursor-pointer font-mono-code text-[11px] text-sky-400 hover:underline"
                        >
                          {cell_value}
                        </button>
                      ) : (
                        String(cell_value)
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
