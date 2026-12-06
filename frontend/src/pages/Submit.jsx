import { useEffect, useRef, useState } from "react";
import { ArrowRight, Building2, CheckCircle2, ClipboardCheck, EyeOff, FileImage, LockKeyhole, Route } from "lucide-react";
import { Link } from "react-router-dom";
import client, { errorMessage } from "../api/client";
import { PriorityBadge } from "../components/Badge";
import { Feedback, Loading, PageHeading } from "../components/UI";

const INITIAL_FORM = {
  title: "", description: "", category_id: "", location_text: "",
  is_anonymous: false, is_restricted: false,
};

function FormSection({ step, title, description, children }) {
  return <fieldset className="form-section">
    <legend><span>{step}</span>{title}</legend>
    {description && <p className="small muted">{description}</p>}
    {children}
  </fieldset>;
}

export default function Submit() {
  const [categories, setCategories] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [imageName, setImageName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const confirmation = useRef(null);

  useEffect(() => {
    const request = new AbortController();
    client.get("/api/complaints/categories", { signal: request.signal }).then(({ data }) => setCategories(data))
      .catch(() => { if (!request.signal.aborted) setError("Could not load complaint categories. Reload to try again."); });
    return () => request.abort();
  }, []);

  useEffect(() => { if (result) confirmation.current?.focus(); }, [result]);

  const category = categories?.find((entry) => String(entry.id) === form.category_id);
  const restricted = Boolean(category?.requires_restricted || form.is_restricted);
  const support = categories?.find((item) => item.requires_restricted)?.department || "Student Support";
  const office = restricted ? support : category?.department;
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    const image = new FormData(event.currentTarget).get("image");
    if (image?.size > 5 * 1024 * 1024) {
      setError("Attachment exceeds 5 MiB.");
      return;
    }
    const payload = new FormData();
    Object.entries({ ...form, is_restricted: restricted }).forEach(([key, value]) => payload.set(key, value));
    if (image?.name) payload.set("image", image);
    setSubmitting(true);
    try {
      setResult((await client.post("/api/complaints", payload)).data);
    } catch (issue) {
      setError(errorMessage(issue, "Could not submit your complaint."));
    } finally {
      setSubmitting(false);
    }
  };

  if (result) return <div className="portal-page">
    <section className="panel submit-confirmation" ref={confirmation} tabIndex={-1} aria-label="Submission confirmation">
      <span className="feature-icon"><CheckCircle2 className="icon" /></span>
      <h1>Complaint submitted</h1>
      <p className="prose-copy">Keep this reference number to identify your grievance.</p>
      <div className="submission-ref"><span>Complaint reference</span><strong>{result.reference_code}</strong></div>
      <div className="row">
        <span className="row small"><Building2 className="icon" /><strong>{result.assigned_department}</strong></span>
        <PriorityBadge priority={result.priority} /><span className="small muted">Priority score {result.priority_score}/100</span>
      </div>
      {result.possible_duplicate_of && <Feedback tone="warning">
        <strong>Possible duplicate · {result.duplicate_similarity}% similarity</strong><br />
        <Link className="text-link" to={`/reports/${result.possible_duplicate_of}`}>Review the existing complaint</Link>
      </Feedback>}
      <div className="row">
        <Link className="btn btn-primary" to={`/reports/${result.id}`}>View complaint <ArrowRight className="icon" /></Link>
        <Link className="btn btn-secondary" to="/my-reports#complaints">My complaints</Link>
        <button type="button" className="btn btn-quiet" onClick={() => { setResult(null); setForm(INITIAL_FORM); setImageName(""); }}>File another</button>
      </div>
    </section>
  </div>;

  return <div className="portal-page">
    <PageHeading title="File a student grievance" description="Share enough information for the assigned office to understand the issue and respond." />
    <div className="two-cols submit-layout">
      <form className="panel stack structured-form" onSubmit={handleSubmit} aria-busy={submitting}>
        <FormSection step={1} title="Grievance information" description="Describe what happened and how it affects students.">
          <label className="field">Title<input className="control" required minLength={5} maxLength={160} value={form.title}
            onChange={(event) => update("title", event.target.value)} placeholder="Broken ceiling fan in Room B204" /></label>
          <label className="field">Description<textarea className="control" required minLength={15} maxLength={2000} rows={5}
            value={form.description} onChange={(event) => update("description", event.target.value)} /></label>
        </FormSection>
        <FormSection step={2} title="Category and campus location">
          <div className="form-grid">
            <label className="field">Category<select aria-label="Category" className="control" required value={form.category_id}
              onChange={(event) => update("category_id", event.target.value)}>
              <option value="" disabled>{categories ? "Choose a category" : "Loading categories…"}</option>
              {categories?.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
            </select></label>
            <label className="field">Campus location (optional)<input className="control" maxLength={180} value={form.location_text}
              onChange={(event) => update("location_text", event.target.value)} placeholder="Academic block, Room B204" /></label>
          </div>
          {office && <p className="routing-inline"><Route className="icon" /> Routes to <strong>{office}</strong></p>}
        </FormSection>
        <FormSection step={3} title="Supporting information">
          <div className="attachment-zone">
            <span className="feature-icon"><FileImage className="icon" /></span>
            <label className="field">Attachment (PNG or JPEG, up to 5 MiB)<input className="control" name="image" type="file"
              accept="image/png,image/jpeg" onChange={(event) => setImageName(event.target.files[0]?.name || "")} /></label>
          </div>
        </FormSection>
        <FormSection step={4} title="Privacy and visibility">
          <label className="choice-card">
            <input type="checkbox" checked={form.is_anonymous} onChange={(event) => update("is_anonymous", event.target.checked)} />
            <span><strong>Hide my name</strong><small>The displayed complaint omits your name. Your account continues to receive updates.</small></span>
            <EyeOff className="icon" aria-hidden="true" />
          </label>
          <label className="choice-card">
            <input type="checkbox" checked={restricted} disabled={category?.requires_restricted}
              onChange={(event) => update("is_restricted", event.target.checked)} />
            <span><strong>Restrict to {support} and administrators</strong>
              <small>{category?.requires_restricted ? "This category requires restricted handling." : "Removes this case from the public feed and community voting."}</small></span>
            <LockKeyhole className="icon" aria-hidden="true" />
          </label>
        </FormSection>
        <FormSection step={5} title="Review and submit">
          <p className="small muted">Check the assignment, visibility, and attachment before sending the case.</p>
          <dl className="definition-list mobile-submission-preview">
            <div><dt>Assigned office</dt><dd>{office || "Select a category"}</dd></div>
            <div><dt>Visibility</dt><dd>{restricted ? "Restricted" : "Public community feed"}</dd></div>
            {imageName && <div><dt>Attachment</dt><dd>{imageName}</dd></div>}
          </dl>
          <Feedback>{error}</Feedback>
          <div className="row"><button type="submit" className="btn btn-primary" disabled={submitting || !category}>
            {submitting ? <><span className="spinner" /> Submitting…</> : <>Submit complaint <ArrowRight className="icon" /></>}
          </button></div>
        </FormSection>
      </form>
      <aside className="stack submit-aside">
        <section className="panel panel-pad stack">
          <span className="feature-icon"><ClipboardCheck className="icon" /></span>
          <h2>Submission preview</h2>
          {!categories && !error && <Loading>Loading departments…</Loading>}
          <dl className="definition-list">
            <div><dt>Assigned office</dt><dd>{office || "Select a category"}</dd></div>
            <div><dt>Visibility</dt><dd>{restricted ? "Restricted" : "Public community feed"}</dd></div>
            <div><dt>Display name</dt><dd>{form.is_anonymous ? "Hidden" : "Visible to permitted readers"}</dd></div>
            {imageName && <div><dt>Attachment</dt><dd>{imageName}</dd></div>}
          </dl>
        </section>
        <Feedback tone="info">Priority is based on the category and urgency in the text. For immediate danger, contact campus security or emergency services.</Feedback>
      </aside>
    </div>
  </div>;
}
