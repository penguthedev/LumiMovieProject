import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useMovieContext } from "../contexts/MovieContext";
import "../css/Navbar.css";

function NavBar() {
  const { favorites } = useMovieContext();
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const browseType = new URLSearchParams(search).get("type") || "movie";

  const isActive = (path, type) =>
    type ? pathname === "/browse" && browseType === type : pathname === path;

  const submit = (e) => {
    e.preventDefault();
    if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">Luminara</Link>
      <div className="navbar-links">
        <Link to="/" className={`nav-link ${isActive("/") ? "active" : ""}`}>Home</Link>
        <Link to="/browse?type=movie" className={`nav-link ${isActive("/browse", "movie") ? "active" : ""}`}>Movies</Link>
        <Link to="/browse?type=tv_series" className={`nav-link ${isActive("/browse", "tv_series") ? "active" : ""}`}>TV Shows</Link>
        <Link to="/favorites" className={`nav-link ${isActive("/favorites") ? "active" : ""}`}>
          Favorites{favorites.length > 0 && <span className="count">{favorites.length}</span>}
        </Link>
      </div>
      <form onSubmit={submit} className="nav-search">
        <input type="text" placeholder="Search titles…" value={q} onChange={(e) => setQ(e.target.value)} />
      </form>
    </nav>
  );
}

export default NavBar;
