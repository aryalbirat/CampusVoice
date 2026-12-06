import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, CalendarDays, ClipboardList, Download, FileEdit,
  LockKeyhole, MapPin, MessageSquareText, Route, ShieldAlert } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import client, { API_BASE, errorMessage } from "../api/client";
import { PriorityBadge, RestrictedBadge, StatusBadge } from "../components/Badge";
import { EmptyState, Feedback, Loading } from "../components/UI";
import { useAuth } from "../context/AuthContext";
import CommunityDiscussion from "../components/CommunityDiscussion";
import { caseDate, caseTime } from "../utils/format";

const flag = (status) => status.replaceAll("_", " ");

function ComplaintCase({ id, user }) {
  const [complaint, setComplaint] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [departmentId, setDepartmentId] = useState("");
  const [note, setNote] = useState("");
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const withdrawal = useRef(null);
  const path = `/api/complaints/${id}`;
  const pageClass = user ? "portal-page" : "public-page";
  const back = user?.role === "citizen" ? "/my-reports#complaints" : user ? "/dashboard" : "/reports";

  useEffect(() => {
    const request = new AbortController();
    client.get(path, { signal: request.signal }).then(({ data }) => setComplaint(data))
      .catch((issue) => { if (!request.signal.aborted) setError(errorMessage(issue, "Could not load this complaint.")); });
    if (user?.role === "admin") {
      client.get("/api/admin/departments", { signal: request.signal }).then(({ data }) => setDepartments(data))
        .catch((issue) => { if (!request.signal.aborted) setError(errorMessage(issue, "Could not load departments.")); });
    }
    return () => request.abort();
  }, [path, user?.role]);

  const perform = async (action) => {
    setBusy(true);
    setError("");
    try {
      setComplaint((await action()).data);
      setNote("");
      setDraft(null);
      setDepartmentId("");
      withdrawal.current?.close();
    } catch (issue) {
      setError(errorMessage(issue, "Could not save your change."));
    } finally {
      setBusy(false);
    }
  };

  if (!complaint) return <div className={pageClass}>
    {error ? <div className="panel"><EmptyState icon={ShieldAlert} title={error} description="Check the link or return to the community feed.">
      <Link to="/reports" className="btn btn-secondary">Community feed</Link>
    </EmptyState></div> : <div className="panel"><Loading>Loading complaint…</Loading></div>}
  </div>;

  const closed = ["resolved", "rejected", "withdrawn"].includes(complaint.status);
  return <div className={pageClass}>
    <Link to={back} className="text-link"><ArrowLeft className="icon" /> {user?.role === "citizen" ? "My complaints" : user ? "Dashboard" : "Community feed"}</Link>
    <header className="panel panel-pad stack detail-header">
      <div className="row row-between">
        <span className="ref">{complaint.reference_code}</span>
        <div className="row"><PriorityBadge priority={complaint.priority} /><StatusBadge status={complaint.status} />
          {complaint.is_restricted && <RestrictedBadge />}{complaint.is_overdue && <span className="badge badge-risk">Overdue</span>}
        </div>
      </div>
      <h1>{complaint.title}</h1>
      <div className="row case-meta">
        <span><CalendarDays className="icon" /><time dateTime={complaint.created_at}>{caseDate(complaint.created_at)}</time></span>
        {complaint.location_text && <span><MapPin className="icon" />{complaint.location_text}</span>}
        {complaint.updates.length > 0 && <a className="text-link" href="#case-timeline"><ClipboardList className="icon" /> View timeline</a>}
      </div>
    </header>
    <Feedback>{error}</Feedback>
    <div className="two-cols detail-grid">
      <div className="stack stack-lg">
        <section className="panel panel-pad stack">
          <h2>Complaint summary</h2>
          <div className="row case-meta">
            <span>{complaint.category?.name || "General grievance"}</span>
            <span>{complaint.is_anonymous ? "Anonymous student" : complaint.reporter_name || "Campus report"}</span>
          </div>
          <p className="case-description">{complaint.description}</p>
          {complaint.attachment_url && <a className="btn btn-secondary" href={`${API_BASE}${complaint.attachment_url}`}><Download className="icon" /> Download attachment</a>}
          {complaint.possible_duplicate_of && <Feedback tone="warning">
            <strong>Possible duplicate{complaint.duplicate_similarity != null && ` · ${complaint.duplicate_similarity}% similarity`}</strong><br />
            <Link className="text-link" to={`/reports/${complaint.possible_duplicate_of}`}>Compare complaints</Link>
          </Feedback>}
          {complaint.is_restricted && <p className="routing-inline"><LockKeyhole className="icon" /> Restricted access</p>}
          {!complaint.is_restricted && complaint.status !== "withdrawn" && <div className="vote-detail stack">
            <h3>Community voting</h3>
            <p className="small muted" aria-live="polite">{complaint.upvotes} up · {complaint.downvotes} down · Wilson score {complaint.wilson_score.toFixed(3)}</p>
            {complaint.can_vote && <div className="row">
              <button className="btn btn-secondary" disabled={busy} aria-pressed={complaint.my_vote === 1}
                onClick={() => perform(() => client.put(`${path}/vote`, { value: 1 }))}><ArrowUp className="icon" /> Upvote</button>
              <button className="btn btn-secondary" disabled={busy} aria-pressed={complaint.my_vote === -1}
                onClick={() => perform(() => client.put(`${path}/vote`, { value: -1 }))}><ArrowDown className="icon" /> Downvote</button>
              {complaint.my_vote && <button className="btn btn-quiet" disabled={busy} onClick={() => perform(() => client.delete(`${path}/vote`))}>Remove vote</button>}
            </div>}
            {!user && !closed && <Link className="text-link" to="/login">Sign in to vote on eligible complaints</Link>}
          </div>}
        </section>
        {!complaint.is_restricted && complaint.status !== "withdrawn" && <CommunityDiscussion complaint={complaint} user={user} />}
        {complaint.can_withdraw && <section className="panel panel-pad stack" aria-label="Student actions">
          <h2>Manage your complaint</h2>
          <div className="row">
            {complaint.can_edit && !draft && <button className="btn btn-secondary" onClick={() => setDraft({
              title: complaint.title, description: complaint.description, location_text: complaint.location_text ?? "",
            })}><FileEdit className="icon" /> Edit complaint</button>}
            <button className="btn btn-quiet" onClick={() => { setError(""); withdrawal.current?.showModal(); }}>Withdraw complaint</button>
          </div>
          <dialog ref={withdrawal} className="action-dialog" aria-labelledby="withdraw-heading">
            <div className="panel-pad stack">
              <h2 id="withdraw-heading">Withdraw this complaint?</h2>
              <p className="small muted">The case closes and leaves the community feed. It remains in your complaint history.</p>
              <Feedback>{error}</Feedback>
              <div className="row">
                <button className="btn btn-secondary" onClick={() => withdrawal.current?.close()}>Cancel</button>
                <button className="btn btn-danger" disabled={busy} onClick={() => perform(async () => { await client.delete(path); return client.get(path); })}>Confirm withdrawal</button>
              </div>
            </div>
          </dialog>
          {draft && <form className="stack" onSubmit={(event) => { event.preventDefault(); perform(() => client.patch(path, draft)); }}>
            <label className="field">Title<input className="control" required minLength={5} maxLength={160} value={draft.title}
              onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></label>
            <label className="field">Description<textarea className="control" required minLength={15} maxLength={2000} value={draft.description}
              onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label>
            <label className="field">Location<input className="control" maxLength={180} value={draft.location_text}
              onChange={(event) => setDraft({ ...draft, location_text: event.target.value })} /></label>
            <div className="row"><button className="btn btn-primary" disabled={busy}>Save changes</button>
              <button type="button" className="btn btn-quiet" onClick={() => setDraft(null)}>Cancel</button></div>
          </form>}
        </section>}
        {complaint.can_respond && <section className="panel panel-pad stack staff-action-panel">
          <h2>Department actions</h2>
          <label className="field">Official response or status note<textarea rows={3} className="control" maxLength={1500}
            value={note} onChange={(event) => setNote(event.target.value)} placeholder="Describe the action taken or the next step." /></label>
          <div className="row">
            <button className="btn btn-secondary" disabled={busy || !note.trim()}
              onClick={() => perform(() => client.post(`${path}/comment`, { message: note }))}><MessageSquareText className="icon" /> Add response</button>
            {complaint.allowed_statuses.map((status) => <button key={status}
              className={`btn ${status === "rejected" ? "btn-danger" : "btn-primary"}`} disabled={busy}
              onClick={() => perform(() => client.patch(`${path}/status`, { status, message: note.trim() || null }))}>Mark {flag(status)}</button>)}
          </div>
        </section>}
        {complaint.can_reassign && <section className="panel panel-pad stack"><h2>Complaint assignment</h2>
          <form className="stack" onSubmit={(event) => { event.preventDefault(); perform(() => client.patch(`${path}/assignment`, { department_id: Number(departmentId) })); }}>
            <label className="field">Reassign department<select aria-label="Reassign department" className="control" value={departmentId}
              onChange={(event) => setDepartmentId(event.target.value)}>
              <option value="">Choose a department</option>
              {departments.filter((item) => item.id !== complaint.department_id && item.handles_restricted === complaint.is_restricted)
                .map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select></label>
            <div><button className="btn btn-primary" disabled={busy || !departmentId}><Route className="icon" /> Reassign complaint</button></div>
          </form>
        </section>}
      </div>
      <aside className="stack stack-lg">
        <section className="panel panel-pad stack" aria-labelledby="case-priority">
          <h2 id="case-priority">Priority score</h2>
          <p className="priority-number">{complaint.priority_score} / 100</p>
          <progress max={100} value={complaint.priority_score} aria-label="Priority score" />
          <dl className="definition-list">
            <div><dt>Assigned to</dt><dd>{complaint.assigned_department || "Unassigned"}</dd></div>
            {complaint.resolved_at && <div><dt>Resolved on</dt><dd>{caseTime(complaint.resolved_at)}</dd></div>}
          </dl>
        </section>
        {complaint.updates.length > 0 && <section className="panel panel-pad stack" id="case-timeline" tabIndex={-1}>
          <h2>Case timeline</h2>
          <ol className="case-timeline">
            {complaint.updates.map((update) => <li key={update.id}>
              {update.new_status ? <StatusBadge status={update.new_status} /> :
                <span className="badge badge-blue"><MessageSquareText className="icon" />{update.author_name === "CampusVoice" ? "Case activity" : "Official update"}</span>}
              <time dateTime={update.created_at}>{caseTime(update.created_at)}</time>
              <strong>{update.author_name}{update.new_status && ` · ${flag(update.new_status)}`}</strong>
              <p>{update.message}</p>
            </li>)}
          </ol>
        </section>}
        {!complaint.updates.length && <div className="panel"><EmptyState icon={ClipboardList} title="Timeline access"
          description="The reporting student and authorized college staff can view official updates." /></div>}
      </aside>
    </div>
  </div>;
}

export default function ReportDetail() {
  const { id } = useParams();
  const { user, loading } = useAuth();
  return loading ? <Loading>Checking your session…</Loading> : <ComplaintCase key={`${id}:${user?.id}`} id={id} user={user} />;
}
