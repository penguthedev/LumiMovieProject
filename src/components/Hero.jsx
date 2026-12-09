import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useMovieContext } from "../contexts/MovieContext";
import { TYPE_LABEL } from "../services/labels";
import "../css/Home.css";

function Hero({ items, error }) {
  const { isFavorite, addToFavorites, removeFromFavorites } = useMovieContext();
  const [index, setIndex] = useState(0);
  const withArt = items.filter((m) => m.backdrop || m.poster);

  useEffect(() => {
    if (withArt.length < 2) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % withArt.length), 8000);
    return () => clearInterval(t);
  }, [withArt.length]);

  if (error)
    return (
      <header className="hero hero-error">
        <div className="hero-content">
          <h1>Couldn’t load movies</h1>
          <p className="hero-plot">{error}</p>
          <p className="hero-plot">
            Check the terminal running <code>npm run dev</code> — it prints which API key was loaded.
            After editing <code>.env</code>, stop the server (Ctrl+C) and start it again.
          </p>
        </div>
      </header>
    );
  if (!withArt.length) return <div className="hero skeleton" />;
  const m = withArt[index % withArt.length];
  const fav = isFavorite(m.id);

  return (
    <header className="hero">
      <div className="hero-bg" style={{ backgroundImage: `url(${m.backdrop || m.poster})` }} key={m.id} />
      <div className="hero-fade" />
      <div className="hero-content">
        <span className="hero-tag">{TYPE_LABEL[m.type] || "Title"} · {m.year}</span>
        <h1>{m.title}</h1>
        <p className="hero-meta">
          {m.rating ? `★ ${m.rating}` : ""}
          {m.genres?.length ? `  ·  ${m.genres.slice(0, 3).join(" · ")}` : ""}
        </p>
        <p className="hero-plot">{m.plot}</p>
        <div className="hero-actions">
          <Link to={`/title/${m.id}`} className="btn btn-primary">▶ Where to watch</Link>
          <button
            className="btn btn-ghost"
            onClick={() => fav ? removeFromFavorites(m.id) : addToFavorites({ id: m.id, title: m.title, year: m.year, type: m.type, poster: m.poster, rating: m.rating })}
          >
            {fav ? "♥ In favorites" : "♡ Favorite"}
          </button>
        </div>
        {withArt.length > 1 && (
          <div className="hero-dots">
            {withArt.map((_, i) => (
              <button key={i} className={i === index % withArt.length ? "on" : ""} onClick={() => setIndex(i)} aria-label={`Slide ${i + 1}`} />
            ))}
          </div>
        )}
      </div>
    </header>
  );
}

export default Hero;
