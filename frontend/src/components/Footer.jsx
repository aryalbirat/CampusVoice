import { Link } from "react-router-dom";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import Brand from "./Brand";
import { useAuth } from "../context/AuthContext";

export default function Footer() {
  const { user } = useAuth();
  return <footer className="site-footer">
    <div className="container">
      <div className="footer-layout">
        <div className="stack">
          <Brand inverted />
          <p>A student grievance and community voting prototype for Southwestern State College.</p>
        </div>
        <nav className="stack" aria-label="Footer navigation">
          <h2>CampusVoice</h2>
          <Link to="/reports">Community feed</Link>
          <Link to="/about">How it works</Link>
          {user && user.role !== "citizen" ? <Link to="/dashboard">Open dashboard</Link> : <Link to="/submit">Submit a grievance</Link>}
        </nav>
        <div className="stack">
          <h2>Access & privacy</h2>
          <Link to="/login">Log in</Link>
          <Link to="/register">Register as a student</Link>
          <Link to="/about#privacy"><ShieldCheck className="icon" /> Confidential reporting</Link>
        </div>
      </div>
      <div className="footer-bottom">
        <span>Independent academic prototype</span>
        <a href="https://github.com/anmolugale13/CivicTrack">Adapted from CivicTrack <ArrowUpRight className="icon" /></a>
      </div>
    </div>
  </footer>;
}
