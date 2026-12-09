// Shared API logic. Used by BOTH the Express server (local dev / Render etc.)
// and the Netlify Function (netlify/functions/api.mjs).
import crypto from "node:crypto";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export const cleanKey = (k) => (k || "").trim().replace(/^["']|["']$/g, "").trim();

const SORTS = { popular: "popularity_desc", newest: "release_date_desc", oldest: "release_date_asc", az: "title_asc" };
const TYPES = { movie: "movie", tv_series: "tv_series", all: "movie,tv_series" };

const slim = (d) => ({
  id: d.id,
  title: d.title,
  year: d.year,
  type: d.type,
  poster: d.poster || null,
  backdrop: d.backdrop || null,
  rating: d.user_rating || null,
  plot: d.plot_overview || "",
  genres: d.genre_names || [],
  runtime: d.runtime_minutes ?? null,
});
const toCard = (c) => ({ ...c, plot: c.plot.slice(0, 260) });

/**
 * persist (optional): { get(key) -> entry | undefined, set(key, entry) }
 * lets the cache survive restarts / cold starts (a file locally, Netlify Blobs online).
 */
export function createApi({ apiKey, baseUrl = "https://api.watchmode.com/v1", persist }) {
  /* ---------- cache: memory first, then persistent store ---------- */
  const mem = new Map();
  const inflight = new Map();

  async function cached(key, ttl, loader, { skipIf } = {}) {
    const hit = mem.get(key);
    if (hit && hit.exp > Date.now()) return hit.value;
    if (inflight.has(key)) return inflight.get(key);

    const p = (async () => {
      try {
        const saved = await persist?.get(key);
        if (saved && saved.exp > Date.now()) {
          mem.set(key, saved);
          return saved.value;
        }
      } catch { /* persistent store unavailable: carry on */ }
      const value = await loader();
      if (!skipIf?.(value)) {
        const entry = { value, exp: Date.now() + ttl };
        mem.set(key, entry);
        try { await persist?.set(key, entry); } catch { /* ignore */ }
      }
      return value;
    })().finally(() => inflight.delete(key));

    inflight.set(key, p);
    return p;
  }

  /* ---------- Watchmode calls (max 6 at once) ---------- */
  const MAX_PARALLEL = 6;
  let active = 0;
  const waiting = [];
  const limited = (fn) =>
    new Promise((resolve, reject) => {
      const run = async () => {
        active++;
        try { resolve(await fn()); } catch (e) { reject(e); } finally { active--; waiting.shift()?.(); }
      };
      active < MAX_PARALLEL ? run() : waiting.push(run);
    });

  const wm = (endpoint, params = {}) =>
    limited(async () => {
      const url = new URL(baseUrl + endpoint);
      url.searchParams.set("apiKey", apiKey);
      for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
      const res = await fetch(url);
      if (!res.ok) {
        const err = new Error(`Watchmode responded ${res.status}`);
        err.status = res.status;
        throw err;
      }
      return res.json();
    });

  // one /details call per title, cached 30 days (this is what keeps your quota safe)
  const getCard = (id) => cached(`card:${id}`, 30 * DAY, async () => slim(await wm(`/title/${id}/details/`)));

  function errorResult(err) {
    console.error(err.message);
    if (err.status === 401 || err.status === 403)
      return { status: 502, body: { error: "Watchmode rejected the API key (or your plan doesn't allow this)." } };
    if (err.status === 429)
      return { status: 429, body: { error: "Watchmode request limit reached. Try again later." } };
    return { status: 500, body: { error: "Could not reach Watchmode." } };
  }

  /* ---------- routes ---------- */
  async function handle(pathname, query) {
    if (!apiKey) return { status: 500, body: { error: "WATCHMODE_API_KEY is not set on the server." } };
    // also accept /.netlify/functions/api/... style paths
    const route = pathname.replace(/^\/\.netlify\/functions\/api/, "/api");
    const q = Object.fromEntries(query);

    try {
      if (route === "/api/genres") {
        const list = await cached("genres", 30 * DAY, async () =>
          (await wm("/genres/")).map((g) => ({ id: g.id, name: g.name }))
        );
        return { status: 200, body: list };
      }

      if (route === "/api/browse") {
        const sort = SORTS[q.sort] || SORTS.popular;
        const params = {
          types: TYPES[q.type] || TYPES.movie,
          sort_by: sort,
          limit: Math.min(24, Math.max(1, parseInt(q.limit) || 18)),
          page: Math.max(1, parseInt(q.page) || 1),
        };
        if (/^\d+$/.test(q.genre || "")) params.genres = q.genre;
        const minRating = parseInt(q.minRating);
        if (minRating >= 1 && minRating <= 9) params.user_rating_low = minRating;
        const decade = parseInt(q.decade);
        if (decade >= 1920 && decade <= 2020 && decade % 10 === 0) {
          params.release_date_start = `${decade}0101`;
          params.release_date_end = `${decade + 9}1231`;
        } else if (sort === "release_date_desc") {
          params.release_date_end = new Date().toISOString().slice(0, 10).replaceAll("-", "");
        }

        // the whole assembled page is cached too => 1 read per row instead of ~14
        const body = await cached(
          `browse:${JSON.stringify(params)}`,
          6 * HOUR,
          async () => {
            const d = await wm("/list-titles/", params);
            const ids = (d.titles || []).map((t) => t.id);
            const settled = await Promise.allSettled(ids.map(getCard));
            const items = settled.filter((s) => s.status === "fulfilled").map((s) => toCard(s.value)).filter((c) => c.poster);
            const failed = settled.find((s) => s.status === "rejected");
            if (!items.length && failed) throw failed.reason;
            return { items, page: params.page, totalPages: d.total_pages || 1, partial: Boolean(failed) };
          },
          { skipIf: (v) => v.partial } // don't keep a half-failed page
        );
        return { status: 200, body };
      }

      if (route === "/api/search") {
        const term = String(q.q || "").trim().slice(0, 100);
        if (!term) return { status: 200, body: [] };
        const data = await cached(`search:${term.toLowerCase()}`, HOUR, () =>
          wm("/autocomplete-search/", { search_value: term, search_type: 2 })
        );
        const ok = new Set(["movie", "tv_series", "tv_miniseries"]);
        return {
          status: 200,
          body: (data.results || [])
            .filter((r) => ok.has(r.type))
            .map((r) => ({ id: r.id, title: r.name, year: r.year, type: r.type, poster: r.image_url || null, rating: null })),
        };
      }

      const m = route.match(/^\/api\/title\/([^/]+)$/);
      if (m) {
        if (!/^\d+$/.test(m[1])) return { status: 400, body: { error: "Bad id" } };
        const region = /^[A-Za-z]{2}$/.test(q.region || "") ? q.region.toUpperCase() : "US";
        const body = await cached(`title:${m[1]}:${region}`, DAY, async () => {
          const d = await wm(`/title/${m[1]}/details/`, { append_to_response: "sources", regions: region });
          const best = new Map();
          for (const s of d.sources || []) {
            const key = `${s.source_id}-${s.type}`;
            const old = best.get(key);
            if (!old || (s.price ?? 0) < (old.price ?? 0)) best.set(key, s);
          }
          return {
            ...slim(d),
            endYear: d.end_year ?? null,
            criticScore: d.critic_score ?? null,
            trailer: d.trailer || null,
            region,
            sources: [...best.values()].map((s) => ({
              id: s.source_id, name: s.name, type: s.type, url: s.web_url, price: s.price ?? null, format: s.format ?? null,
            })),
          };
        });
        return { status: 200, body };
      }

      return { status: 404, body: { error: "Not found" } };
    } catch (err) {
      return errorResult(err);
    }
  }

  return handle;
}

// short, safe blob key (keys have length limits)
export const blobKey = (key) => `${key.split(":")[0]}/${crypto.createHash("sha1").update(key).digest("hex")}`;
