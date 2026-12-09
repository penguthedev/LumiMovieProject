// Express server: local dev (npm run dev) or any Node host (Render, Railway, ...).
// On Netlify the same logic runs from netlify/functions/api.mjs instead.
import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApi, cleanKey } from "./core.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3001;

// Read the key defensively: handles quotes, spaces, UTF-8 BOM and the UTF-16 files that
// Windows PowerShell creates with "echo KEY=... > .env".
function loadKey() {
  let key = process.env.WATCHMODE_API_KEY;
  if (!key) {
    try {
      const buf = fs.readFileSync(path.join(__dirname, "../.env"));
      const text = buf[0] === 0xff && buf[1] === 0xfe ? buf.toString("utf16le") : buf.toString("utf8");
      key = text.replace(/\uFEFF/g, "").match(/^\s*WATCHMODE_API_KEY\s*=\s*(.+)$/m)?.[1];
    } catch { /* no .env file */ }
  }
  return cleanKey(key);
}
const API_KEY = loadKey();
if (!API_KEY) console.warn("⚠️  No WATCHMODE_API_KEY found. Create a .env file with: WATCHMODE_API_KEY=your_key");
else console.log(`Watchmode key loaded: starts with "${API_KEY.slice(0, 3)}", ${API_KEY.length} characters`);

/* ---------- disk cache (survives restarts) ---------- */
const CACHE_FILE = path.join(__dirname, "../.cache/cache.json");
const files = new Map();
let dirty = false;
try {
  const raw = JSON.parse(fs.readFileSync(CACHE_FILE, "utf8"));
  for (const [k, v] of Object.entries(raw)) if (v.exp > Date.now()) files.set(k, v);
  console.log(`Cache loaded: ${files.size} entries`);
} catch { /* no cache yet */ }

function saveCache() {
  if (!dirty) return;
  try {
    fs.mkdirSync(path.dirname(CACHE_FILE), { recursive: true });
    fs.writeFileSync(CACHE_FILE, JSON.stringify(Object.fromEntries(files)));
    dirty = false;
  } catch { /* read-only disk: memory cache still works */ }
}
setInterval(saveCache, 15000).unref();
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => { saveCache(); process.exit(0); });

const handle = createApi({
  apiKey: API_KEY,
  baseUrl: process.env.WATCHMODE_BASE_URL,
  persist: {
    get: (key) => files.get(key),
    set: (key, entry) => { files.set(key, entry); dirty = true; },
  },
});

const app = express();
app.get("/api/*", async (req, res) => {
  const url = new URL(req.originalUrl, "http://localhost");
  const out = await handle(url.pathname, url.searchParams);
  res.status(out.status).json(out.body);
});

const dist = path.join(__dirname, "../dist");
app.use(express.static(dist));
app.use((req, res) => res.sendFile(path.join(dist, "index.html")));

app.listen(PORT, () => console.log(`Lumi server on http://localhost:${PORT}`));
