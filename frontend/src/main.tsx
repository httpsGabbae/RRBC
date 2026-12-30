import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles/dossier_theme.css';
import { AppShell } from './app_shell.tsx';

let has_logged_metaforge_console_notice = false;

function log_metaforge_reference_attribution_to_console(): void {
  if (has_logged_metaforge_console_notice) {
    return;
  }
  has_logged_metaforge_console_notice = true;
  console.info(
    'Looty Bay Dossier — Reference Data Notice: ROB RUN item database (495 items), weapon & armor ballistics (46 weapons, 5 armors), heists (28), shipments unlock tree (173 nodes), Desert State realm data, and live server/player tracking are copied/referenced from MetaForge (https://metaforge.app/rob-run/database/all/page/1 and https://metaforge.app/rob-run/servers) via MetaForge\'s official public API (https://metaforge.app/api-access/rob-run). Unofficial non-commercial tool; not affiliated with Kefir or MetaForge.'
  );
}

log_metaforge_reference_attribution_to_console();

const root_element = document.getElementById('root');
if (!root_element) {
  throw new Error('Root mount element not found in frontend/index.html.');
}

ReactDOM.createRoot(root_element).render(
  <React.StrictMode>
    <AppShell />
  </React.StrictMode>
);
