import { useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight, MapPin, Star } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { api, fallbackCampus } from "../api.js";

const sections = ["overview", "fees", "reviews", "photos", "apply"];

export default function InstitutionPage({ token, user }) {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const [institution, setInstitution] = useState(null);
  const [section, setSection] = useState(() => window.location.hash === "#fees" ? "fees" : "overview");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [formError, setFormError] = useState("");
  const [paymentNotice, setPaymentNotice] = useState("");
  const [review, setReview] = useState({ rating: 5, comment: "" });
  const [application, setApplication] = useState({ program: "", academicYear: "2027-2028", message: "" });

  useEffect(() => {
    let active = true;
    Promise.all([api.institution(id), api.detail(id, section)])
      .then(([detail, sectionResult]) => {
        if (!active) return;
        setInstitution(detail.institution);
        setData(sectionResult);
      })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, section]);

  useEffect(() => {
    const payment = searchParams.get("payment");
    const sessionId = searchParams.get("session_id");
    if (payment !== "success" || !sessionId || !token) return;

    api.paymentStatus(sessionId, token)
      .then((result) => {
        setPaymentNotice(result.status === "paid"
          ? "Payment confirmed. Thank you."
          : "Payment is still processing. Stripe has not confirmed it yet.");
      })
      .catch((requestError) => setPaymentNotice(requestError.message));
  }, [searchParams, token]);

  async function submitReview(event) {
    event.preventDefault();
    setNotice(""); setFormError("");
    try {
      await api.review(id, review, token);
      setNotice("Review added."); setReview({ rating: 5, comment: "" });
      setData(await api.detail(id, "reviews"));
    } catch (requestError) { setFormError(requestError.message); }
  }

  async function submitApplication(event) {
    event.preventDefault();
    setNotice(""); setFormError("");
    try {
      const result = await api.apply(id, application, token);
      setNotice(`Application submitted for ${result.application.program}.`);
      setApplication((current) => ({ ...current, message: "" }));
    } catch (requestError) { setFormError(requestError.message); }
  }

  if (loading) return <div className="page-width detail-page"><div className="state-panel">Loading institution…</div></div>;
  if (error || !institution) return <div className="page-width detail-page"><div className="state-panel"><h2>Institution unavailable</h2><p>{error || "This institution was not found."}</p><Link className="text-action" to="/">Back to discovery</Link></div></div>;

  const photos = data?.photos || [];
  const cover = photos[0]?.url || fallbackCampus;
  const checkoutCancelled = searchParams.get("payment") === "cancelled";
  return (
    <div className="page-width detail-page">
      <Link to="/" className="back-link"><ArrowLeft size={15} /> Discovery</Link>
      <section className="institution-cover"><img src={cover} alt={`${institution.name} campus`} /><div className="cover-shade" /><div className="cover-content"><span className="type-label">{institution.type}</span><h1>{institution.name}</h1><p><MapPin size={14} />{[institution.city, institution.state].filter(Boolean).join(", ")}</p></div></section>
      <nav className="detail-tabs" aria-label="Institution details">{sections.map((item) => <button key={item} className={section === item ? "detail-tab active" : "detail-tab"} onClick={() => { setLoading(true); setError(""); setSection(item); setNotice(""); setFormError(""); }}>{item[0].toUpperCase() + item.slice(1)}</button>)}</nav>
      <section className="detail-content" aria-live="polite">
        {section === "overview" && <Overview institution={institution} overview={data?.overview || {}} />}
        {section === "fees" && <Fees fees={data?.fees || []} institutionId={id} token={token} user={user} paymentNotice={checkoutCancelled ? "Checkout was cancelled. No payment was completed." : paymentNotice} />}
        {section === "photos" && <Photos photos={photos} />}
        {section === "reviews" && <Reviews data={data || { reviews: [], total: 0, averageRating: 0 }} user={user} review={review} setReview={setReview} submit={submitReview} notice={notice} error={formError} />}
        {section === "apply" && <Apply institution={institution} data={data?.application || { open: true }} user={user} application={application} setApplication={setApplication} submit={submitApplication} notice={notice} error={formError} />}
      </section>
    </div>
  );
}

function Overview({ institution, overview }) {
  return <div className="overview-grid"><div><span className="eyebrow small">Get to know the campus</span><h2>Overview</h2><p className="long-copy">{overview.description || `${institution.name} is listed in our India-wide school and college directory. Contact the institution to confirm current programs, admission details, and fees.`}</p><h3>Programs & levels</h3><div className="tag-row">{[...(institution.levels || []), ...(institution.courses || [])].length ? [...(institution.levels || []), ...(institution.courses || [])].map((tag) => <span className="detail-tag" key={tag}>{tag}</span>) : <span className="muted">No program details listed yet.</span>}</div></div><aside className="facts"><Fact label="Address" value={overview.address || [institution.city, institution.state].filter(Boolean).join(", ")} /><Fact label={institution.type === "school" ? "Board" : "Affiliation"} value={institution.board || institution.affiliation || "Not listed"} />{overview.establishedYear && <Fact label="Established" value={overview.establishedYear} />}{overview.phone && <Fact label="Contact" value={overview.phone} />}{overview.website && <a className="website" href={overview.website} target="_blank" rel="noreferrer">Visit website <ArrowUpRight size={14} /></a>}</aside></div>;
}

function Fact({ label, value }) { return <div><small>{label}</small><span>{value}</span></div>; }

function Fees({ fees, institutionId, token, user, paymentNotice }) {
  const [activeFee, setActiveFee] = useState("");
  const [error, setError] = useState("");

  async function startCheckout(fee) {
    setActiveFee(fee._id);
    setError("");
    try {
      const { checkoutUrl } = await api.feeCheckout(institutionId, fee._id, token);
      window.location.assign(checkoutUrl);
    } catch (requestError) {
      setError(requestError.message);
      setActiveFee("");
    }
  }

  return <div id="fees"><span className="eyebrow small">Plan with clarity</span><h2>Fees & costs</h2>{paymentNotice && <p className="payment-notice" role="status">{paymentNotice}</p>}{error && <p className="error-message" role="alert">{error}</p>}{fees.length ? <div className="table-scroll"><table className="fees-table"><thead><tr><th>Program</th><th>Year</th><th>Tuition</th><th>Other charges</th><th>Frequency</th><th>Payment</th></tr></thead><tbody>{fees.map((fee, index) => <tr key={fee._id || `${fee.program}-${index}`}><td>{fee.program || "General"}</td><td>{fee.academicYear || "—"}</td><td>{money(fee.tuition, fee.currency)}</td><td>{money(fee.otherCharges || 0, fee.currency)}</td><td>{fee.frequency || "Annual"}</td><td>{user ? <button className="pay-button" disabled={activeFee === fee._id} onClick={() => startCheckout(fee)}>{activeFee === fee._id ? "Opening…" : "Pay fees"}</button> : <Link className="pay-link" to="/profile">Sign in to pay</Link>}</td></tr>)}</tbody></table></div> : <Empty title="Fees aren’t listed yet" text="Contact the institution to confirm its latest fee schedule." />}<p className="fine-print">Payments are securely processed by Stripe. Fee schedules can change; confirm current amounts with the institution.</p></div>;
}

function Photos({ photos }) {
  return <div><span className="eyebrow small">A look around</span><h2>Campus photos</h2>{photos.length ? <div className="photo-grid">{photos.map((photo, index) => <figure key={`${photo.url}-${index}`}><img src={photo.url} alt={photo.caption || `Campus photo ${index + 1}`} loading="lazy" /><figcaption>{photo.caption || photo.category || "Campus"}</figcaption></figure>)}</div> : <Empty title="No photos added yet" text="Campus photos will appear here when the institution adds image URLs." />}</div>;
}

function Reviews({ data, user, review, setReview, submit, notice, error }) {
  return <div><span className="eyebrow small">Student voices</span><h2>Reviews</h2><div className="review-score"><Star size={18} fill="currentColor" /><strong>{Number(data.averageRating || 0).toFixed(1)}</strong><span>{data.total || 0} reviews</span></div>{data.reviews?.length ? data.reviews.map((item) => <article className="review" key={item.id}><header><b>{item.reviewer}</b><span><Star size={12} fill="currentColor" />{item.rating}</span></header><p>{item.comment || "Shared a rating without a comment."}</p></article>) : <Empty title="Be the first to share" text="Leave a thoughtful note for someone considering this institution." />}{user ? <form className="detail-form" onSubmit={submit}><h3>Write a review</h3><label>Rating<select value={review.rating} onChange={(event) => setReview({ ...review, rating: Number(event.target.value) })}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} out of 5</option>)}</select></label><label>Your review<textarea maxLength="2000" value={review.comment} onChange={(event) => setReview({ ...review, comment: event.target.value })} /></label><Feedback notice={notice} error={error} /><button className="primary-button">Post review</button></form> : <p className="muted">Sign in on your <Link to="/profile">profile page</Link> to leave a review.</p>}</div>;
}

function Apply({ institution, data, user, application, setApplication, submit, notice, error }) {
  if (data.open === false) return <Empty title="Applications are closed" text="Check with the institution for its next application window." />;
  return <div className="apply-grid"><div><span className="eyebrow small">Start your next chapter</span><h2>Apply to {institution.name}</h2><p className="long-copy">{data.instructions || "Send an application of interest to the institution and its admissions team will follow up with next steps."}</p>{data.requiredDocuments?.length > 0 && <><h3>Documents to prepare</h3><ul>{data.requiredDocuments.map((item) => <li key={item}>{item}</li>)}</ul></>}</div>{user ? <form className="detail-form" onSubmit={submit}><h3>Application of interest</h3><label>Program or grade<input required maxLength="150" value={application.program} onChange={(event) => setApplication({ ...application, program: event.target.value })} placeholder="e.g. Grade 11 or B.Sc. Computer Science" /></label><label>Academic year<input required maxLength="20" value={application.academicYear} onChange={(event) => setApplication({ ...application, academicYear: event.target.value })} /></label><label>Message to admissions<textarea maxLength="2000" value={application.message} onChange={(event) => setApplication({ ...application, message: event.target.value })} /></label><Feedback notice={notice} error={error} /><button className="primary-button">Send application <ArrowUpRight size={15} /></button></form> : <div className="state-panel"><h3>Sign in to apply</h3><p>Your application will be connected to your account.</p><Link to="/profile" className="primary-button">Open profile</Link></div>}</div>;
}

function Empty({ title, text }) { return <div className="state-panel"><h3>{title}</h3><p>{text}</p></div>; }
function Feedback({ notice, error }) { return <>{notice && <p className="success-message">{notice}</p>}{error && <p className="error-message">{error}</p>}</>; }
function money(value, currency = "INR") { if (value == null || value === "") return "—"; try { return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(value); } catch { return `${currency} ${Number(value).toLocaleString("en-IN")}`; } }