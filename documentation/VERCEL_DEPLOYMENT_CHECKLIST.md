# Vercel Deployment Checklist (Private Friends-Only Preview)

This repository is prepared for a **private GitHub → Vercel** deployment using **Vercel Deployment Protection**.

## 1. Push Cleaned Code to a Private GitHub Repository

`node_modules/`, `frontend/dist/`, and `database/exports/*.sqlite` have been untracked from Git (all local files stay on disk).

```powershell
git status
git commit -m "Prepare private Vercel deployment"
git push -u origin main
```

Keep the GitHub repository **Private** while the app uses hotlinked third-party icons and map tiles.

## 2. Import Into Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and import your private GitHub repository.
2. Confirm Vercel picks up these settings automatically from `vercel.json`:
   - **Framework Preset:** Vite
   - **Install Command:** `npm install`
   - **Build Command:** `vite build --config frontend/vite.config.ts`
   - **Output Directory:** `frontend/dist`
   - **Node.js Version:** `24.x` (pinned in `package.json`)
3. *(Optional)* Add Environment Variables in **Project Settings → Environment Variables** (see `.env.example`):
   - `METAFORGE_API_KEY`: optional key for a dedicated rate limit above `20 req/min/IP` on `/api/servers`.
   - `METAFORGE_USER_AGENT`: optional contactable project header (e.g. `RobRunCompanionPreview/1.0`).
4. Click **Deploy**.

## 3. Enable Private Preview Protection

Immediately after import, open **Project Settings → Deployment Protection**:

- Enable **Vercel Authentication** (or **Password Protection** if sharing with friends who do not have Vercel accounts).
- Note that search-engine indexing is already blocked via:
  - `frontend/public/robots.txt` (`Disallow: /`)
  - `<meta name="robots" content="noindex, nofollow" />` in `frontend/index.html`
  - `X-Robots-Tag: noindex, nofollow` response header in `vercel.json`

## 4. Post-Deploy Smoke Check

Once deployed, open each endpoint on your preview URL:

- `/robots.txt` → `User-agent: *` / `Disallow: /`
- `/api/health` → HTTP `200`, `"status": "ok"`
- `/api/catalog?page=1` → HTTP `200`, `495` total items
- `/api/keys-vault` → HTTP `200`, `36` keys
- `/api/reference` → HTTP `200`, `28` heists, `173` shipments, `10` districts
- `/api/servers?mode=players` → HTTP `200`, live online player count (`Cache-Control: public, max-age=0, s-maxage=45, stale-while-revalidate=60`)

## 5. Before Making This Site Public

Do **not** turn off Deployment Protection or share publicly until:

- Hotlinked item `.webp` icons, map `.png` icons, and WebP map tiles from `static.metaforge.app` are replaced with licensed or original self-hosted assets (or written permission is obtained).
- The project stays non-commercial, keeps the required footer credit link to `metaforge.app`, and avoids any affiliation claims with Kefir.
