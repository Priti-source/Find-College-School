import { useEffect, useState } from "react";
import { Check, Plus, School, Trash2, University } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../api.js";

const initialForm = {
  name: "",
  type: "school",
  city: "",
  state: "",
  board: "",
  affiliation: "",
  levels: "",
  courses: "",
  description: "",
  address: "",
  phone: "",
  website: "",
  feeProgram: "",
  academicYear: "",
  tuition: "",
  otherCharges: "",
  frequency: "annual",
  feeNotes: "",
};

function parseList(value) {
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

export default function AdminDashboard({ token }) {
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(null);
  const [institutions, setInstitutions] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [deletingId, setDeletingId] = useState("");
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    api.search({ limit: 100 })
      .then((result) => setInstitutions(result.results || []))
      .catch((requestError) => setDeleteError(requestError.message))
      .finally(() => setListLoading(false));
  }, []);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    const hasFee = Boolean(form.feeProgram.trim() || form.tuition !== "" || form.otherCharges !== "");
    if (hasFee && (!form.feeProgram.trim() || form.tuition === "")) {
      setError("Enter both a fee program and its tuition amount, or leave the fee fields empty.");
      return;
    }
    setLoading(true);
    setError("");
    setCreated(null);

    const institution = {
      name: form.name.trim(),
      type: form.type,
      city: form.city.trim(),
      state: form.state.trim(),
      levels: parseList(form.levels),
      courses: parseList(form.courses),
      overview: {
        description: form.description.trim(),
        address: form.address.trim(),
        phone: form.phone.trim(),
        website: form.website.trim(),
      },
      fees: hasFee ? [{
        program: form.feeProgram.trim(),
        academicYear: form.academicYear.trim(),
        tuition: Number(form.tuition),
        otherCharges: Number(form.otherCharges || 0),
        currency: "INR",
        frequency: form.frequency,
        notes: form.feeNotes.trim(),
      }] : [],
      ...(form.type === "school" ? { board: form.board.trim() } : { affiliation: form.affiliation.trim() }),
    };

    try {
      const result = await api.createInstitution(institution, token);
      setCreated(result.institution);
      setInstitutions((current) => [...current, result.institution].sort((a, b) => a.name.localeCompare(b.name)));
      setForm(initialForm);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  async function removeInstitution(institution) {
    const confirmed = window.confirm(`Remove ${institution.name} from the public directory? Existing payment and application history will be retained.`);
    if (!confirmed) return;

    setDeletingId(institution._id);
    setDeleteError("");
    try {
      await api.deleteInstitution(institution._id, token);
      setInstitutions((current) => current.filter((item) => item._id !== institution._id));
    } catch (requestError) {
      setDeleteError(requestError.message);
    } finally {
      setDeletingId("");
    }
  }

  const school = form.type === "school";

  return (
    <div className="page-width admin-page">
      <header className="admin-heading">
        <div className="admin-icon"><School size={21} /></div>
        <div><span className="eyebrow small">Directory management</span><h1>Add an institution</h1><p>Create a school or college listing for the Pathfinder directory.</p></div>
      </header>

      <form className="admin-form" onSubmit={submit}>
        <fieldset className="admin-type-picker">
          <legend>Institution type</legend>
          <button type="button" className={school ? "admin-type selected" : "admin-type"} onClick={() => update("type", "school")}><School size={17} />School</button>
          <button type="button" className={!school ? "admin-type selected" : "admin-type"} onClick={() => update("type", "college")}><University size={17} />College</button>
        </fieldset>

        <div className="admin-fields">
          <Field label="Institution name" required><input required maxLength="160" value={form.name} onChange={(event) => update("name", event.target.value)} placeholder={school ? "e.g. Sunrise Public School" : "e.g. City College of Arts"} /></Field>
          <Field label="City" required><input required maxLength="100" value={form.city} onChange={(event) => update("city", event.target.value)} /></Field>
          <Field label="State" required><input required maxLength="100" value={form.state} onChange={(event) => update("state", event.target.value)} /></Field>
          <Field label={school ? "School board" : "University affiliation"}><input value={school ? form.board : form.affiliation} onChange={(event) => update(school ? "board" : "affiliation", event.target.value)} placeholder={school ? "CBSE, ICSE, State board…" : "Affiliated university"} /></Field>
          <Field label="Levels" hint="Separate entries with commas"><input value={form.levels} onChange={(event) => update("levels", event.target.value)} placeholder="Primary, Secondary" /></Field>
          <Field label="Courses or programs" hint="Separate entries with commas"><input value={form.courses} onChange={(event) => update("courses", event.target.value)} placeholder="Science, Commerce, Arts" /></Field>
          <Field label="Address"><input value={form.address} onChange={(event) => update("address", event.target.value)} /></Field>
          <Field label="Contact number"><input type="tel" value={form.phone} onChange={(event) => update("phone", event.target.value)} /></Field>
          <Field label="Website"><input type="url" value={form.website} onChange={(event) => update("website", event.target.value)} placeholder="https://" /></Field>
          <Field label="Overview" className="wide"><textarea maxLength="5000" value={form.description} onChange={(event) => update("description", event.target.value)} rows="4" /></Field>
        </div>

        <fieldset className="admin-fees">
          <legend>Fees <span>(optional, INR)</span></legend>
          <div className="admin-fields">
            <Field label="Program or grade"><input value={form.feeProgram} onChange={(event) => update("feeProgram", event.target.value)} placeholder="e.g. Annual tuition" /></Field>
            <Field label="Academic year"><input value={form.academicYear} onChange={(event) => update("academicYear", event.target.value)} placeholder="2026-2027" /></Field>
            <Field label="Tuition amount"><input type="number" min="0" step="1" value={form.tuition} onChange={(event) => update("tuition", event.target.value)} placeholder="0" /></Field>
            <Field label="Other charges"><input type="number" min="0" step="1" value={form.otherCharges} onChange={(event) => update("otherCharges", event.target.value)} placeholder="0" /></Field>
            <Field label="Billing frequency"><select value={form.frequency} onChange={(event) => update("frequency", event.target.value)}><option value="annual">Annual</option><option value="semester">Semester</option><option value="monthly">Monthly</option><option value="one-time">One-time</option><option value="other">Other</option></select></Field>
            <Field label="Fee notes"><input value={form.feeNotes} onChange={(event) => update("feeNotes", event.target.value)} placeholder="Optional details" /></Field>
          </div>
        </fieldset>

        {error && <p className="error-message" role="alert">{error}</p>}
        {created && <p className="admin-success" role="status"><Check size={16} />{created.name} was added. <Link to={`/institutions/${created._id}`}>View listing</Link></p>}
        <div className="admin-actions"><span>New listings appear in the Schools or Colleges directory.</span><button className="primary-button" disabled={loading}><Plus size={16} />{loading ? "Adding…" : `Add ${school ? "school" : "college"}`}</button></div>
      </form>

      <section className="admin-listings">
        <header><div><span className="eyebrow small">Manage directory</span><h2>Current institutions</h2></div><span>{institutions.length} listings</span></header>
        {deleteError && <p className="error-message" role="alert">{deleteError}</p>}
        {listLoading ? <p className="muted">Loading institutions…</p> : institutions.length === 0 ? <p className="muted">No institutions have been added yet.</p> : institutions.map((institution) => (
          <article className="admin-listing" key={institution._id}>
            <div><span className="admin-listing-type">{institution.type}</span><strong>{institution.name}</strong><small>{[institution.city, institution.state].filter(Boolean).join(", ")} · {institution.fees?.length || 0} fee records</small></div>
            <button type="button" className="admin-delete" disabled={deletingId === institution._id} aria-label={`Remove ${institution.name}`} title={`Remove ${institution.name}`} onClick={() => removeInstitution(institution)}><Trash2 size={16} />{deletingId === institution._id ? "Removing…" : "Remove"}</button>
          </article>
        ))}
      </section>
    </div>
  );
}

function Field({ label, required, hint, className = "", children }) {
  return <label className={`admin-field ${className}`}><span>{label}{required && <b> *</b>}</span>{children}{hint && <small>{hint}</small>}</label>;
}