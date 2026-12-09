import { Link } from "react-router-dom";
import "../css/MovieCard.css";
import { useMovieContext } from "../contexts/MovieContext";

function MovieCard({ movie }) {
  const { isFavorite, addToFavorites, removeFromFavorites } = useMovieContext();
  const favorite = isFavorite(movie.id);
  const isTv = movie.type && movie.type !== "movie";

  function onFavoriteClick(e) {
    e.preventDefault(); // the card is a link; don't navigate when hearting
    if (favorite) removeFromFavorites(movie.id);
    else addToFavorites({ id: movie.id, title: movie.title, year: movie.year, type: movie.type, poster: movie.poster, rating: movie.rating });
  }

  return (
    <Link to={`/title/${movie.id}`} className="movie-card">
      <div className="movie-poster">
        {movie.poster ? <img src={movie.poster} alt={movie.title} loading="lazy" /> : <div className="no-poster">No poster</div>}
        {isTv && <span className="type-badge">TV</span>}
        {movie.rating && <span className="rating-pill">★ {movie.rating}</span>}
        <button
          className={`favorite-btn ${favorite ? "active" : ""}`}
          onClick={onFavoriteClick}
          aria-label={favorite ? "Remove from favorites" : "Add to favorites"}
        >
          {favorite ? "♥" : "♡"}
        </button>
      </div>
      <div className="movie-info">
        <h3>{movie.title}</h3>
        <p>{movie.year}</p>
      </div>
    </Link>
  );
}

export default MovieCard;
