import { useEffect, useState } from "react";
import { Activity, ArrowRight, Bell, Building2, CircleCheck, ClipboardList, Clock3, Plus, UsersRound } from "lucide-react";
import { Link } from "react-router-dom";
import client, { errorMessage } from "../api/client";
import { PriorityBadge, RestrictedBadge, StatusBadge } from "../components/Badge";
import { EmptyState, Feedback, Loading, Pager, SectionHeading, Stats } from "../components/UI";
import { useAuth } from "../context/AuthContext";
import { caseDate, caseTime } from "../utils/format";
import StudyProfile from "../components/StudyProfile";

export default function MyReports() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [notifications, setNotifications] = useState(null);
  const [notificationPage, setNotificationPage] = useState(1);
  const [highlights, setHighlights] = useState([]);
  const [error, setError] = useState("");
  const [notificationError, setNotificationError] = useState("");
  const study = user.study_profile;
  const studyLine = [study?.programme, study?.semester && `Semester ${study.semester}`,
    study?.academic_year && `Year ${study.academic_year}`].filter(Boolean).join(" · ");

  useEffect(() => {
    const request = new AbortController();
    client.get("/api/complaints/mine", { params: { page }, signal: request.signal })
      .then(({ data }) => setData(data))
      .catch((issue) => { if (!request.signal.aborted) setError(errorMessage(issue, "Could not load your complaints.")); });
    return () => request.abort();
  }, [page]);

  useEffect(() => {
    const request = new AbortController();
    client.get("/api/notifications", { params: { page: notificationPage }, signal: request.signal })
      .then(({ data }) => setNotifications(data))
      .catch((issue) => { if (!request.signal.aborted) setNotificationError(errorMessage(issue, "Could not load notifications.")); });
    return () => request.abort();
  }, [notificationPage]);

  useEffect(() => {
    const request = new AbortController();
    client.get("/api/complaints", { params: { sort: "community", page_size: 6 }, signal: request.signal })
      .then(({ data }) => setHighlights(data.items))
      .catch(() => { if (!request.signal.aborted) setHighlights([]); });
    return () => request.abort();
  }, []);

  const markRead = async (id) => {
    try {
      const { data } = await client.patch(`/api/notifications/${id}`);
      setNotifications((items) => items.map((item) => item.id === id ? data : item));
    } catch (issue) {
      setNotificationError(errorMessage(issue, "Could not mark the notification as read."));
    }
  };

  const status = data?.status_totals ?? {};
  const resolved = status.resolved || 0;
  const open = (status.pending || 0) + (status.acknowledged || 0) + (status.in_progress || 0);
  const departments = [...new Set(data?.items.map((item) => item.assigned_department).filter(Boolean))];
  const campusCases = highlights.filter((item) => !data?.items.some((mine) => mine.id === item.id)).slice(0, 3);
  const unread = notifications?.filter((item) => !item.read_at).length || 0;

  return <div className="portal-page">
    <header className="student-banner">
      <div className="stack">
        <p className="context-label">Student workspace{studyLine && ` · ${studyLine}`}</p>
        <h1>Welcome, {user.name.trim().split(/\s+/)[0]}</h1>
        <p>File a campus grievance and follow your department’s response.</p>
        <div className="row">
          <Link className="btn btn-accent" to="/submit"><Plus className="icon" /> Submit grievance</Link>
          <Link className="btn btn-light" to="/reports"><UsersRound className="icon" /> Community feed</Link>
        </div>
      </div>
      <a href="#complaints" className="student-banner-link"><ClipboardList className="icon" /><span>Jump to case history</span><ArrowRight className="icon" /></a>
    </header>
    <Feedback>{error}</Feedback>
    {data ? <Stats label="Your complaint statistics" items={[
      { title: "Complaints filed", value: data.total, icon: ClipboardList },
      { title: "Open cases", value: open, icon: Activity },
      { title: "Awaiting acknowledgment", value: status.pending || 0, icon: Clock3 },
      { title: "Resolved", value: resolved, icon: CircleCheck },
    ]} /> : !error && <div className="panel"><Loading>Loading your complaints…</Loading></div>}
    <div className="two-cols student-grid">
      <div className="stack stack-lg">
        <section className="panel" id="complaints" aria-label="Filed complaints">
          <div className="panel-heading"><SectionHeading title="My complaints" detail="Recent activity and grievance status." /></div>
          {data?.total === 0 && <EmptyState title="You haven’t filed any complaints yet" description="Once you submit a grievance, you can track the reference and updates here.">
            <Link className="btn btn-primary" to="/submit">File a complaint</Link>
          </EmptyState>}
          {data?.items.length > 0 && <ul className="personal-cases">
            {data.items.map((item) => <li key={item.id}>
              <Link to={`/reports/${item.id}`}>
                <span className="feature-icon"><ClipboardList className="icon" /></span>
                <div className="personal-case-text">
                  <span className="ref">{item.reference_code}</span>
                  <strong>{item.title}</strong>
                  <span className="case-meta"><Building2 className="icon" /> {item.assigned_department || "Unassigned"} <span aria-hidden="true">·</span> {caseDate(item.created_at)}</span>
                </div>
                <div className="row personal-case-badges">
                  <PriorityBadge priority={item.priority} /><StatusBadge status={item.status} />{item.is_restricted && <RestrictedBadge />}
                </div>
                <ArrowRight className="icon personal-arrow" />
              </Link>
            </li>)}
          </ul>}
          {data && (page > 1 || data.total > 20) && <div className="panel-pad"><Pager page={page} lastPage={Math.ceil(data.total / 20)}
            onChange={setPage} label="My complaint pages" /></div>}
        </section>
      </div>
      <aside className="stack stack-lg">
        <section className="panel panel-pad stack" aria-label="Complaint resolution progress">
          <SectionHeading title="Resolution progress" detail="Based on the complaints filed by your account." />
          {data ? <div className="stack">
            <div className="row row-between small"><strong>{resolved} of {data.total} resolved</strong><span>{data.total ? Math.round(resolved * 100 / data.total) : 0}%</span></div>
            <progress max={data.total || 1} value={resolved} aria-label="Resolved complaints" />
            {departments.length > 0 && <div className="row"><span className="small muted">Offices on this page</span>
              {departments.map((name) => <span className="badge badge-blue" key={name}><Building2 className="icon" />{name}</span>)}
            </div>}
          </div> : <p className="small muted">Progress appears once complaints load.</p>}
        </section>
        <section className="panel" id="notifications">
          <div className="panel-heading"><SectionHeading title="Notifications">
            {unread > 0 && <span className="badge badge-blue">{unread} unread here</span>}
          </SectionHeading></div>
          <Feedback>{notificationError}</Feedback>
          {!notifications && !notificationError && <Loading>Loading notifications…</Loading>}
          {notifications?.length === 0 && <EmptyState icon={Bell} title="You’re up to date" description="Official replies and complaint status changes appear here." />}
          {notifications?.length > 0 && <ul className="notification-list">
            {notifications.map((item) => <li key={item.id} className={item.read_at ? "" : "notification-unread"}>
              <Bell className="icon" aria-hidden="true" />
              <Link to={`/reports/${item.complaint_id}`}>{item.message}</Link>
              <time dateTime={item.created_at}>{caseTime(item.created_at)}</time>
              {!item.read_at && <button className="btn btn-quiet" type="button" onClick={() => markRead(item.id)}>Mark as read</button>}
            </li>)}
          </ul>}
          {notifications && (notificationPage > 1 || notifications.length === 20) && <div className="panel-pad">
            <Pager page={notificationPage} lastPage={notifications.length < 20 ? notificationPage : Infinity}
              onChange={setNotificationPage} label="Notification pages" />
          </div>}
        </section>
        <section className="panel panel-pad stack">
          <SectionHeading title="Community highlights" />
          {campusCases.length > 0 ? <ul className="highlight-list">{campusCases.map((item) =>
            <li key={item.id}><Link to={`/reports/${item.id}`}><span>{item.title}</span><span className="small muted">{item.upvotes} up</span></Link></li>
          )}</ul> : <p className="small muted">Visit the public feed to see reports from other students.</p>}
          <Link to="/reports" className="text-link">Browse the community <ArrowRight className="icon" /></Link>
        </section>
        <StudyProfile />
      </aside>
    </div>
  </div>;
}
