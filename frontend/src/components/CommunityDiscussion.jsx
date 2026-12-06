import { useEffect, useRef, useState } from "react";
import { MessageCircleMore, Send } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import client, { errorMessage } from "../api/client";
import { caseTime, isOpen } from "../utils/format";
import { EmptyState, Feedback, Loading, Pager } from "./UI";

const PAGE_SIZE = 20;

export default function CommunityDiscussion({ complaint, user }) {
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const [posting, setPosting] = useState(false);
  const [postError, setPostError] = useState("");
  const [posted, setPosted] = useState(false);
  const { hash } = useLocation();
  const discussion = useRef(null);
  const path = `/api/complaints/${complaint.id}/discussion`;
  const open = isOpen(complaint.status);

  useEffect(() => {
    if (hash === "#discussion") discussion.current?.focus();
  }, [hash]);

  useEffect(() => {
    const request = new AbortController();
    client.get(path, { params: { page }, signal: request.signal })
      .then(({ data }) => setResult({ page, data }))
      .catch((issue) => { if (!request.signal.aborted) setResult({ page, error: errorMessage(issue, "Could not load comments.") }); });
    return () => request.abort();
  }, [page, path, revision]);

  const post = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setPosting(true);
    setPostError("");
    setPosted(false);
    try {
      await client.post(path, { message: fields.get("message").trim(), is_anonymous: fields.has("anonymous") });
      form.reset();
      setPosted(true);
      setPage(1);
      setRevision((value) => value + 1);
    } catch (issue) {
      setPostError(errorMessage(issue, "Could not post your comment."));
    } finally {
      setPosting(false);
    }
  };

  const current = result?.page === page ? result : null;
  const data = current?.data;
  const total = data?.total ?? complaint.comment_count;
  const canPost = open && user?.role === "citizen";
  return <section className="panel panel-pad stack" id="discussion" ref={discussion} tabIndex={-1} aria-labelledby="discussion-title">
    <div className="section-heading">
      <h2 id="discussion-title">Community discussion</h2>
      <span className="badge badge-blue">{total} {total === 1 ? "comment" : "comments"}</span>
    </div>
    <p className="small muted">Student comments appear here. Official department responses appear in the authorized case timeline.</p>
    {canPost && <form className="stack community-compose" onSubmit={post} aria-busy={posting}>
      <label className="field">Your comment<textarea className="control" name="message" rows={3} required maxLength={1500}
        placeholder="Share helpful context. Leave out personal or confidential information." /></label>
      <label className="row small"><input type="checkbox" name="anonymous" defaultChecked /> Hide my display name</label>
      <Feedback>{postError}</Feedback>
      <Feedback tone="success">{posted && "Comment posted."}</Feedback>
      <div><button className="btn btn-primary" disabled={posting}><Send className="icon" />{posting ? "Posting…" : "Post comment"}</button></div>
    </form>}
    {!open && <p className="small muted">This case is closed. Discussion is read-only.</p>}
    {open && !user && <Link className="text-link" to="/login">Sign in as a student to comment</Link>}
    {!current && <Loading>Loading community comments…</Loading>}
    <Feedback>{current?.error}</Feedback>
    {data?.total === 0 && <EmptyState icon={MessageCircleMore} title="No community comments yet" />}
    {data?.items.length > 0 && <ol className="public-comments">
      {data.items.map((item) => <li key={item.id}>
        <div className="row row-between"><strong className="wrap-text">{item.display_name}</strong>
          <time className="small muted" dateTime={item.created_at}>{caseTime(item.created_at)}</time>
        </div>
        <p className="case-description">{item.message}</p>
      </li>)}
    </ol>}
    {data && <Pager label="Community discussion pages" page={page}
      lastPage={Math.max(1, Math.ceil(data.total / PAGE_SIZE))} onChange={setPage} />}
  </section>;
}
