import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getMovieDetails } from "../services/api";
import { useMovieContext } from "../contexts/MovieContext";
import { TYPE_LABEL } from "../services/labels";
import "../css/MovieDetails.css";

// Watchmode only covers some countries — check their docs for the full list
const REGIONS = ["US", "GB", "CA", "AU", "DE", "FR", "IN", "BR"];
const GROUPS = [["sub", "Stream (subscription)"], ["free", "Free"], ["rent", "Rent"], ["buy", "Buy"]];

function MovieDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isFavorite, addToFavorites, removeFromFavorites } = useMovieContext();
  const [region, setRegion] = useState("US");
  const [movie, setMovie] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let off = false;
    getMovieDetails(id, region)
      .then((d) => !off && (setMovie(d), setError(null)))
      .catch((e) => !off && setError(e.message));
    return () => { off = true; };
  }, [id, region]);

  if (error && !movie) return <div className="page"><div className="error-message">{error}</div></div>;
  if (!movie || String(movie.id) !== id) return <div className="page"><div className="state">Loading…</div></div>;

  const favorite = isFavorite(movie.id);
  const toggleFav = () =>
    favorite
      ? removeFromFavorites(movie.id)
      : addToFavorites({ id: movie.id, title: movie.title, year: movie.year, type: movie.type, poster: movie.poster, rating: movie.rating });
  const years = movie.endYear && movie.endYear !== movie.year ? `${movie.year}–${movie.endYear}` : movie.year;

  return (
    <div className="details page">
      {movie.backdrop && <div className="details-backdrop" style={{ backgroundImage: `url(${movie.backdrop})` }} />}
      <button className="back-link" onClick={() => navigate(-1)}>← Back</button>

      <div className="details-main">
        {movie.poster && <img className="details-poster" src={movie.poster} alt={movie.title} />}
        <div className="details-text">
          <span className="hero-tag">{TYPE_LABEL[movie.type] || "Title"}</span>
          <h1>{movie.title} <span className="details-year">({years})</span></h1>
          <p className="details-meta">
            {movie.runtime ? `${movie.runtime} min` : ""}
            {movie.genres.length ? `  ·  ${movie.genres.join(", ")}` : ""}
            {movie.rating ? `  ·  ★ ${movie.rating}/10` : ""}
            {movie.criticScore ? `  ·  Critics ${movie.criticScore}%` : ""}
          </p>
          <p className="details-plot">{movie.plot}</p>
          <div className="details-actions">
            <button className="btn btn-primary" onClick={toggleFav}>{favorite ? "♥ In favorites" : "♡ Add to favorites"}</button>
            {movie.trailer && <a className="btn btn-ghost" href={movie.trailer} target="_blank" rel="noreferrer">▶ Trailer</a>}
          </div>
        </div>
      </div>

      <section className="watch">
        <div className="watch-header">
          <h2>Where to watch</h2>
          <select value={region} onChange={(e) => setRegion(e.target.value)}>
            {REGIONS.map((r) => <option key={r}>{r}</option>)}
          </select>
        </div>
        {error && <div className="error-message">{error}</div>}
        {movie.sources.length === 0 && <p className="state" style={{ textAlign: "left", padding: ".5rem 0" }}>Not available to stream in {region}.</p>}
        {GROUPS.map(([type, label]) => {
          const items = movie.sources.filter((s) => s.type === type);
          if (!items.length) return null;
          return (
            <div key={type} className="watch-group">
              <h3>{label}</h3>
              <div className="watch-list">
                {items.map((s) => (
                  <a key={`${s.id}-${s.type}`} className="watch-chip" href={s.url} target="_blank" rel="noreferrer">
                    {s.name}
                    {s.price != null && <small>${s.price}{s.format ? ` · ${s.format}` : ""}</small>}
                  </a>
                ))}
              </div>
            </div>
          );
        })}
        <p className="attribution">Streaming data by Watchmode</p>
      </section>
    </div>
  );
}

export default MovieDetails;
