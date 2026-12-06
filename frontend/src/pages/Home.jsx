import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, ClipboardList, FilePlus, LockKeyhole, MessageCircleMore,
  Route, ShieldCheck, UsersRound } from "lucide-react";
import { Link } from "react-router-dom";
import client from "../api/client";
import image from "../assets/campus-community.webp";
import { StatusBadge } from "../components/Badge";
import { EmptyState, Feedback, Loading, SectionHeading } from "../components/UI";
import { useAuth } from "../context/AuthContext";

const steps = [
  { icon: FilePlus, title: "Describe the concern", text: "Choose a category, explain what happened, and add an image if it helps." },
  { icon: Route, title: "Reach the right office", text: "CampusVoice routes the grievance and gives you a reference number." },
  { icon: ClipboardList, title: "Follow the response", text: "See the current status, read official updates, and get notified when the case moves." },
];

export default function Home() {
  const { user } = useAuth();
  const [cases, setCases] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const request = new AbortController();
    client.get("/api/complaints", { params: { sort: "community", page_size: 3 }, signal: request.signal })
      .then(({ data }) => setCases(data.items))
      .catch(() => { if (!request.signal.aborted) setError(true); });
    return () => request.abort();
  }, []);

  const workspace = user?.role === "citizen" ? "/my-reports" : "/dashboard";
  const staff = user && user.role !== "citizen";
  return <>
    <section className="campus-hero">
      <div className="container hero-grid">
        <div className="hero-content">
          <p className="hero-label"><span /> Student grievance portal</p>
          <h1>Your voice.<br />A better campus.</h1>
          <p className="hero-description">A dedicated platform for Southwestern State College students to raise concerns, participate in campus improvements, and track grievance resolutions.</p>
          <div className="row">
            {user ? <Link className="btn btn-accent" to={workspace}>Open workspace <ArrowRight className="icon" /></Link> : <>
              <Link className="btn btn-accent" to="/login">Log in <ArrowRight className="icon" /></Link>
              <Link className="btn btn-light" to="/register">Register as a student</Link>
            </>}
          </div>
        </div>
        <div className="hero-photo">
          <img src={image} width="1130" height="848" alt="Illustration of students talking outside a college building" fetchPriority="high" />
        </div>
      </div>
    </section>
    <div className="journey">
      <div className="container journey-grid">
        <Link to={staff ? workspace : "/submit"}><span className="feature-icon"><FilePlus className="icon" /></span>
          <span><strong>{staff ? "Review assigned complaints" : "Submit a grievance"}</strong><small>{staff ? "Open your operations workspace." : "Send a concern to the relevant office."}</small></span>
          <ArrowUpRight className="icon" /></Link>
        <Link to="/reports"><span className="feature-icon"><UsersRound className="icon" /></span><span><strong>Visit the community feed</strong><small>See which public issues students support.</small></span><ArrowUpRight className="icon" /></Link>
        <Link to={user && user.role !== "citizen" ? "/dashboard" : "/my-reports"}><span className="feature-icon"><ClipboardList className="icon" /></span><span><strong>Track a complaint</strong><small>Follow status changes and replies.</small></span><ArrowUpRight className="icon" /></Link>
      </div>
    </div>
    <section className="container home-process">
      <div className="stack">
        <h2>One place to follow a concern</h2>
        <p className="prose-copy">CampusVoice gives students a clear path from the first report to the department’s response.</p>
      </div>
      <ol className="process-list">{steps.map(({ icon: Icon, title, text }) =>
        <li key={title}><span className="feature-icon"><Icon className="icon" /></span><h3>{title}</h3><p>{text}</p></li>
      )}</ol>
    </section>
    <div className="home-second">
      <div className="container two-cols">
        <section className="stack privacy-card">
          <ShieldCheck className="icon" /><h2>You choose who sees it</h2>
          <p>Hide your name on a public report, or restrict the entire grievance to Student Support and administrators.</p>
          <Link to="/about#privacy" className="text-link">Understand confidentiality <ArrowRight className="icon" /></Link>
        </section>
        <section className="panel panel-pad stack">
          <SectionHeading title="Community highlights" />
          {error && <Feedback>Public complaints are temporarily unavailable.</Feedback>}
          {!cases && !error && <Loading>Loading public complaints…</Loading>}
          {cases?.length === 0 && <EmptyState title="No public complaints yet" />}
          {cases?.length > 0 && <ul className="highlight-list">{cases.map((item) =>
            <li key={item.id}><Link to={`/reports/${item.id}`}><span>{item.title}</span><StatusBadge status={item.status} /></Link></li>
          )}</ul>}
          <Link to="/reports" className="text-link"><MessageCircleMore className="icon" /> Browse public complaints <ArrowRight className="icon" /></Link>
        </section>
      </div>
    </div>
    <section className="container home-end">
      <LockKeyhole className="icon" />
      <div><h2>CampusVoice is an academic prototype</h2><p>Use synthetic reports and accounts during evaluation. Contact college staff directly for real concerns.</p></div>
    </section>
  </>;
}
