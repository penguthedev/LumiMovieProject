# Luminara — movies & TV browser (Watchmode API)

React + Vite frontend. The backend (`server/core.js`) hides your API key and caches results.
- Local dev: Express server (`server/index.js`)
- Netlify: same logic as a serverless function (`netlify/functions/api.mjs`)

## Run locally
1. `npm install`
2. Create `.env` containing one line: `WATCHMODE_API_KEY=your_key`
3. `npm run dev` → http://localhost:5173

## Deploy on Netlify
1. Push this repo to GitHub (never commit `.env` — it is in `.gitignore`).
2. Netlify → Add new site → Import an existing project → GitHub → pick the repo.
   Build command `npm run build`, publish directory `dist` (already set in `netlify.toml`).
3. Site configuration → Environment variables → add `WATCHMODE_API_KEY`.
4. Deploy, then open `https://YOUR-SITE.netlify.app/api/genres` — you should see a JSON list.

## Quota
Each new poster costs one Watchmode call. Results are cached (titles 30 days, pages 6 hours),
in Netlify Blobs when online and in `.cache/` locally. Delete `.cache` to refresh local data.
