import { useState } from "react";
import { ArrowRight, GraduationCap, LogOut, UserRound } from "lucide-react";
import { api } from "../api.js";

export default function ProfilePage({ user, onAuthenticated, onLogout }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ fullName: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault(); setLoading(true); setError("");
    try {
      const session = mode === "register" ? await api.register(form) : await api.login({ email: form.email, password: form.password });
      onAuthenticated(session);
    } catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }

  return <div className="page-width profile-page"><div className="profile-layout"><section className="profile-banner"><span className="eyebrow"><i />Your path, in one place</span><h1>{user ? `Welcome back, ${user.fullName.split(" ")[0]}.` : "A little closer to what’s next."}</h1><p>Keep your school and college search connected. Share reviews, send applications, and keep moving forward.</p><span className="banner-illustration"><GraduationCap size={78} strokeWidth={1.2} /></span></section><section className="profile-content">{user ? <><span className="eyebrow small">Your Pathfinder account</span><h2>Your profile</h2><div className="user-card"><span className="user-icon"><UserRound size={23} /></span><div><b>{user.fullName}</b><span>{user.email}</span></div></div><p className="muted">You’re signed in and can submit institution reviews and applications.</p><button className="secondary-button" onClick={onLogout}><LogOut size={15} />Sign out</button></> : <><span className="eyebrow small">Welcome to Pathfinder</span><h2>{mode === "login" ? "Sign in to your account" : "Create your account"}</h2><p className="muted">{mode === "login" ? "Pick up where your search left off." : "Start organizing the places you’re considering."}</p><div className="auth-tabs"><button className={mode === "login" ? "selected" : ""} onClick={() => { setMode("login"); setError(""); }}>Sign in</button><button className={mode === "register" ? "selected" : ""} onClick={() => { setMode("register"); setError(""); }}>Register</button></div><form className="detail-form auth-form" onSubmit={submit}>{mode === "register" && <label>Full name<input required maxLength="100" autoComplete="name" value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} /></label>}<label>Email address<input type="email" required autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label><label>Password<input type="password" required minLength="8" autoComplete={mode === "login" ? "current-password" : "new-password"} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label>{error && <p className="error-message">{error}</p>}<button className="primary-button" disabled={loading}>{loading ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}<ArrowRight size={15} /></button></form><p className="form-caption">Your password is sent to the backend, where it is securely hashed before storage.</p></>}</section></div></div>;
}