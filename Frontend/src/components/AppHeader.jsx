import { useState } from "react";
import { Compass, Menu, UserRound, X } from "lucide-react";
import { Link, NavLink } from "react-router-dom";

export default function AppHeader({ user }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <header className="site-header">
      <Link to="/" className="brand" onClick={close}><span className="brand-mark"><Compass size={18} /></span>pathfinder<span className="coral">.</span></Link>
      <nav className={open ? "main-nav open" : "main-nav"}>
        <NavLink to="/" end onClick={close}>Discover</NavLink>
        <NavLink to="/schools" onClick={close}>Schools</NavLink>
        <NavLink to="/colleges" onClick={close}>Colleges</NavLink>
        {user?.role === "admin" && <NavLink to="/admin" onClick={close}>Admin</NavLink>}
      </nav>
      <div className="header-tools">
        <Link to="/profile" className="profile-nav"><span className="avatar"><UserRound size={15} /></span>{user?.fullName?.split(" ")[0] || "Your profile"}</Link>
        <button className="icon-button menu-button" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>{open ? <X size={19} /> : <Menu size={19} />}</button>
      </div>
    </header>
  );
}