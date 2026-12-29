import { useEffect, useState } from "react";
import { MapPin, Search } from "lucide-react";
import { api } from "../api.js";
import InstitutionCard from "./InstitutionCard.jsx";

export default function InstitutionListPage({ type }) {
  const [items, setItems] = useState([]);
  const [locations, setLocations] = useState([]);
  const [search, setSearch] = useState("");
  const [state, setState] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const label = type === "school" ? "Schools" : "Colleges";

  useEffect(() => {
    let active = true;
    api.search({ type, limit: 100 })
      .then((result) => { if (active) setItems(result.results || []); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    api.locations().then((result) => { if (active) setLocations(result.locations || []); }).catch(() => {});
    return () => { active = false; };
  }, [type]);

  async function searchInstitutions(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const result = await api.search({ type, search: search.trim(), state, limit: 100 });
      setItems(result.results || []);
    } catch (requestError) {
      setError(requestError.message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page-width list-page">
      <header className="list-page-heading">
        <div>
          <span className="eyebrow small">Explore the directory</span>
          <h1>{label} across India</h1>
          <p>Browse {type === "school" ? "schools" : "colleges"} by name, location, and the details that matter to you.</p>
        </div>
        <form className="list-search" onSubmit={searchInstitutions}>
          <label className="sr-only" htmlFor={`${type}-search`}>Search {label.toLowerCase()}</label>
          <Search size={16} />
          <input id={`${type}-search`} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name or city" />
          <select aria-label="Filter by state" value={state} onChange={(event) => setState(event.target.value)}>
            <option value="">All states</option>
            {locations.map((item) => <option key={item.state} value={item.state}>{item.state}</option>)}
          </select>
          <button type="submit">Search</button>
        </form>
      </header>
      <div className="list-results-heading">
        <h2>{label}</h2>
        <span>{loading ? "Loading…" : `${items.length} found`}</span>
      </div>
      {error && <div className="state-panel"><h3>Couldn’t load {label.toLowerCase()}</h3><p>{error}</p></div>}
      {loading && <div className="state-panel">Loading {label.toLowerCase()}…</div>}
      {!loading && !error && items.length > 0 && <div className="card-grid">{items.map((item, index) => <InstitutionCard key={item._id} institution={item} index={index} />)}</div>}
      {!loading && !error && items.length === 0 && <div className="state-panel"><MapPin className="empty-mark" size={22} /><h3>No {label.toLowerCase()} found</h3><p>Try changing your search or state filter.</p></div>}
    </div>
  );
}