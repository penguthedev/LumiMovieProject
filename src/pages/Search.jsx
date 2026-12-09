import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import MovieCard from "../components/MovieCard";
import { SkeletonCards } from "../components/Skeletons";
import { searchMovies } from "../services/api";

function Search() {
  const [sp] = useSearchParams();
  const q = sp.get("q") || "";
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let off = false;
    setLoading(true);
    setError(null);
    searchMovies(q)
      .then((r) => !off && setResults(r))
      .catch((e) => !off && (setResults([]), setError(e.message)))
      .finally(() => !off && setLoading(false));
    return () => { off = true; };
  }, [q]);

  return (
    <div className="page">
      <h1 style={{ marginBottom: "1.25rem" }}>Results for “{q}”</h1>
      {error && <div className="error-message">{error}</div>}
      <div className="movies-grid">
        {loading ? <SkeletonCards n={12} /> : results.map((m) => <MovieCard movie={m} key={m.id} />)}
      </div>
      {!loading && !error && results.length === 0 && <p className="state">No titles found.</p>}
    </div>
  );
}

export default Search;
