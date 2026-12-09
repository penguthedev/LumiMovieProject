// Netlify Function: serves /api/* (same logic as the Express server).
// The cache is kept in Netlify Blobs so it survives cold starts and saves your API quota.
import { getStore } from "@netlify/blobs";
import { createApi, cleanKey, blobKey } from "../../server/core.js";

let handle;

function blobPersist() {
  let store;
  try { store = getStore("lumi-cache"); } catch { return undefined; } // falls back to memory-only
  return {
    get: (key) => store.get(blobKey(key), { type: "json" }),
    set: (key, entry) => store.setJSON(blobKey(key), entry),
  };
}

export default async (req) => {
  handle ??= createApi({ apiKey: cleanKey(process.env.WATCHMODE_API_KEY), baseUrl: process.env.WATCHMODE_BASE_URL, persist: blobPersist() });
  const url = new URL(req.url);
  const out = await handle(url.pathname, url.searchParams);

  const headers = { "content-type": "application/json" };
  // let Netlify's CDN reuse good answers for an hour (fewer function runs, fewer API calls)
  if (out.status === 200) headers["Netlify-CDN-Cache-Control"] = "public, s-maxage=3600, stale-while-revalidate=86400";
  return new Response(JSON.stringify(out.body), { status: out.status, headers });
};

export const config = { path: "/api/*" };
