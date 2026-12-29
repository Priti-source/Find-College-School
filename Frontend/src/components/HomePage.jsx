import { useEffect, useState } from "react";
import { ArrowRight, BookOpen, MapPin, Search } from "lucide-react";
import { useLocation, useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import InstitutionCard from "./InstitutionCard.jsx";

export default function HomePage() {
  const [items, setItems] = useState([]);
  const [locations, setLocations] = useState([]);
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const [search, setSearch] = useState(() => searchParams.get("search") || "");
  const state = searchParams.get("state") || "";
  const type = searchParams.get("type") || "";
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api.search({
      limit: 12,
      search: searchParams.get("search") || "",
      state: searchParams.get("state") || "",
      type: searchParams.get("type") || "",
    })
      .then((result) => { if (active) setItems(result.results || []); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    api.locations()
      .then((result) => { if (active) setLocations(result.locations || []); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (location.hash === "#institutions") {
      requestAnimationFrame(() => document.getElementById("institutions")?.scrollIntoView({ behavior: "smooth" }));
    }
  }, [location.hash]);

  function filterBy(next = {}) {
    const filters = new URLSearchParams(searchParams);
    const values = { search: search.trim(), state, type, ...next };
    Object.entries(values).forEach(([key, value]) => {
      if (value) filters.set(key, value);
      else filters.delete(key);
    });
    setLoading(true);
    setError("");
    setSearchParams(filters);
  }

  return (
    <div className="page-width home-page">
      <section className="hero-panel">
        <div className="hero-image">
          <img
            src="https://static.vecteezy.com/system/resources/thumbnails/048/505/808/small_2x/education-elementary-school-learning-and-people-concept-group-of-school-kids-with-books-in-classroom-photo.jpg"
            alt="School children learning together in a classroom"
          />
          <span className="hero-photo-label">Make room for what’s next</span>
        </div>
        <div className="hero-copy">
          <span className="eyebrow"><i />A thoughtful place to begin</span>
          <h1>Find a place<br />to <em>become.</em></h1>
          <p>Discover schools and colleges across India, and find the one that feels right for your next chapter.</p>
          <form className="search-box" onSubmit={(event) => { event.preventDefault(); filterBy({ search: search.trim() }); }}>
            <label className="sr-only" htmlFor="search">School, course or city</label>
            <input id="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="School, course or city" />
            <select aria-label="Filter by state" value={state} onChange={(event) => filterBy({ state: event.target.value })}>
              <option value="">All India</option>{locations.map((item) => <option key={item.state} value={item.state}>{item.state}</option>)}
            </select>
            <button type="submit" aria-label="Search"><Search size={18} /><span>Find a place</span></button>
          </form>
        </div>
      </section>

      <section className="directory-section" id="institutions">
        <div className="section-heading"><div><span className="eyebrow small">Explore the directory</span><h2>Places to learn and grow</h2></div><p>{loading ? "Searching…" : `${items.length} places`}</p></div>
        <div className="filter-bar">
          <button className={!type ? "filter active" : "filter"} onClick={() => filterBy({ type: "" })}>All places</button>
          <button className={type === "school" ? "filter active" : "filter"} onClick={() => filterBy({ type: "school" })}><BookOpen size={14} />Schools</button>
          <button className={type === "college" ? "filter active" : "filter"} onClick={() => filterBy({ type: "college" })}>Colleges</button>
          <span className="filter-location"><MapPin size={14} />{state || "Across India"}</span>
        </div>
        {error && <div className="state-panel"><h3>Couldn’t load the directory</h3><p>{error}</p><button className="text-action" onClick={() => filterBy({})}>Try again <ArrowRight size={14} /></button></div>}
        {loading && <div className="state-panel">Finding institutions…</div>}
        {!loading && !error && items.length > 0 && <div className="card-grid">{items.map((item, index) => <InstitutionCard key={item._id} institution={item} index={index} />)}</div>}
        {!loading && !error && items.length === 0 && <div className="state-panel"><span className="empty-mark"><Search size={18} /></span><h3>No {type ? `${type}s` : "institutions"} found</h3><p>Try another search, or add institution records to your connected database.</p></div>}
      </section>
      <section className="closing-strip"><div><span className="eyebrow small">Make the choice yours</span><h2>Good decisions start with good information.</h2></div><p>Compare the details that matter: courses, fees, reviews, and the campus itself.</p></section>
    </div>
  );
}