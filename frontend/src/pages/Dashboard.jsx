import { useEffect, useState } from "react";
import { ArrowRight, Building2, ChartNoAxesCombined, CircleCheck, ClipboardList, Clock3, Search, ShieldAlert } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import client, { errorMessage } from "../api/client";
import { PriorityBadge, RestrictedBadge, StatusBadge } from "../components/Badge";
import { EmptyState, Feedback, Loading, PageHeading, Pager, SectionHeading, Stats } from "../components/UI";
import { useAuth } from "../context/AuthContext";
import { caseDate, statusName } from "../utils/format";

const statuses = ["pending", "acknowledged", "in_progress", "resolved", "rejected", "withdrawn"];
const priorities = ["critical", "high", "medium", "low"];
const priorityColors = { critical: "var(--red)", high: "var(--orange-ink)", medium: "var(--blue)", low: "#647c9a" };
const statusColors = { pending: "#647c9a", acknowledged: "var(--blue)", in_progress: "var(--orange-ink)", resolved: "var(--green)", rejected: "var(--red)" };
const tick = { fill: "var(--muted)", fontSize: 12 };

function ChartData({ columns, rows }) {
  return <details className="chart-data"><summary>View data table</summary>
    <div className="table-scroll" tabIndex={0} role="region" aria-label="Chart data table">
      <table><thead><tr>{columns.map((column) => <th scope="col" key={column}>{column}</th>)}</tr></thead>
        <tbody>{rows.map(([first, ...values]) => <tr key={first}><th scope="row">{first}</th>
          {values.map((value, index) => <td key={columns[index + 1]}>{value}</td>)}</tr>)}</tbody>
      </table>
    </div>
  </details>;
}

function TrendChart({ analytics }) {
  const data = analytics.trend_last_14_days.map(({ date, ...rest }) => ({ ...rest, name: date.slice(5).replace("-", "/") }));
  return <section className="panel panel-pad chart-panel stack">
    <SectionHeading title="Grievance trends" detail="Filed and resolved public cases over the last 14 days (UTC)." />
    <ResponsiveContainer height={225} width="100%" minWidth={0}>
      <LineChart data={data} margin={{ top: 6, right: 8, bottom: 0, left: 0 }} accessibilityLayer>
        <CartesianGrid stroke="var(--line)" vertical={false} />
        <XAxis dataKey="name" tick={tick} minTickGap={28} tickLine={false} stroke="var(--line)" />
        <YAxis allowDecimals={false} tick={tick} width={31} tickLine={false} stroke="var(--line)" />
        <Tooltip /><Legend iconType="plainline" />
        <Line type="monotone" dataKey="filed" name="Filed" stroke="var(--blue)" strokeWidth={2.5} dot={{ r: 2 }} isAnimationActive={false} />
        <Line type="monotone" dataKey="resolved" name="Resolved" stroke="var(--orange-ink)" strokeWidth={2.5} dot={{ r: 2 }} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
    <ChartData columns={["Date (UTC)", "Filed", "Resolved"]} rows={analytics.trend_last_14_days.map(({ date, filed, resolved }) => [date, filed, resolved])} />
  </section>;
}

function Breakdown({ title, detail, entries, colored = false }) {
  const data = entries.map(([key, value]) => ({ key, value, label: statusName(key) }));
  return <section className="panel panel-pad chart-panel stack">
    <SectionHeading title={title} detail={detail} />
    {entries.every(([, value]) => value === 0) ? <EmptyState title="No public cases in this view" /> : <>
      <ResponsiveContainer height={Math.max(180, data.length * 33 + 32)} width="100%" minWidth={0}>
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 11, left: 0 }} accessibilityLayer>
          <CartesianGrid stroke="var(--line)" horizontal={false} />
          <XAxis type="number" allowDecimals={false} tick={tick} tickLine={false} stroke="var(--line)" />
          <YAxis type="category" dataKey="label" width={120} tick={({ x, y, payload }) => (
            <text x={x - 4} y={y + 4} textAnchor="end" fill="var(--muted)" fontSize="11">
              <title>{payload.value}</title>{payload.value.length > 19 ? `${payload.value.slice(0, 18)}…` : payload.value}
            </text>
          )} tickLine={false} axisLine={false} />
          <Tooltip formatter={(value) => [value, "Cases"]} />
          <Bar dataKey="value" name="Cases" maxBarSize={16} fill="var(--blue)" radius={[0, 3, 3, 0]} isAnimationActive={false}>
            {data.map(({ key }) => <Cell key={key} fill={colored ? priorityColors[key] : "var(--blue)"} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <ChartData columns={["Group", "Cases"]} rows={data.map(({ label, value }) => [label, value])} />
    </>}
  </section>;
}

function DepartmentPerformance({ analytics }) {
  const rows = Object.entries(analytics.department_performance || {}).sort((a, b) => b[1].total - a[1].total || a[0].localeCompare(b[0]));
  return <section className="panel stack">
    <div className="panel-heading"><SectionHeading title="Department performance" detail="Public cases grouped by their currently assigned office." /></div>
    {rows.length ? <div className="table-scroll" tabIndex={0} role="region" aria-label="Department performance table">
      <table className="data-table performance-table">
        <thead><tr><th scope="col">Department (total)</th><th scope="col">Resolved</th><th scope="col">Mean resolution</th></tr></thead>
        <tbody>{rows.map(([name, data]) => <tr key={name}>
          <th scope="row">{name} ({data.total})</th>
          <td>{data.resolved}</td>
          <td>{data.avg_resolution_hours == null ? "—" : `${data.avg_resolution_hours} h`}</td>
        </tr>)}</tbody>
      </table>
    </div> : <EmptyState title="No public department cases yet" />}
  </section>;
}

function StatusBreakdown({ analytics }) {
  const entries = statuses.filter((status) => analytics.by_status[status]);
  return <section className="panel panel-pad stack">
    <SectionHeading title="Status distribution" detail="Current status of public cases." />
    {entries.length > 0 ? <>
      <div className="status-distribution-bar" aria-hidden="true">
        {entries.map((status) => <span key={status} style={{ flexGrow: analytics.by_status[status], background: statusColors[status] }} />)}
      </div>
      <dl className="status-distribution">
        {entries.map((status) => <div key={status}><dt><StatusBadge status={status} /></dt><dd>{analytics.by_status[status]}</dd></div>)}
      </dl>
    </> : <EmptyState title="No public cases in this view" />}
  </section>;
}

function ActivityList() {
  const [activity, setActivity] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const request = new AbortController();
    client.get("/api/complaints/queue", { params: { sort: "activity", page_size: 5 }, signal: request.signal })
      .then(({ data }) => setActivity(data.items))
      .catch(() => { if (!request.signal.aborted) setError("Could not load recent case activity."); });
    return () => request.abort();
  }, []);
  return <section className="panel panel-pad stack">
    <SectionHeading title="Recent case activity" detail="Latest updates in your authorized queue." />
    <Feedback>{error}</Feedback>
    {!activity && !error && <Loading>Loading recent activity…</Loading>}
    {activity?.length === 0 && <EmptyState title="No activities yet" />}
    {activity?.length > 0 && <ul className="highlight-list">
      {activity.map((item) => <li key={item.id}>
        <Link to={`/reports/${item.id}`}><span>{item.title}{item.is_restricted && <><br /><RestrictedBadge /></>}</span><StatusBadge status={item.status} /></Link>
      </li>)}
    </ul>}
  </section>;
}

export default function Dashboard() {
  const { user } = useAuth();
  const admin = user.role === "admin";
  const [analytics, setAnalytics] = useState(null);
  const [analyticsError, setAnalyticsError] = useState("");
  const [queue, setQueue] = useState(null);
  const [params, setParams] = useSearchParams();
  const status = params.get("status") || "";
  const search = params.get("search") || "";
  const page = Math.max(1, Number.parseInt(params.get("page") || "1", 10) || 1);
  const requestKey = `${status}|${search}|${page}`;

  useEffect(() => {
    const request = new AbortController();
    client.get("/api/analytics", { signal: request.signal }).then(({ data }) => setAnalytics(data))
      .catch((issue) => { if (!request.signal.aborted) setAnalyticsError(errorMessage(issue, "Could not load analytics.")); });
    return () => request.abort();
  }, []);

  useEffect(() => {
    const request = new AbortController();
    client.get("/api/complaints/queue", { params: { page, status: status || undefined, search: search || undefined }, signal: request.signal })
      .then(({ data }) => setQueue({ requestKey, data }))
      .catch((issue) => { if (!request.signal.aborted) setQueue({ requestKey, error: errorMessage(issue, "Could not load the queue.") }); });
    return () => request.abort();
  }, [status, search, page, requestKey]);

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    setParams(next);
  };
  const current = queue?.requestKey === requestKey ? queue : null;
  const data = current?.data;
  const queuePanel = <section className="panel operations-queue" id="case-queue">
    <div className="panel-heading stack">
      <SectionHeading title="Case queue" detail={data ? `${data.total} assigned cases match this view.` : "Review cases by status, title or reference."} />
      <div className="row queue-filters">
        <form className="search-row" key={search} onSubmit={(event) => {
          event.preventDefault();
          setFilter("search", new FormData(event.currentTarget).get("search").trim());
        }}>
          <label className="search-control"><Search className="icon" /><input className="control" aria-label="Search assigned complaints"
            name="search" type="search" maxLength={180} defaultValue={search} placeholder="Search cases" /></label>
          <button className="btn btn-secondary">Search</button>
        </form>
        <select className="control" aria-label="Queue status" value={status} onChange={(event) => setFilter("status", event.target.value)}>
          <option value="">All statuses</option>{statuses.map((value) => <option key={value} value={value}>{statusName(value)}</option>)}
        </select>
      </div>
    </div>
    {!current && <Loading>Loading the case queue…</Loading>}
    <Feedback>{current?.error}</Feedback>
    {data?.items.length === 0 && <EmptyState title="No cases match this view"
      description="Change your search or status filter to see more cases.">
      {(status || search) && <Link className="btn btn-secondary" to="/dashboard#case-queue">Clear filters</Link>}
    </EmptyState>}
    {data?.items.length > 0 && <div className="table-scroll queue-table-scroll" tabIndex={0} role="region" aria-label="Complaint queue table">
      <table className="data-table queue-table">
        <thead><tr><th scope="col">Complaint</th><th scope="col">Department</th><th scope="col">Priority</th><th scope="col">Status</th><th scope="col">Filed</th><th scope="col">Action</th></tr></thead>
        <tbody>{data.items.map((item) => <tr key={item.id}>
          <th scope="row"><strong>{item.title}</strong><span className="ref">{item.reference_code}</span>
            {item.is_restricted && <RestrictedBadge />}
          </th>
          <td>{item.assigned_department || "Unassigned"}</td>
          <td><PriorityBadge priority={item.priority} />{item.is_overdue && <span className="badge badge-risk">Overdue</span>}</td>
          <td><StatusBadge status={item.status} /></td>
          <td><time dateTime={item.created_at}>{caseDate(item.created_at)}</time></td>
          <td><Link to={`/reports/${item.id}`} className="text-link" aria-label={`Review ${item.title}`}>Review <ArrowRight className="icon" /></Link></td>
        </tr>)}</tbody>
      </table>
    </div>}
    {data && (page > 1 || data.total > 20) && <div className="panel-pad">
      <Pager label="Queue pages" page={page} lastPage={Math.ceil(data.total / 20)} onChange={(value) => setFilter("page", value)} />
    </div>}
  </section>;

  const priorityEntries = priorities.map((priority) => [priority, analytics?.by_priority[priority] || 0]);
  const time = analytics?.avg_resolution_hours;
  return <div className="portal-page">
    <section className={`operations-header ${admin ? "admin-header" : "staff-header"}`}>
      <PageHeading title={admin ? "Administrator dashboard" : "Department dashboard"}
        context={admin ? "Southwestern State College" : user.department || "No department assigned"}
        description={admin ? "Monitor public grievance trends and manage college-wide assignments." : "Triage assigned cases, coordinate responses, and track overdue complaints."}>
        {admin ? <Link className="btn btn-accent" to="/administration"><Building2 className="icon" /> Manage departments and staff</Link>
          : <Link className="btn btn-primary" to="/dashboard?status=pending#case-queue"><ClipboardList className="icon" /> Review new complaints</Link>}
      </PageHeading>
    </section>
    <Feedback>{analyticsError}</Feedback>
    {analytics ? <Stats label={admin ? "College-wide public statistics" : "Department public statistics"} items={[
      { title: admin ? "Public complaints" : "Public cases assigned", value: analytics.total_complaints, icon: ClipboardList },
      { title: admin ? "Resolved" : "Awaiting acknowledgment", value: admin ? analytics.resolved : analytics.pending, icon: CircleCheck },
      { title: "Average resolution", value: time == null ? "—" : `${time} h`, icon: Clock3 },
      { title: "Overdue open cases", value: analytics.sla_breaches, hint: "Public cases only", icon: ShieldAlert },
    ]} /> : !analyticsError && <div className="panel"><Loading>Loading analytics…</Loading></div>}
    {!admin && queuePanel}
    {analytics && <>
      <div className="two-cols dashboard-grid"><TrendChart analytics={analytics} />
        <Breakdown title="Priority distribution" detail="Public cases by assigned priority." entries={priorityEntries} colored />
      </div>
      {admin && <div className="two-cols dashboard-grid">
        <DepartmentPerformance analytics={analytics} />
        <Breakdown title="Category distribution" detail="Public cases by grievance category." entries={Object.entries(analytics.by_category)} />
      </div>}
      {!admin && <p className="small muted">Charts and service-level figures cover public cases. Your queue includes any restricted cases you are authorized to handle.</p>}
      {!admin && <StatusBreakdown analytics={analytics} />}
    </>}
    {admin && <div className="stack stack-lg">
      <div className="two-cols dashboard-grid">
        <ActivityList />
        {analytics && <StatusBreakdown analytics={analytics} />}
      </div>
      <div className="panel panel-pad row row-between moderation-strip">
        <div className="row"><span className="feature-icon"><ChartNoAxesCombined className="icon" /></span>
          <div><h2>Case review</h2><p className="small muted">Review, respond to, reassign, or reject pending complaints.</p></div></div>
        <div className="row">
          <Link className="btn btn-secondary" to="/dashboard?status=pending#case-queue">Review pending complaints <ArrowRight className="icon" /></Link>
          <Link className="btn btn-secondary" to="/administration/governance">Manage student access</Link>
          <Link className="btn btn-secondary" to="/administration/governance?view=comments">Moderate comments</Link>
        </div>
      </div>
      {queuePanel}
    </div>}
  </div>;
}
