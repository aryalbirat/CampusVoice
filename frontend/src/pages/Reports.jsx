import { useEffect, useState } from "react";
import { ArrowDown, ArrowRight, ArrowUp, Building2, MapPin, MessageCircleMore, Plus, Search, SlidersHorizontal, ThumbsUp } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import client, { errorMessage } from "../api/client";
import { PriorityBadge, StatusBadge } from "../components/Badge";
import { EmptyState, Feedback, Loading, PageHeading, Pager } from "../components/UI";
import { useAuth } from "../context/AuthContext";
import { caseDate, statusName } from "../utils/format";

const STATUSES = ["pending", "acknowledged", "in_progress", "resolved", "rejected"];
const PRIORITIES = ["critical", "high", "medium", "low"];
const PAGE_SIZE = 9;

function VoteRail({ item, vote, busy, onVote }) {
  return <div className="vote-rail" aria-label="Community voting">
    <button type="button" className="btn btn-quiet" aria-label={`Upvote ${item.title}`} aria-pressed={vote === 1}
      disabled={busy || vote === undefined} onClick={() => onVote(item.id, 1, vote)}>
      <ArrowUp className="icon" /><span>{item.upvotes}</span>
    </button>
    <button type="button" className="btn btn-quiet" aria-label={`Downvote ${item.title}`} aria-pressed={vote === -1}
      disabled={busy || vote === undefined} onClick={() => onVote(item.id, -1, vote)}>
      <ArrowDown className="icon" /><span>{item.downvotes}</span>
    </button>
  </div>;
}

export default function Reports() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [catalog, setCatalog] = useState({ categories: [], departments: [] });
  const [catalogError, setCatalogError] = useState("");
  const [result, setResult] = useState(null);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [voteError, setVoteError] = useState("");
  const query = params.toString();
  const page = Math.max(1, Number.parseInt(params.get("page") || "1", 10) || 1);
  const sort = params.get("sort") || "priority";
  const studentId = user?.role === "citizen" ? user.id : null;

  useEffect(() => {
    const request = new AbortController();
    Promise.all([
      client.get("/api/complaints/categories", { signal: request.signal }),
      client.get("/api/analytics/public", { signal: request.signal }),
    ]).then(([categories, stats]) => setCatalog({
      categories: categories.data.filter((item) => !item.requires_restricted),
      departments: stats.data.departments ?? [],
    })).catch(() => { if (!request.signal.aborted) setCatalogError("Could not load filter options."); });
    return () => request.abort();
  }, []);

  useEffect(() => {
    const request = new AbortController();
    const filter = new URLSearchParams(query);
    filter.set("page", page);
    filter.set("page_size", PAGE_SIZE);
    client.get("/api/complaints", { params: filter, signal: request.signal }).then(async ({ data }) => {
      let votes = {};
      let voteIssue = "";
      if (studentId && data.items.length) {
        const ids = new URLSearchParams(data.items.map(({ id }) => ["ids", id]));
        try {
          votes = (await client.get("/api/complaints/vote-state", { params: ids, signal: request.signal })).data;
        } catch {
          voteIssue = "Could not load voting controls. You can still open a complaint to vote.";
        }
      }
      if (!request.signal.aborted) setResult({ query, data, votes, voteIssue });
    }).catch((issue) => {
      if (!request.signal.aborted) setResult({ query, error: errorMessage(issue, "Could not load community complaints.") });
    });
    return () => request.abort();
  }, [query, page, studentId, revision]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    setVoteError("");
    setParams(next);
  };

  const castVote = async (id, value, current) => {
    setBusy(true);
    setVoteError("");
    const path = `/api/complaints/${id}/vote`;
    try {
      const { data } = value === current ? await client.delete(path) : await client.put(path, { value });
      setResult((previous) => previous?.data && ({
        ...previous,
        data: { ...previous.data, items: previous.data.items.map((item) => item.id === id ? data : item) },
        votes: { ...previous.votes, [id]: data.my_vote },
      }));
      if (["community", "upvotes"].includes(sort)) setRevision((value) => value + 1);
    } catch (issue) {
      setVoteError(errorMessage(issue, "Could not save your vote."));
    } finally {
      setBusy(false);
    }
  };

  const loaded = result?.query === query ? result : null;
  const feed = loaded?.data;
  const pageClass = user ? "portal-page" : "public-page";
  return <div className={pageClass}>
    <PageHeading title="Community feed" description="Browse campus concerns shared with the community. Vote on other students’ open reports.">
      {studentId && <Link className="btn btn-primary" to="/submit"><Plus className="icon" /> Submit grievance</Link>}
    </PageHeading>
    <div className="feed-layout">
      <div className="stack">
        <section className="panel panel-pad stack" aria-label="Search and filter complaints">
          <form className="search-row" key={params.get("search") || ""} onSubmit={(event) => {
            event.preventDefault();
            updateParam("search", new FormData(event.currentTarget).get("search").trim());
          }}>
            <label className="search-control"><Search className="icon" aria-hidden="true" />
              <input className="control" aria-label="Search public complaints" name="search" type="search" maxLength={180}
                defaultValue={params.get("search") || ""} placeholder="Search by title, reference or keyword" />
            </label>
            <button className="btn btn-primary">Search</button>
          </form>
          <div className="feed-filters">
            <label className="field">Category<select className="control" aria-label="Filter by category" value={params.get("category_id") || ""}
              onChange={(event) => updateParam("category_id", event.target.value)}><option value="">All categories</option>
              {catalog.categories.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
            </select></label>
            <label className="field">Department<select className="control" aria-label="Filter by department" value={params.get("department") || ""}
              onChange={(event) => updateParam("department", event.target.value)}><option value="">All departments</option>
              {catalog.departments.map((name) => <option key={name}>{name}</option>)}
            </select></label>
            <label className="field">Status<select className="control" aria-label="Filter by status" value={params.get("status") || ""}
              onChange={(event) => updateParam("status", event.target.value)}><option value="">All statuses</option>
              {STATUSES.map((value) => <option key={value} value={value}>{statusName(value)}</option>)}
            </select></label>
            <label className="field">Priority<select className="control" aria-label="Filter by priority" value={params.get("priority") || ""}
              onChange={(event) => updateParam("priority", event.target.value)}><option value="">All priorities</option>
              {PRIORITIES.map((value) => <option key={value} value={value}>{statusName(value)}</option>)}
            </select></label>
          </div>
          <Feedback>{catalogError}</Feedback>
        </section>
        <div className="feed-toolbar row row-between">
          <p aria-live="polite">{feed ? `${feed.total} public complaint${feed.total === 1 ? "" : "s"}` : "Public complaints"}</p>
          <div className="row">
            {query && <button className="btn btn-quiet" type="button" onClick={() => { setParams({}); setVoteError(""); }}>Clear filters</button>}
            <label className="row sorter"><span>Sort by</span>
              <select aria-label="Sort public complaints" className="control" value={sort} onChange={(event) => updateParam("sort", event.target.value)}>
                <option value="priority">Priority</option><option value="community">Community (Wilson score)</option><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="upvotes">Most upvotes</option>
              </select>
            </label>
          </div>
        </div>
        <Feedback>{loaded?.error || loaded?.voteIssue || voteError}</Feedback>
        {!loaded && <div className="panel"><Loading>Loading community complaints…</Loading></div>}
        {feed?.items.length === 0 && <div className="panel"><EmptyState icon={Search} title="No matching public complaints"
          description="Try another search or clear your filters."><button className="btn btn-secondary" onClick={() => setParams({})}>Reset filters</button></EmptyState></div>}
        {feed?.items.map((item) => <article className="panel complaint-card" key={item.id}>
          <VoteRail item={item} vote={loaded.votes[item.id]} busy={busy} onVote={castVote} />
          <div className="complaint-card-body">
            <div className="row row-between complaint-card-top">
              <p className="small muted">{item.category?.name || "General grievance"} <span aria-hidden="true">·</span> <time dateTime={item.created_at}>{caseDate(item.created_at)}</time></p>
              <div className="row"><PriorityBadge priority={item.priority} /><StatusBadge status={item.status} /></div>
            </div>
            <h2><Link to={`/reports/${item.id}`}>{item.title}</Link></h2>
            <p className="description-preview">{item.description}</p>
            <div className="row case-meta">
              <span><Building2 className="icon" />{item.assigned_department || "Unassigned"}</span>
              {item.location_text && <span><MapPin className="icon" />{item.location_text}</span>}
              <span>{item.is_anonymous ? "Anonymous student" : item.reporter_name || "Campus report"}</span>
            </div>
            <div className="row row-between complaint-card-foot">
              <div className="row">
                <Link className="text-link" to={`/reports/${item.id}#discussion`}><MessageCircleMore className="icon" />
                  {item.comment_count} {item.comment_count === 1 ? "comment" : "comments"}
                </Link>
                <span className="small muted">Wilson {item.wilson_score.toFixed(3)}</span>
              </div>
              <Link className="text-link" to={`/reports/${item.id}`}>Open complaint <ArrowRight className="icon" /></Link>
            </div>
          </div>
        </article>)}
        {feed && <Pager label="Community pages" numbers page={page} lastPage={Math.max(1, Math.ceil(feed.total / PAGE_SIZE))}
          onChange={(value) => updateParam("page", value)} />}
      </div>
      <aside className="feed-aside stack" aria-label="Community voting information">
        <section className="panel panel-pad stack">
          <span className="feature-icon"><ThumbsUp className="icon" /></span>
          <h2>How voting works</h2>
          <p className="small muted">Vote once per public complaint. Select the same direction again to remove your vote, or choose the other direction to switch.</p>
          {!user && <Link className="btn btn-primary" to="/login">Log in to vote</Link>}
        </section>
        <section className="panel panel-pad stack">
          <span className="feature-icon"><SlidersHorizontal className="icon" /></span>
          <h2>Community ranking</h2>
          <p className="small muted">Wilson ranking uses the mix and number of votes. Departments continue to triage cases by urgency.</p>
          <Link to="/about" className="text-link">How it works <ArrowRight className="icon" /></Link>
        </section>
      </aside>
    </div>
  </div>;
}
