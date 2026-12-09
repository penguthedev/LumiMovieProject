import "../css/Favorites.css";
import { useMovieContext } from "../contexts/MovieContext";
import MovieCard from "../components/MovieCard";

function Favorites() {
  const { favorites } = useMovieContext();

  if (favorites.length === 0) {
    return (
      <div className="page favorites-empty">
        <h2>No favorites yet</h2>
        <p>Tap the ♡ on any title and it will show up here.</p>
      </div>
    );
  }
  return (
    <div className="page">
      <h1 style={{ marginBottom: "1.25rem" }}>Your favorites <span className="muted">({favorites.length})</span></h1>
      <div className="movies-grid">
        {favorites.map((movie) => <MovieCard movie={movie} key={movie.id} />)}
      </div>
    </div>
  );
}

export default Favorites;
