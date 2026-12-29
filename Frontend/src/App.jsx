import { useState } from "react";
import { MapPin, Phone } from "lucide-react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AppHeader from "./components/AppHeader.jsx";
import HomePage from "./components/HomePage.jsx";
import InstitutionListPage from "./components/InstitutionListPage.jsx";
import InstitutionPage from "./components/InstitutionPage.jsx";
import ProfilePage from "./components/ProfilePage.jsx";
import AdminDashboard from "./components/AdminDashboard.jsx";
import "./App.css";

function readUser() {
  try {
    return JSON.parse(localStorage.getItem("pathfinder-user")) || null;
  } catch {
    return null;
  }
}

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("pathfinder-token"));
  const [user, setUser] = useState(readUser);

  function signIn(session) {
    localStorage.setItem("pathfinder-token", session.token);
    localStorage.setItem("pathfinder-user", JSON.stringify(session.user));
    setToken(session.token);
    setUser(session.user);
  }

  function signOut() {
    localStorage.removeItem("pathfinder-token");
    localStorage.removeItem("pathfinder-user");
    setToken(null);
    setUser(null);
  }

  return (
    <BrowserRouter>
      <div className="app-shell">
        <AppHeader user={user} />
        <main>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/schools" element={<InstitutionListPage type="school" />} />
            <Route path="/colleges" element={<InstitutionListPage type="college" />} />
            <Route path="/institutions/:id" element={<InstitutionPage token={token} user={user} />} />
            <Route path="/profile" element={<ProfilePage user={user} onAuthenticated={signIn} onLogout={signOut} />} />
            <Route path="/admin" element={user?.role === "admin" ? <AdminDashboard token={token} /> : <Navigate to="/profile" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <footer className="site-footer">
          <div className="footer-brand"><b>pathfinder<span>.</span></b><p>Find a place to become.</p></div>
          <div className="footer-contact">
            <span className="footer-heading">Contact</span>
            <a href="tel:+919336435185"><Phone size={15} />+91 93364 35185</a>
            <address><MapPin size={15} />Navghar Road, Bhayandar (East), Thane, Mumbai</address>
          </div>
          <span className="footer-copyright">Schools & colleges across India<br />© 2026 Pathfinder</span>
        </footer>
      </div>
    </BrowserRouter>
  );
}