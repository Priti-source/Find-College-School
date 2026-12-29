import { ArrowUpRight, MapPin, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { fallbackCampus } from "../api.js";

export default function InstitutionCard({ institution, index = 0 }) {
  const image = institution.photos?.[0]?.url || fallbackCampus;
  const rating = Number(institution.averageRating || 0);
  return (
    <article className="institution-card" style={{ animationDelay: `${index * 70}ms` }}>
      <Link to={`/institutions/${institution._id}`} className="card-link">
        <div className="card-image"><img src={image} alt={`${institution.name} campus`} loading="lazy" /><span className="type-label">{institution.type}</span></div>
        <div className="card-info">
          <div className="card-title-line"><h3>{institution.name}</h3>{rating > 0 && <span className="rating"><Star size={13} fill="currentColor" />{rating.toFixed(1)}</span>}</div>
          <p className="muted meta"><MapPin size={14} />{[institution.city, institution.state].filter(Boolean).join(", ")}</p>
          <div className="card-bottom"><span>{institution.board || institution.affiliation || "View details"}</span><ArrowUpRight size={16} /></div>
        </div>
      </Link>
    </article>
  );
}