import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { ArrowUpRight, Bell, BookOpen, ChartNoAxesCombined, ClipboardList, Home, LayoutDashboard,
  LogOut, Menu, PanelLeftClose, PanelLeftOpen, Plus, Settings2, Shield, UsersRound, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import Footer from "./Footer";
import Brand from "./Brand";
import { Feedback, Loading } from "./UI";

const publicLinks = [
  { to: "/", label: "Home", icon: Home },
  { to: "/reports", label: "Community feed", icon: UsersRound },
  { to: "/about", label: "How it works", icon: BookOpen },
];
const studentLinks = [
  { to: "/my-reports", label: "Student overview", icon: LayoutDashboard },
  { to: "/submit", label: "Submit grievance", icon: Plus },
  { to: "/my-reports#complaints", label: "My complaints", icon: ClipboardList },
  { to: "/my-reports#notifications", label: "Notifications", icon: Bell },
  { to: "/reports", label: "Community feed", icon: UsersRound },
];
const dashboardLink = { to: "/dashboard", label: "Dashboard", icon: ChartNoAxesCombined };

function NavLinks({ entries, onClick, compact }) {
  const { pathname, hash } = useLocation();
  return entries.map(({ to, label, icon: Icon }) => {
    const target = pathname + hash;
    const active = to === target || (to === "/reports" && pathname.startsWith("/reports/"));
    return <NavLink to={to} key={to} end onClick={onClick} className={`nav-item${active ? " nav-active" : ""}`}
      aria-current={active ? "page" : null} aria-label={compact ? label : undefined} title={compact ? label : undefined}>
      <Icon className="icon" aria-hidden="true" /><span>{label}</span>
    </NavLink>;
  });
}

function Profile({ user }) {
  return <div className="profile">
    <span aria-hidden="true" className="profile-avatar">{user.name.trim().slice(0, 1).toUpperCase()}</span>
    <span className="profile-copy"><strong>{user.name}</strong><small>{
      user.role === "admin" ? "Administrator" : user.role === "staff" ? user.department || "Department staff" : "Student"
    }</small></span>
  </div>;
}

function MobileDrawer({ user, links, logout }) {
  const drawer = useRef(null);
  const close = () => drawer.current?.close();
  return <>
    <button type="button" className="btn btn-secondary btn-icon menu-opener" aria-label="Toggle menu" aria-haspopup="dialog"
      aria-controls="mobile-menu" onClick={() => drawer.current?.showModal()}><Menu className="icon" /></button>
    <dialog id="mobile-menu" ref={drawer} className="mobile-drawer" aria-label="CampusVoice navigation"
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
      <div className="drawer-content">
        <div className="row row-between"><Brand onClick={close} />
          <button type="button" className="btn btn-quiet btn-icon" onClick={close} aria-label="Close menu"><X className="icon" /></button>
        </div>
        {user && <Profile user={user} />}
        <nav aria-label="Mobile navigation"><NavLinks entries={links} onClick={close} /></nav>
        <div className="row">
          {user ? <button type="button" className="btn btn-secondary" onClick={() => { close(); logout(); }}><LogOut className="icon" /> Log out</button> : <>
            <Link to="/login" onClick={close} className="btn btn-secondary">Log in</Link>
            <Link to="/register" onClick={close} className="btn btn-primary">Register</Link>
          </>}
        </div>
      </div>
    </dialog>
  </>;
}

export default function Shell({ children }) {
  const { user, loading, logout } = useAuth();
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [error, setError] = useState("");
  const publicEntry = ["/", "/about", "/login", "/register"].includes(pathname);
  const workspace = user && !publicEntry;
  const home = user?.role === "citizen" ? "/my-reports" : "/dashboard";
  const links = user?.role === "citizen" ? studentLinks : [
    dashboardLink,
    ...(user?.role === "admin" ? [
      { to: "/administration", label: "Departments & staff", icon: Settings2 },
      { to: "/administration/governance", label: "Accounts & moderation", icon: Shield },
    ] : []),
    publicLinks[1],
  ];
  const title = pathname.startsWith("/reports/") ? "Complaint details" :
    links.find((entry) => entry.to === pathname)?.label || "Workspace";

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return;
    }
    const frame = window.requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView());
    return () => window.cancelAnimationFrame(frame);
  }, [pathname, hash]);

  const signOut = async () => {
    setError("");
    try {
      await logout();
      navigate("/");
    } catch {
      setError("Could not sign out. Try again.");
    }
  };

  if (loading && !publicEntry) return <main><Loading>Checking your session…</Loading></main>;

  if (!workspace) return <div className="public-shell">
    <a href="#main-content" className="skip-link">Skip to content</a>
    <header className="site-header">
      <div className="utility-bar"><div className="container"><span>Basundhara, Kathmandu</span><span>Academic prototype</span></div></div>
      <div className="container site-nav">
        <Brand />
        <nav className="site-links" aria-label="Main navigation"><NavLinks entries={publicLinks} /></nav>
        <div className="site-actions">
          {user ? <Link className="btn btn-primary" to={home}>Open workspace <ArrowUpRight className="icon" /></Link> : <>
            <Link className="btn btn-quiet" to="/login">Log in</Link>
            <Link className="btn btn-primary" to="/register">Register</Link>
          </>}
        </div>
        <MobileDrawer user={user} links={user ? [...publicLinks, links[0]] : publicLinks} logout={signOut} />
      </div>
      {error && <Feedback>{error}</Feedback>}
    </header>
    <main id="main-content" tabIndex={-1}>{children}</main>
    <Footer />
  </div>;

  return <div className={`workspace${collapsed ? " workspace-collapsed" : ""}`}>
    <a href="#main-content" className="skip-link">Skip to content</a>
    <aside className="sidebar">
      <Brand inverted compact={collapsed} />
      <nav aria-label="Workspace navigation"><NavLinks entries={links} compact={collapsed} /></nav>
      <div className="sidebar-end"><NavLinks entries={[publicLinks[2], publicLinks[0]]} compact={collapsed} />
        <small>Academic prototype</small>
      </div>
    </aside>
    <div className="workspace-body">
      <header className="workspace-header">
        <div className="row workspace-location">
          <button type="button" className="btn btn-quiet btn-icon collapse-button"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed}
            onClick={() => setCollapsed(!collapsed)}>
            {collapsed ? <PanelLeftOpen className="icon" /> : <PanelLeftClose className="icon" />}
          </button>
          <MobileDrawer user={user} links={links} logout={signOut} />
          <div className="workspace-title"><strong>{title}</strong><small>CampusVoice – SWSC</small></div>
        </div>
        <div className="row workspace-account">
          {user.role === "citizen" && <Link className="btn btn-quiet btn-icon" to="/my-reports#notifications" aria-label="View notifications"><Bell className="icon" /></Link>}
          <Profile user={user} />
          <button type="button" onClick={signOut} className="btn btn-secondary desktop-logout"><LogOut className="icon" /> Log out</button>
        </div>
      </header>
      {error && <div className="portal-page"><Feedback>{error}</Feedback></div>}
      <main id="main-content" tabIndex={-1}>{children}</main>
      <footer className="workspace-footer"><span>CampusVoice – SWSC</span><span>Academic prototype</span></footer>
    </div>
  </div>;
}
