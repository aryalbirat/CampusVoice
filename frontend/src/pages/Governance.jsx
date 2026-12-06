import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Eye, EyeOff, MessageCircleMore, Search, Shield, UserRound } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import client, { errorMessage } from "../api/client";
import { EmptyState, Feedback, Loading, PageHeading, Pager, SectionHeading } from "../components/UI";
import { caseTime } from "../utils/format";

const PAGE_SIZE = 20;

export default function Governance() {
  const [params, setParams] = useSearchParams();
  const [result, setResult] = useState(null);
  const [revision, setRevision] = useState(0);
  const [action, setAction] = useState(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({});
  const dialog = useRef(null);
  const isModeration = params.get("view") === "comments";
  const search = params.get("search") || "";
  const commentState = params.get("state") === "hidden" ? "hidden" : "published";
  const page = Math.max(1, Number.parseInt(params.get("page") || "1", 10) || 1);
  const query = params.toString();

  useEffect(() => {
    const request = new AbortController();
    const endpoint = isModeration ? "/api/admin/comments" : "/api/admin/students";
    const filters = isModeration ? { page, state: commentState } : { page, search: search || undefined };
    client.get(endpoint, { params: filters, signal: request.signal })
      .then(({ data }) => setResult({ query, data }))
      .catch((issue) => { if (!request.signal.aborted) setResult({ query, error: errorMessage(issue, "Could not load this view.") }); });
    return () => request.abort();
  }, [isModeration, query, page, search, commentState, revision]);

  const changeFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, String(value));
    else next.delete(key);
    if (key !== "page") next.delete("page");
    setFeedback({});
    setParams(next);
  };

  const ask = (record, mode) => {
    setFeedback({});
    setAction({ record, mode });
    dialog.current?.showModal();
  };

  const save = async () => {
    const { mode, record } = action;
    setBusy(true);
    setFeedback({});
    try {
      if (mode === "comment") {
        await client.patch(`/api/admin/comments/${record.id}`, { hidden: !record.hidden });
        setFeedback({ success: record.hidden ? "Comment restored." : "Comment hidden." });
      } else {
        await client.patch(`/api/admin/students/${record.id}/access`, { is_active: !record.is_active });
        setFeedback({ success: record.is_active ? "Student access suspended." : "Student access restored." });
      }
      dialog.current?.close();
      const updatedTotal = (result?.data?.total || 0) - 1;
      if (mode === "comment" && page > 1 && updatedTotal <= (page - 1) * PAGE_SIZE) {
        const next = new URLSearchParams(params);
        next.set("page", String(page - 1));
        setParams(next);
      }
      setRevision((value) => value + 1);
    } catch (issue) {
      setFeedback({ error: errorMessage(issue, "Could not save the change.") });
    } finally {
      setBusy(false);
    }
  };

  const current = result?.query === query ? result : null;
  const data = current?.data;
  const commentDialog = action?.mode === "comment";
  const restricting = commentDialog ? !action?.record.hidden : action?.record.is_active;
  const actionName = commentDialog ? (restricting ? "Hide comment" : "Restore comment")
    : (restricting ? "Suspend access" : "Restore access");

  return <div className="portal-page">
    <Link to="/dashboard" className="text-link"><ArrowLeft className="icon" /> Back to dashboard</Link>
    <PageHeading title="Accounts and moderation"
      description="Manage student access and review comments published in the community feed." />
    <nav className="row governance-nav" aria-label="Administration views">
      <Link to="?view=students" className={`btn ${isModeration ? "btn-secondary" : "btn-primary"}`}
        aria-current={isModeration ? undefined : "page"} onClick={() => setFeedback({})}><UserRound className="icon" /> Students</Link>
      <Link to="?view=comments" className={`btn ${isModeration ? "btn-primary" : "btn-secondary"}`}
        aria-current={isModeration ? "page" : undefined} onClick={() => setFeedback({})}><MessageCircleMore className="icon" /> Community comments</Link>
    </nav>
    <Feedback tone="success">{feedback.success}</Feedback>
    <section className="panel stack">
      <div className="panel-heading stack">
        <SectionHeading title={isModeration ? "Comment moderation" : "Student accounts"}
          detail={isModeration ? "Hide or restore community comments. Official department responses stay in the case timeline."
            : "Suspending a student ends their current sessions and keeps their case history."} />
        {isModeration ?
          <label className="field governance-filter">Visibility<select className="control" value={commentState}
            onChange={(event) => changeFilter("state", event.target.value)}>
            <option value="published">Published</option><option value="hidden">Hidden</option>
          </select></label> :
          <form className="search-row governance-search" key={search} onSubmit={(event) => {
            event.preventDefault();
            changeFilter("search", new FormData(event.currentTarget).get("search").trim());
          }}>
            <label className="search-control"><Search className="icon" /><input className="control" aria-label="Search student accounts"
              name="search" type="search" defaultValue={search} maxLength={180} placeholder="Search by student name or email" /></label>
            <button className="btn btn-secondary">Search</button>
          </form>}
      </div>
      {!current && <Loading>{isModeration ? "Loading moderation queue…" : "Loading student accounts…"}</Loading>}
      <Feedback>{current?.error}</Feedback>
      {data?.items.length === 0 && <EmptyState title={isModeration ? `No ${commentState} comments` : "No matching student accounts"} />}
      {data?.items.length > 0 && (isModeration ? <ul className="public-comments moderation-comments">
        {data.items.map((comment) => <li key={comment.id}>
          <div className="row row-between">
            <Link className="text-link wrap-text" to={`/reports/${comment.complaint_id}#discussion`}>{comment.complaint_title}</Link>
            <span className="ref">{comment.reference_code}</span>
          </div>
          <div className="row"><strong className="wrap-text">{comment.display_name}</strong>
            <time className="small muted" dateTime={comment.created_at}>{caseTime(comment.created_at)}</time>
          </div>
          <p className="case-description">{comment.message}</p>
          <div className="row row-between">
            {comment.moderated_at && <small className="muted">Last reviewed {caseTime(comment.moderated_at)}</small>}
            <button type="button" className={`btn ${comment.hidden ? "btn-secondary" : "btn-danger"}`} onClick={() => ask(comment, "comment")}>
              {comment.hidden ? <><Eye className="icon" /> Restore comment</> : <><EyeOff className="icon" /> Hide comment</>}
            </button>
          </div>
        </li>)}
      </ul> : <div className="table-scroll" tabIndex={0} role="region" aria-label="Student account table">
        <table className="data-table student-access-table">
          <thead><tr><th scope="col">Student</th><th scope="col">Access</th><th scope="col">Action</th></tr></thead>
          <tbody>{data.items.map((record) => <tr key={record.id}>
            <th scope="row"><strong>{record.name}</strong><span className="small muted">{record.email}</span></th>
            <td><span className={`badge ${record.is_active ? "badge-good" : "badge-risk"}`}>{record.is_active ? "Active" : "Suspended"}</span></td>
            <td><button type="button" className={`btn ${record.is_active ? "btn-danger" : "btn-secondary"}`}
              onClick={() => ask(record, "student")}><Shield className="icon" />{record.is_active ? "Suspend access" : "Restore access"}</button></td>
          </tr>)}</tbody>
        </table>
      </div>)}
      {data && (page > 1 || data.total > PAGE_SIZE) && <div className="panel-pad">
        <Pager page={page} lastPage={Math.max(1, Math.ceil(data.total / PAGE_SIZE))}
          onChange={(value) => changeFilter("page", value)} label={isModeration ? "Moderation pages" : "Student directory pages"} />
      </div>}
    </section>
    <dialog ref={dialog} className="action-dialog" aria-labelledby="governance-confirmation">
      <div className="panel-pad stack">
        <h2 id="governance-confirmation">{actionName}?</h2>
        <p className="small muted">{commentDialog
          ? (restricting ? "The comment will leave the public discussion and its count. You can restore it from the hidden queue."
            : "The comment will return to the public discussion and its count.")
          : (restricting ? `${action?.record.name} will be signed out. Their case records will stay in place.`
            : `${action?.record.name} can sign in again with their existing password.`)}</p>
        <Feedback>{feedback.error}</Feedback>
        <div className="row">
          <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => dialog.current?.close()}>Cancel</button>
          <button type="button" className={`btn ${restricting ? "btn-danger" : "btn-primary"}`} disabled={busy}
            onClick={save}>{busy ? "Saving…" : `Confirm ${actionName.toLowerCase()}`}</button>
        </div>
      </div>
    </dialog>
  </div>;
}
