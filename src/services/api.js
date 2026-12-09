async function get(url) {
  const res = await fetch(url);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  return res.json();
}

// build "?a=1&b=2" skipping empty values
export const qs = (obj) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(obj)) if (v !== undefined && v !== null && v !== "") p.set(k, v);
  return p.toString();
};

export const getGenres = () => get("/api/genres");
export const browse = (params) => get(`/api/browse?${qs(params)}`);
export const searchMovies = (query) => get(`/api/search?q=${encodeURIComponent(query)}`);
export const getMovieDetails = (id, region = "US") => get(`/api/title/${id}?region=${region}`);
