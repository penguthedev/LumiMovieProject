import { useEffect, useState } from "react";
import Hero from "../components/Hero";
import Row from "../components/Row";
import { getGenres } from "../services/api";
import "../css/Home.css";

// Add / remove rows here. "genre" is matched by name against Watchmode's genre list.
const ROWS = [
  { title: "Popular movies", type: "movie" },
  { title: "Popular TV shows", type: "tv_series" },
  { title: "Action movies", type: "movie", genre: "Action" },
  { title: "Comedy", type: "movie", genre: "Comedy" },
  { title: "Sci-Fi movies", type: "movie", genre: "Science Fiction" },
  { title: "Top-rated drama series", type: "tv_series", genre: "Drama", minRating: 8 },
  { title: "Horror", type: "movie", genre: "Horror" },
  { title: "Animation", type: "movie", genre: "Animation" },
];

function Home() {
  const [genres, setGenres] = useState(null);
  const [hero, setHero] = useState([]);
  const [heroError, setHeroError] = useState(null);

  useEffect(() => {
    getGenres().then(setGenres).catch(() => setGenres([]));
  }, []);

  const genreId = (name) => genres?.find((g) => g.name.toLowerCase() === name.toLowerCase())?.id;

  return (
    <div className="home">
      <Hero items={hero} error={heroError} />
      <div className="page">
        {ROWS.map((r, i) => {
          let genre;
          if (r.genre) {
            genre = genreId(r.genre);
            if (!genre) return null; // genres still loading, or name not found
          }
          return (
            <Row
              key={r.title}
              title={r.title}
              params={{ type: r.type, genre, minRating: r.minRating, limit: 14 }}
              onLoad={i === 0 ? (items) => setHero(items.slice(0, 5)) : undefined}
              onError={i === 0 ? setHeroError : undefined}
            />
          );
        })}
      </div>
    </div>
  );
}

export default Home;
