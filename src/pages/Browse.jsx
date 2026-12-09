import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import MovieCard from "../components/MovieCard";
import { SkeletonCards } from "../components/Skeletons";
import { browse, getGenres } from "../services/api";
import "../css/Browse.css";

const SORTS = [["popular", "Most popular"], ["newest", "Newest"], ["oldest", "Oldest"], ["az", "A–Z"]];
const DECADES = [2020, 2010, 2000, 1990, 1980, 1970];

function Browse() {
  const [sp, setSp] = useSearchParams();
  const type = sp.get("type") || "movie";
  const genre = sp.get("genre") || "";
  const sort = sp.get("sort") || "popular";
  const minRating = sp.get("minRating") || "";
  const decade = sp.get("decade") || "";

  const [genres, setGenres] = useState([]);
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => { getGenres().then(setGenres).catch(() => {}); }, []);

  // reload from page 1 whenever a filter changes
  useEffect(() => {
    let off = false;
    setLoading(true);
    setError(null);
    browse({ type, genre, sort, minRating, decade, page: 1 })
      .then((d) => { if (off) return; setItems(d.items); setPage(1); setTotalPages(d.totalPages); })
      .catch((e) => !off && (setItems([]), setError(e.message)))
      .finally(() => !off && setLoading(false));
    return () => { off = true; };
  }, [type, genre, sort, minRating, decade]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const d = await browse({ type, genre, sort, minRating, decade, page: page + 1 });
      setItems((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        return [...prev, ...d.items.filter((m) => !seen.has(m.id))];
      });
      setPage(page + 1);
      setTotalPages(d.totalPages);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoadingMore(false);
    }
  };

  const update = (key, value) => {
    const next = new URLSearchParams(sp);
    if (value) next.set(key, value); else next.delete(key);
    setSp(next);
  };

  const genreName = genres.find((g) => String(g.id) === genre)?.name;
  const heading = `${type === "tv_series" ? "TV Shows" : "Movies"}${genreName ? ` · ${genreName}` : ""}`;

  return (
    <div className="page browse">
      <h1>{heading}</h1>

      <div className="tabs">
        <button className={type === "movie" ? "on" : ""} onClick={() => update("type", "movie")}>Movies</button>
        <button className={type === "tv_series" ? "on" : ""} onClick={() => update("type", "tv_series")}>TV Shows</button>
      </div>

      <div className="chips">
        <button className={!genre ? "on" : ""} onClick={() => update("genre", "")}>All genres</button>
        {genres.map((g) => (
          <button key={g.id} className={String(g.id) === genre ? "on" : ""} onClick={() => update("genre", String(g.id))}>{g.name}</button>
        ))}
      </div>

      <div className="filters">
        <label>Sort
          <select value={sort} onChange={(e) => update("sort", e.target.value === "popular" ? "" : e.target.value)}>
            {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label>Min rating
          <select value={minRating} onChange={(e) => update("minRating", e.target.value)}>
            <option value="">Any</option>
            {[6, 7, 8].map((r) => <option key={r} value={r}>{r}+</option>)}
          </select>
        </label>
        <label>Decade
          <select value={decade} onChange={(e) => update("decade", e.target.value)}>
            <option value="">Any</option>
            {DECADES.map((d) => <option key={d} value={d}>{d}s</option>)}
          </select>
        </label>
      </div>

      {error && <div className="error-message">{error}</div>}
      <div className="movies-grid">
        {loading ? <SkeletonCards n={12} /> : items.map((m) => <MovieCard movie={m} key={m.id} />)}
      </div>
      {!loading && !error && items.length === 0 && <p className="state">Nothing matches these filters.</p>}
      {!loading && page < totalPages && (
        <div className="load-more">
          <button className="btn btn-ghost" onClick={loadMore} disabled={loadingMore}>
            {loadingMore ? "Loading…" : "Load more"}
          </button>
        </div>
      )}
    </div>
  );
}

export default Browse;
