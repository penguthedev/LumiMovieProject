import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import MovieCard from "./MovieCard";
import { SkeletonCards } from "./Skeletons";
import { browse, qs } from "../services/api";

function Row({ title, params, onLoad, onError }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const track = useRef(null);
  const onLoadRef = useRef(onLoad);
  const onErrorRef = useRef(onError);
  const key = JSON.stringify(params);

  useEffect(() => {
    let off = false;
    browse(JSON.parse(key))
      .then((d) => { if (off) return; setItems(d.items); onLoadRef.current?.(d.items); })
      .catch((e) => { if (off) return; setError(e.message); onErrorRef.current?.(e.message); });
    return () => { off = true; };
  }, [key]);

  const scroll = (dir) =>
    track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.85, behavior: "smooth" });

  const { limit, ...seeAllParams } = params; // eslint-disable-line no-unused-vars

  return (
    <section className="row">
      <div className="row-header">
        <h2>{title}</h2>
        <Link to={`/browse?${qs(seeAllParams)}`} className="see-all">See all →</Link>
      </div>
      {error ? (
        <div className="error-message">{error}</div>
      ) : (
        <div className="row-wrap">
          <button className="row-arrow left" onClick={() => scroll(-1)} aria-label="Scroll left">‹</button>
          <div className="row-track" ref={track}>
            {items ? items.map((m) => <MovieCard movie={m} key={m.id} />) : <SkeletonCards n={8} />}
          </div>
          <button className="row-arrow right" onClick={() => scroll(1)} aria-label="Scroll right">›</button>
        </div>
      )}
    </section>
  );
}

export default Row;
