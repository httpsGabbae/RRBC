# Deploying Looty Bay Dossier to Vercel

This project is pre-configured for **Vercel** using pure **TypeScript** (`frontend/` React + Vite SPA + `api/*.ts` Vercel Serverless Functions reading the bundled normalized JSON snapshot—zero native C++ SQLite crashes on Vercel's read-only filesystem).

## Option 1 — Deploy via Vercel CLI
```powershell
npm install -g vercel
vercel
# For production:
vercel --prod
```

## Option 2 — Deploy via GitHub Import
1. Push this repository to GitHub.
2. Import the repository at `https://vercel.com/new`.
3. Vercel automatically reads [vercel.json](file:///d:/RobRun_Companion/vercel.json):
   - **Build command:** `vite build --config frontend/vite.config.ts`
   - **Output directory:** `frontend/dist`
   - **Serverless API:** `api/*.ts` with `database/exports/normalized_knowledge_database.json` bundled via `includeFiles`.

## Updating Data Before Redeploy
```powershell
npm run build:db
npm run validate:db
npm test
npm run typecheck
```
This regenerates both `database/exports/rob_run_knowledge_prototype.sqlite` (for local SQL/FK validation) and `database/exports/normalized_knowledge_database.json` + `frontend/src/generated/normalized_knowledge_database.json` (for Vercel deployment).
